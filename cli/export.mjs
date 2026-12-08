/**
 * [INPUT]: depends on @playwright/test, js-yaml, node fs/http/path/url, and decodeValidatedExportImage from ./png-output.mjs
 * [OUTPUT]: exports runExport, parseExportFormat, parseMaxBytes, parseOpaqueFlag, resolveExportComplianceOptions, resolveOutputFilename, collectAssetRefsFromProject, resolveAssetAliases, startServer, and closeServer
 * [POS]: headless Playwright export runner in cli/; serves dist/, injects window.__EXPORT_CONFIG__ with store-compliance format/byte-cap/opaque flags, validates PNG/JPEG outputs, and cleans up browser/server lifecycles
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { chromium } from '@playwright/test'
import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync, statSync } from 'fs'
import { readFile } from 'fs/promises'
import { createServer } from 'http'
import { dirname, extname, join, resolve } from 'path'
import { fileURLToPath } from 'url'
import yaml from 'js-yaml'
import { decodeValidatedExportImage } from './png-output.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const distPath = resolve(__dirname, '../dist')

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULTS = {
  port: 4321,
  timeoutMs: 60000,
  viewport: { width: 1400, height: 900 },
}

function requireNonEmptyString(value, field, context = 'Export job') {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${context}: "${field}" must be a non-empty string.`)
  }
}

function parsePositiveInteger(value, field, fallback) {
  if (value === undefined) return fallback
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Export option "${field}" must be a positive integer.`)
  }
  return parsed
}

// ─── Store-compliance option parsers ──────────────────────────────────────────

export function parseExportFormat(value, context = 'Export options') {
  if (value === undefined || value === null) return 'png'
  if (typeof value !== 'string') {
    throw new Error(`${context}: invalid format "${value}". Expected "png", "jpeg", or "jpg".`)
  }
  const normalized = value.trim().toLowerCase()
  if (normalized === 'png') return 'png'
  if (normalized === 'jpeg' || normalized === 'jpg') return 'jpeg'
  throw new Error(`${context}: invalid format "${value}". Expected "png", "jpeg", or "jpg".`)
}

export function parseMaxBytes(value, context = 'Export options') {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new Error(`${context}: invalid max-bytes "${value}". Expected "unlimited", a positive byte count (e.g. 1000000), or a size with kb/mb suffix (e.g. 500kb, 1mb, 2mb).`)
    }
    return value
  }
  if (typeof value !== 'string') {
    throw new Error(`${context}: invalid max-bytes "${value}". Expected "unlimited", a positive byte count (e.g. 1000000), or a size with kb/mb suffix (e.g. 500kb, 1mb, 2mb).`)
  }
  const trimmed = value.trim().toLowerCase()
  if (trimmed === 'unlimited') return undefined
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number(trimmed)
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new Error(`${context}: invalid max-bytes "${value}". Expected "unlimited", a positive byte count (e.g. 1000000), or a size with kb/mb suffix (e.g. 500kb, 1mb, 2mb).`)
    }
    return parsed
  }
  const unitMatch = /^(\d+(?:\.\d+)?)\s*(b|kb|mb)$/i.exec(trimmed)
  if (unitMatch) {
    const amount = Number(unitMatch[1])
    const unit = unitMatch[2].toLowerCase()
    const multiplier = unit === 'mb' ? 1_000_000 : unit === 'kb' ? 1_000 : 1
    const computed = amount * multiplier
    if (unit === 'b' && !Number.isInteger(computed)) {
      throw new Error(`${context}: invalid max-bytes "${value}". Byte counts must be whole integers.`)
    }
    const bytes = Math.round(computed)
    if (Number.isSafeInteger(bytes) && bytes > 0) {
      return bytes
    }
  }
  throw new Error(`${context}: invalid max-bytes "${value}". Expected "unlimited", a positive byte count (e.g. 1000000), or a size with kb/mb suffix (e.g. 500kb, 1mb, 2mb).`)
}

export function parseOpaqueFlag(value, context = 'Export options') {
  if (value === undefined || value === null) return false
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true') return true
    if (normalized === 'false') return false
  }
  throw new Error(`${context}: invalid opaque value "${value}". Expected "true" or "false".`)
}

export function resolveExportComplianceOptions(raw, context = 'Export options') {
  const imageFormat = parseExportFormat(raw?.format, context)
  const maxBytes = parseMaxBytes(raw?.maxBytes, context)
  const explicitOpaque = parseOpaqueFlag(raw?.opaque, context)
  const opaqueBackground = explicitOpaque || imageFormat === 'jpeg' || maxBytes !== undefined
  return { imageFormat, maxBytes, opaqueBackground }
}

export function resolveOutputFilename(name, extension) {
  const ext = extension === 'jpg' ? 'jpg' : 'png'
  if (/\.(png|jpe?g)$/i.test(name)) {
    return name.replace(/\.(png|jpe?g)$/i, `.${ext}`)
  }
  return `${name}.${ext}`
}

function validateBuild() {
  const indexPath = join(distPath, 'index.html')
  if (!existsSync(indexPath) || !statSync(indexPath).isFile()) {
    throw new Error(`Build not found at ${indexPath}. Run "npm run build" first.`)
  }
}

function validateJob(job, context = 'Export job') {
  if (!job || typeof job !== 'object' || Array.isArray(job)) {
    throw new Error(`${context} must be an object.`)
  }
  requireNonEmptyString(job.project, 'project', context)
  requireNonEmptyString(job.outputDir, 'output', context)
  if (job.screenshotsDir !== undefined) requireNonEmptyString(job.screenshotsDir, 'screenshots', context)
  if (job.locale !== undefined && job.locale !== null) requireNonEmptyString(job.locale, 'locale', context)

  const projectPath = resolve(job.project)
  if (!existsSync(projectPath) || !statSync(projectPath).isFile()) {
    throw new Error(`${context}: project file not found: ${projectPath}`)
  }

  let projectJson
  try {
    projectJson = JSON.parse(readFileSync(projectPath, 'utf8'))
  } catch (error) {
    throw new Error(`${context}: project file is not valid JSON: ${projectPath} (${error instanceof Error ? error.message : error})`)
  }
  if (!projectJson || typeof projectJson !== 'object' || !Array.isArray(projectJson.slideGroups)) {
    throw new Error(`${context}: project JSON must be an object with a "slideGroups" array: ${projectPath}`)
  }
  return { projectPath, projectJson }
}

// ─── Static file server ──────────────────────────────────────────────────────

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.map': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
}

export async function startServer(port = DEFAULTS.port, rootDir = distPath) {
  if (!existsSync(rootDir)) {
    throw new Error(
      `Build not found at ${rootDir}. Run "npm run build" first.`
    )
  }

  const server = createServer(async (req, res) => {
    const urlPath = req.url?.split('?')[0] ?? '/'
    let filePath = join(rootDir, urlPath === '/' ? 'index.html' : urlPath)

    // SPA fallback
    if (!existsSync(filePath)) {
      filePath = join(rootDir, 'index.html')
    }

    try {
      const content = await readFile(filePath)
      const ext = extname(filePath).toLowerCase()
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      res.end(content)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })

  await new Promise((resolveListen, rejectListen) => {
    const onError = (error) => {
      server.off('listening', onListening)
      rejectListen(error)
    }
    const onListening = () => {
      server.off('error', onError)
      resolveListen()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(port)
  })

  server.on('error', (error) => {
    console.error(`[CLI] Static server error: ${error instanceof Error ? error.message : String(error)}`)
  })

  return server
}

export function closeServer(server) {
  if (!server) return Promise.resolve()
  return new Promise((resolveClose, rejectClose) => {
    if (!server.listening) {
      resolveClose()
      return
    }
    server.close((error) => {
      if (error && error.code !== 'ERR_SERVER_NOT_RUNNING') {
        rejectClose(error)
      } else {
        resolveClose()
      }
    })
    server.closeIdleConnections?.()
  })
}

// ─── Load screenshots folder ─────────────────────────────────────────────────

export function collectAssetRefsFromProject(project) {
  const refs = new Set()
  const visitLayer = (layer) => {
    if (!layer) return
    if (layer.type === 'phone') {
      if (layer.screenshotPath && !String(layer.screenshotPath).startsWith('data:')) refs.add(layer.screenshotPath)
    }
    if (layer.type === 'image') {
      if (layer.src && !String(layer.src).startsWith('data:')) refs.add(layer.src)
    }
    for (const patch of Object.values(layer.localeContent ?? {})) {
      if (patch?.screenshotPath && !String(patch.screenshotPath).startsWith('data:')) refs.add(patch.screenshotPath)
      if (patch?.src && !String(patch.src).startsWith('data:')) refs.add(patch.src)
    }
    for (const patch of Object.values(layer.localeOverrides ?? {})) {
      if (patch?.screenshotPath && !String(patch.screenshotPath).startsWith('data:')) refs.add(patch.screenshotPath)
      if (patch?.src && !String(patch.src).startsWith('data:')) refs.add(patch.src)
    }
    if (layer.type === 'group') {
      for (const child of layer.children ?? []) visitLayer(child)
    }
  }
  for (const group of project.slideGroups ?? []) {
    for (const layer of group.layers ?? []) visitLayer(layer)
  }
  return refs
}

export function resolveAssetAliases(refs, files) {
  const aliases = {}
  for (const ref of refs) {
    const file = files.find((candidate) =>
      ref === candidate || ref.endsWith(`-${candidate}`) || ref.endsWith(`/${candidate}`))
    if (file) aliases[ref] = file
  }
  return aliases
}

async function loadScreenshots(screenshotsDir, projectJson) {
  if (!screenshotsDir) return {}
  
  const absDir = resolve(screenshotsDir)
  if (!existsSync(absDir)) {
    console.warn(`[CLI] Screenshots dir not found: ${absDir}`)
    return {}
  }

  const files = readdirSync(absDir).filter(f => /\.(png|jpg|jpeg|webp)$/i.test(f))
  const assets = {}

  for (const file of files) {
    const data = readFileSync(join(absDir, file))
    const ext = extname(file).slice(1).toLowerCase()
    const mimeType = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`
    assets[file] = `data:${mimeType};base64,${data.toString('base64')}`
  }

  // Locale uploads created in the GUI are stored with stable synthetic keys like
  // "locale-es-<group>-<layer>-screenshot.png". The screenshots folder usually
  // contains the original basename, so create aliases expected by the project.
  for (const [ref, file] of Object.entries(resolveAssetAliases(collectAssetRefsFromProject(projectJson), files))) {
    if (!assets[ref]) assets[ref] = assets[file]
  }

  console.log(`[CLI] Loaded ${files.length} screenshots from ${absDir}`)
  return assets
}

// ─── Single export run ────────────────────────────────────────────────────────

async function runSingle({
  project,
  screenshotsDir,
  outputDir,
  locale,
  imageFormat = 'png',
  maxBytes,
  opaqueBackground = false,
  port = DEFAULTS.port,
  timeout = DEFAULTS.timeoutMs,
}) {
  validateBuild()
  const { projectJson } = validateJob({ project, screenshotsDir, outputDir, locale })
  
  // Load screenshot assets
  const assets = await loadScreenshots(screenshotsDir, projectJson)

  // Ensure output dir exists
  const absOutput = resolve(outputDir)
  const localeOutput = locale ? join(absOutput, locale) : absOutput
  mkdirSync(localeOutput, { recursive: true })

  // Start static server
  const server = await startServer(port)
  const address = server.address()
  const boundPort = typeof address === 'object' && address ? address.port : port
  console.log(`[CLI] Serving app at http://localhost:${boundPort}`)

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const page = await browser.newPage({
      viewport: DEFAULTS.viewport,
    })

    const hasComplianceOverrides = imageFormat !== 'png' || maxBytes !== undefined || opaqueBackground
    const exportConfig = {
      project: projectJson,
      assets,
      locale: locale ?? null,
      ...(hasComplianceOverrides
        ? {
            imageFormat,
            ...(maxBytes !== undefined ? { maxBytes } : {}),
            opaqueBackground,
          }
        : {}),
    }

    // Inject config BEFORE navigation (addInitScript runs before page scripts)
    await page.addInitScript((config) => {
      // @ts-ignore
      window.__EXPORT_CONFIG__ = config
    }, exportConfig)

    // Navigate to the app
    await page.goto(`http://localhost:${boundPort}/`, { waitUntil: 'networkidle' })

    // Wait for ExportApp to finish
    console.log('[CLI] Waiting for export to complete...')
    await page.waitForFunction(() => window.__EXPORT_DONE__ === true, {
      timeout,
      polling: 500,
    })

    // Check for errors
    const exportError = await page.evaluate(() => window.__EXPORT_ERROR__)
    if (exportError) {
      throw new Error(`Export error: ${exportError}`)
    }

    // Read results
    const results = await page.evaluate(() => window.__EXPORT_RESULTS__)

    if (!results || results.length === 0) {
      throw new Error('No slides were exported')
    }

    // Validate the whole batch before writing anything: a corrupt, wrong-sized,
    // or over-budget image must not leave a misleading partial success on disk.
    const validated = results.map(({ name, dataUrl, width, height, expectedWidth, expectedHeight }) => {
      const decoded = decodeValidatedExportImage(
        dataUrl,
        expectedWidth ?? width,
        expectedHeight ?? height,
        {
          allowDownscaled: maxBytes !== undefined,
          maxBytes,
        },
      )
      if (imageFormat === 'jpeg' && decoded.mimeType !== 'image/jpeg') {
        throw new Error(`CLI export expected JPEG output for "${name}", got ${decoded.mimeType}`)
      }
      if (imageFormat === 'png' && maxBytes === undefined && decoded.mimeType !== 'image/png') {
        throw new Error(`CLI export expected PNG output for "${name}", got ${decoded.mimeType}`)
      }
      return {
        filename: resolveOutputFilename(name, decoded.extension),
        bytes: decoded.bytes,
      }
    })
    let saved = 0
    for (const { filename, bytes } of validated) {
      writeFileSync(join(localeOutput, filename), bytes)
      console.log(`  ✓ ${filename}`)
      saved++
    }

    console.log(`\n[CLI] Exported ${saved} slides → ${localeOutput}`)
    return { saved, outputDir: localeOutput }

  } finally {
    try {
      await browser?.close()
    } finally {
      await closeServer(server)
    }
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function runExport(opts) {
  if (!opts || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new Error('Export options must be an object.')
  }
  const port = parsePositiveInteger(opts.port, 'port', DEFAULTS.port)
  const timeout = parsePositiveInteger(opts.timeout, 'timeout', DEFAULTS.timeoutMs)
  const cliCompliance = resolveExportComplianceOptions(
    { format: opts.format, maxBytes: opts['max-bytes'], opaque: opts.opaque },
    'Export options',
  )

  // Batch mode: --config=batch.yaml
  if (opts.config) {
    requireNonEmptyString(opts.config, 'config', 'Export options')
    const configPath = resolve(opts.config)
    if (!existsSync(configPath) || !statSync(configPath).isFile()) {
      throw new Error(`Batch config file not found: ${configPath}`)
    }
    const raw = readFileSync(configPath, 'utf8')
    let batch
    try {
      batch = yaml.load(raw)
    } catch (error) {
      throw new Error(`Batch config is not valid YAML: ${configPath} (${error instanceof Error ? error.message : error})`)
    }

    if (!batch || typeof batch !== 'object' || !Array.isArray(batch.jobs) || batch.jobs.length === 0) {
      throw new Error('Batch config must have a "jobs" array')
    }

    validateBuild()
    const jobs = batch.jobs.map((job, i) => {
      if (!job || typeof job !== 'object' || Array.isArray(job)) {
        throw new Error(`Batch job ${i + 1} must be an object.`)
      }
      const jobContext = `Batch job ${i + 1}`
      const jobMaxBytes = job['max-bytes'] ?? job.maxBytes ?? job.max_bytes
      const compliance = resolveExportComplianceOptions(
        {
          format: job.format ?? opts.format,
          maxBytes: jobMaxBytes !== undefined ? jobMaxBytes : opts['max-bytes'],
          opaque: job.opaque !== undefined ? job.opaque : opts.opaque,
        },
        jobContext,
      )
      const normalized = {
        project: job.project,
        screenshotsDir: job.screenshots,
        outputDir: job.output,
        locale: job.locale ?? null,
        ...compliance,
      }
      validateJob(normalized, jobContext)
      return normalized
    })

    let totalSaved = 0
    for (const [i, job] of jobs.entries()) {
      console.log(`\n[CLI] Job ${i + 1}/${batch.jobs.length}: ${job.project}`)
      const result = await runSingle({
        project: job.project,
        screenshotsDir: job.screenshotsDir,
        outputDir: job.outputDir,
        locale: job.locale,
        imageFormat: job.imageFormat,
        maxBytes: job.maxBytes,
        opaqueBackground: job.opaqueBackground,
        port: opts.port ? port : DEFAULTS.port + i,  // different port per job to avoid conflict
        timeout,
      })
      totalSaved += result.saved
    }

    console.log(`\n[CLI] Batch complete: ${totalSaved} total slides exported`)
    return
  }

  // Single mode: --project --screenshots --output
  if (!opts.project) {
    throw new Error('--project is required (or use --config for batch)')
  }
  if (!opts.output) {
    throw new Error('--output directory is required')
  }
  validateBuild()
  validateJob({
    project: opts.project,
    screenshotsDir: opts.screenshots,
    outputDir: opts.output,
    locale: opts.locale ?? null,
  })

  // Single mode — with optional locale
  if (opts['all-locales']) {
    // Export all locales defined in the project
    const projectJson = JSON.parse(readFileSync(resolve(opts.project), 'utf8'))
    const locales = projectJson.settings?.locales ?? [projectJson.settings?.defaultLocale ?? 'en']
    let totalSaved = 0
    for (const [i, locale] of locales.entries()) {
      console.log(`\n[CLI] Exporting locale: ${locale}`)
      const result = await runSingle({
        project: opts.project,
        screenshotsDir: opts.screenshots,
        outputDir: opts.output,
        locale,
        imageFormat: cliCompliance.imageFormat,
        maxBytes: cliCompliance.maxBytes,
        opaqueBackground: cliCompliance.opaqueBackground,
        port: opts.port ? port : DEFAULTS.port + i,
        timeout,
      })
      totalSaved += result.saved
    }
    console.log(`\n[CLI] All locales exported: ${totalSaved} total slides`)
    return
  }

  await runSingle({
    project: opts.project,
    screenshotsDir: opts.screenshots,
    outputDir: opts.output,
    locale: opts.locale ?? null,
    imageFormat: cliCompliance.imageFormat,
    maxBytes: cliCompliance.maxBytes,
    opaqueBackground: cliCompliance.opaqueBackground,
    port,
    timeout,
  })
}
