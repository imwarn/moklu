/**
 * [INPUT]: depends on node:child_process, node:fs/promises, node:path, node:url, vite (build); depends on ALL_ROUTES, getSiteUrl, and resolvePathname from ../src/seo/routes.ts; depends on getRouteRelativeHtmlPath, renderRouteHtml, generateSitemapXml, generateRobotsTxt, and generateLlmsTxt from ../src/seo/ssg.ts; builds temporary SSR bundle from ../src/seo/ssrEntry.ts
 * [OUTPUT]: exports getRouteOutputPath, resolveRouteLastmodMap, and prerenderSeoDist; runs as post-build CLI writing 184 static localized index.html pages plus 4 localized 404 pages (dist/404.html, dist/zh/404.html, dist/ja/404.html, dist/ko/404.html) with full React-rendered markup, git-derived lastmod sitemap.xml, robots.txt, and llms.txt into dist/
 * [POS]: post-build Node ESM SSG runner in scripts/, invoked after `vite build` to materialize zero-FOUC static HTML via react-dom/server renderToString
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build as viteBuild } from 'vite'
import { ALL_ROUTES, getSiteUrl, resolvePathname } from '../src/seo/routes.ts'
import {
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  getRouteRelativeHtmlPath,
  renderRouteHtml,
} from '../src/seo/ssg.ts'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const EXTENDED_ROUTE_SLUGS = new Set([
  'tools',
  'magic-eraser',
  'film-photo-editor',
  'perler-bead-pattern-generator',
])

const ID_PHOTO_ROUTE_SLUGS = new Set([
  'passport-photo-maker',
  'id-photo-background-changer',
  'id-photo-print-sheet',
])

const STORE_MOCKUP_ROUTE_SLUGS = new Set([
  'macbook-mockup',
  'android-store-screenshots',
])

const LONG_TAIL_ROUTE_SLUGS = new Set([
  'ds-160-photo-tool',
  'dv-lottery-photo-tool',
  'compress-image-to-50kb',
  'compress-image-to-100kb',
  'discord-emoji-resizer',
])

const GROWTH_ROUTE_SLUGS = new Set([
  'ipad-mockup',
  'watch-mockup',
  'stitch-screenshots',
  'heic-to-jpg',
  'remove-exif',
  'compress-image-to-200kb',
  'redact-screenshot',
  'annotate-image',
  'draw-on-image',
])

const SECONDARY_TOOL_SLUGS = new Set([
  'merge-photos-to-pdf',
  'carousel-splitter',
  'image-grid-splitter',
  'compress-image',
  'convert-image-format',
  'png-to-webp',
  'resize-image',
  'crop-image',
  'add-border-to-photo',
  'id-card-watermark',
])

function getRouteLocaleSourceFiles(route) {
  if (route.isInfoPage) {
    return ['src/seo/locales/infoRoutes.ts', 'src/seo/locales/infoPages.ts']
  }
  if (EXTENDED_ROUTE_SLUGS.has(route.slug)) {
    return [`src/seo/locales/extended/${route.locale}.ts`]
  }
  if (STORE_MOCKUP_ROUTE_SLUGS.has(route.slug)) {
    return [`src/seo/locales/${route.locale}StoreMockupRoutes.ts`]
  }
  if (LONG_TAIL_ROUTE_SLUGS.has(route.slug)) {
    return [`src/seo/locales/${route.locale}LongTailRoutes.ts`]
  }
  if (ID_PHOTO_ROUTE_SLUGS.has(route.slug)) {
    return [`src/seo/locales/${route.locale}IdPhotoRoutes.ts`]
  }
  if (GROWTH_ROUTE_SLUGS.has(route.slug)) {
    return [`src/seo/locales/${route.locale}GrowthRoutes.ts`]
  }
  if (SECONDARY_TOOL_SLUGS.has(route.slug)) {
    return [`src/seo/locales/${route.locale}Tools.ts`]
  }
  return [`src/seo/locales/${route.locale}.ts`]
}

function readGitCommitDate(relativePaths, fallbackDate) {
  try {
    const output = execFileSync(
      'git',
      ['log', '-1', '--format=%cs', '--', ...relativePaths],
      {
        cwd: REPO_ROOT,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(output)) {
      return output
    }
  } catch {
    // Shallow clone or isolated container without git history; fall back to today's UTC date.
  }
  return fallbackDate
}

export function resolveRouteLastmodMap(routes = ALL_ROUTES) {
  const fallbackDate = new Date().toISOString().slice(0, 10)
  const fileGroupCache = new Map()
  const result = new Map()

  for (const route of routes) {
    const files = getRouteLocaleSourceFiles(route)
    const cacheKey = files.join('|')
    let date = fileGroupCache.get(cacheKey)
    if (!date) {
      date = readGitCommitDate(files, fallbackDate)
      fileGroupCache.set(cacheKey, date)
    }
    result.set(route.path, date)
  }

  return result
}

export function getRouteOutputPath(distDir, route) {
  return path.join(distDir, ...getRouteRelativeHtmlPath(route))
}

async function compileAndLoadSsrRenderer() {
  // Place temporary SSR output under REPO_ROOT so Node ESM resolves project node_modules,
  // and always remove it in finally so the workspace and dist/ stay spotless.
  const ssrTmpDir = await mkdtemp(path.join(REPO_ROOT, '.moklu-ssr-'))
  try {
    await viteBuild({
      root: REPO_ROOT,
      configFile: path.join(REPO_ROOT, 'vite.config.ts'),
      logLevel: 'silent',
      build: {
        ssr: path.join(REPO_ROOT, 'src', 'seo', 'ssrEntry.ts'),
        outDir: ssrTmpDir,
        emptyOutDir: true,
        copyPublicDir: false,
        minify: false,
        rollupOptions: {
          output: {
            entryFileNames: 'ssrEntry.mjs',
            format: 'es',
          },
        },
      },
    })

    const entryUrl = `${pathToFileURL(path.join(ssrTmpDir, 'ssrEntry.mjs')).href}?t=${Date.now()}`
    const mod = await import(entryUrl)
    if (typeof mod.renderRouteMarkup !== 'function') {
      throw new Error('SSR entry bundle did not export renderRouteMarkup(route)')
    }
    return {
      renderRouteMarkup: mod.renderRouteMarkup,
      cleanup: () => rm(ssrTmpDir, { recursive: true, force: true }),
    }
  } catch (error) {
    await rm(ssrTmpDir, { recursive: true, force: true })
    throw error
  }
}

export async function prerenderSeoDist({
  distDir = path.resolve(process.argv[2] ?? 'dist'),
  siteUrl = getSiteUrl(),
  lastmod = process.env.MOKLU_SSG_LASTMOD || undefined,
  renderRouteMarkup: customRenderer,
} = {}) {
  const templatePath = path.join(distDir, 'index.html')
  const templateHtml = await readFile(templatePath, 'utf8')
  const normalizedBase = getSiteUrl(siteUrl)

  const compiled = customRenderer ? null : await compileAndLoadSsrRenderer()
  const renderMarkup = customRenderer ?? compiled.renderRouteMarkup

  try {
    const writtenFiles = []
    for (const route of ALL_ROUTES) {
      const bodyHtml = renderMarkup(route)
      const html = renderRouteHtml(templateHtml, route, normalizedBase, bodyHtml)
      const outputPath = getRouteOutputPath(distDir, route)
      await mkdir(path.dirname(outputPath), { recursive: true })
      await writeFile(outputPath, html, 'utf8')
      writtenFiles.push(outputPath)
    }

    const notFoundTargets = [
      { pathname: '/404', outputRel: ['404.html'] },
      { pathname: '/zh/404', outputRel: ['zh', '404.html'] },
      { pathname: '/ja/404', outputRel: ['ja', '404.html'] },
      { pathname: '/ko/404', outputRel: ['ko', '404.html'] },
    ]
    const notFoundPaths = []
    for (const target of notFoundTargets) {
      const notFoundRoute = resolvePathname(target.pathname)
      const notFoundBodyHtml = renderMarkup(notFoundRoute)
      const notFoundHtml = renderRouteHtml(
        templateHtml,
        notFoundRoute,
        normalizedBase,
        notFoundBodyHtml,
      )
      const outputPath = path.join(distDir, ...target.outputRel)
      await mkdir(path.dirname(outputPath), { recursive: true })
      await writeFile(outputPath, notFoundHtml, 'utf8')
      notFoundPaths.push(outputPath)
    }
    const notFoundPath = notFoundPaths[0]

    const sitemapPath = path.join(distDir, 'sitemap.xml')
    const resolvedLastmod = lastmod ?? resolveRouteLastmodMap(ALL_ROUTES)
    await writeFile(sitemapPath, generateSitemapXml(normalizedBase, resolvedLastmod), 'utf8')

    const robotsPath = path.join(distDir, 'robots.txt')
    await writeFile(robotsPath, generateRobotsTxt(normalizedBase), 'utf8')

    const llmsPath = path.join(distDir, 'llms.txt')
    await writeFile(llmsPath, generateLlmsTxt(normalizedBase), 'utf8')

    return {
      ok: true,
      siteUrl: normalizedBase,
      routesWritten: writtenFiles.length,
      sitemapUrls: ALL_ROUTES.length,
      notFoundPath,
      notFoundPaths,
      sitemapPath,
      robotsPath,
      llmsPath,
    }
  } finally {
    if (compiled) {
      await compiled.cleanup()
    }
  }
}

const isMainEntry =
  typeof process !== 'undefined' &&
  typeof process.argv?.[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isMainEntry) {
  const report = await prerenderSeoDist()
  console.log(JSON.stringify(report, null, 2))
}
