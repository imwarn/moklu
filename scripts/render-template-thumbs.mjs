/**
 * [INPUT]: depends on @playwright/test (chromium), node:fs, node:path, node:url, and startServer/closeServer from ../cli/export.mjs
 * [OUTPUT]: generates deterministic 640x360 WebP gallery thumbnails under public/templates/thumbs/<slug>.webp for every template in public/templates/index.json
 * [POS]: repeatable build/design asset pipeline script in scripts/; renders built-in Studio templates headlessly via dist/ ExportApp with synthetic SVG mock screens
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { chromium } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeServer, startServer } from '../cli/export.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = resolve(__dirname, '..')
const DIST_DIR = resolve(ROOT_DIR, 'dist')
const PUBLIC_DIR = resolve(ROOT_DIR, 'public')
const MANIFEST_PATH = resolve(PUBLIC_DIR, 'templates/index.json')
const THUMBS_DIR = resolve(PUBLIC_DIR, 'templates/thumbs')

const THUMB_WIDTH = 640
const THUMB_HEIGHT = 360
const WEBP_QUALITY = 0.86
const MAX_SLIDES_PER_THUMB = 3
const EXPORT_TIMEOUT_MS = 60_000

// ─── Per-Template Mock Screen Palettes & SVG Generators ──────────────────────

const MOCK_PALETTES = {
  'nutrition-coach': { bg: '#16192B', card: '#222742', accent: '#FF6B6B', accent2: '#38BDF8', ink: '#F8FAFC', muted: '#94A3B8', light: false },
  'ledger-dark': { bg: '#0B1026', card: '#161E3D', accent: '#7C3AED', accent2: '#34D399', ink: '#F8FAFC', muted: '#94A3B8', light: false },
  wanderlight: { bg: '#F0F9FF', card: '#FFFFFF', accent: '#0EA5E9', accent2: '#FF7E5F', ink: '#0F172A', muted: '#64748B', light: true },
  'deep-focus': { bg: '#F8FAFC', card: '#FFFFFF', accent: '#6366F1', accent2: '#F59E0B', ink: '#0F172A', muted: '#64748B', light: true },
  'saas-desktop-mobile': { bg: '#0F0F13', card: '#1B1B22', accent: '#E5541F', accent2: '#34D399', ink: '#F4F4F5', muted: '#A1A1AA', light: false },
  'harmony-multi-device': { bg: '#0E172A', card: '#192542', accent: '#0A59F7', accent2: '#D4A359', ink: '#F8FAFC', muted: '#94A3B8', light: false },
  'google-play-launch': { bg: '#07171D', card: '#102933', accent: '#10B981', accent2: '#06B6D4', ink: '#F8FAFC', muted: '#94A3B8', light: false },
}

const toSvgDataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
const buildDesktopMockSvg = (p, v) => {
  const s = p.light ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.accent}" stop-opacity="0.45"/><stop offset="100%" stop-color="${p.accent}" stop-opacity="0.02"/></linearGradient></defs><rect width="1200" height="750" fill="${p.bg}"/><rect width="236" height="750" fill="${p.card}"/><line x1="236" y1="0" x2="236" y2="750" stroke="${s}" stroke-width="2"/><circle cx="48" cy="48" r="16" fill="${p.accent}"/><rect x="78" y="38" width="110" height="20" rx="6" fill="${p.ink}" opacity="0.88"/><rect x="28" y="102" width="180" height="40" rx="10" fill="${p.accent}" opacity="0.22"/><rect x="44" y="116" width="110" height="12" rx="6" fill="${p.accent}"/><rect x="44" y="166" width="126" height="12" rx="6" fill="${p.muted}" opacity="0.45"/><rect x="44" y="212" width="102" height="12" rx="6" fill="${p.muted}" opacity="0.45"/><rect x="44" y="258" width="134" height="12" rx="6" fill="${p.muted}" opacity="0.45"/><rect x="272" y="34" width="260" height="26" rx="8" fill="${p.ink}" opacity="0.9"/><rect x="980" y="28" width="184" height="38" rx="19" fill="${p.accent}"/><rect x="272" y="96" width="280" height="136" rx="18" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="300" y="124" width="96" height="12" rx="6" fill="${p.muted}" opacity="0.7"/><rect x="300" y="154" width="${v % 2 === 0 ? 180 : 140}" height="28" rx="8" fill="${p.ink}"/><rect x="300" y="196" width="76" height="14" rx="7" fill="${p.accent2}"/><rect x="576" y="96" width="280" height="136" rx="18" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="604" y="124" width="112" height="12" rx="6" fill="${p.muted}" opacity="0.7"/><rect x="604" y="154" width="${v % 2 === 0 ? 250 : 210}" height="28" rx="8" fill="${p.accent}"/><rect x="604" y="196" width="92" height="14" rx="7" fill="${p.muted}" opacity="0.4"/><rect x="880" y="96" width="284" height="136" rx="18" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="908" y="124" width="104" height="12" rx="6" fill="${p.muted}" opacity="0.7"/><rect x="908" y="154" width="160" height="28" rx="8" fill="${p.accent2}"/><rect x="908" y="196" width="118" height="14" rx="7" fill="${p.muted}" opacity="0.4"/><rect x="272" y="260" width="892" height="290" rx="22" fill="${p.card}" stroke="${s}" stroke-width="2"/><path d="M312 490 C410 460 470 350 568 380 C665 410 730 300 845 330 C950 356 1030 296 1124 316 L1124 516 L312 516 Z" fill="url(#a)"/><path d="M312 490 C410 460 470 350 568 380 C665 410 730 300 845 330 C950 356 1030 296 1124 316" fill="none" stroke="${p.accent}" stroke-width="6" stroke-linecap="round"/><circle cx="845" cy="330" r="10" fill="${p.accent2}" stroke="${p.card}" stroke-width="4"/><rect x="272" y="576" width="432" height="140" rx="18" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="304" y="612" width="180" height="16" rx="8" fill="${p.ink}" opacity="0.85"/><rect x="304" y="650" width="300" height="14" rx="7" fill="${p.accent2}" opacity="0.75"/><rect x="732" y="576" width="432" height="140" rx="18" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="764" y="612" width="160" height="16" rx="8" fill="${p.ink}" opacity="0.85"/><rect x="764" y="650" width="260" height="14" rx="7" fill="${p.accent}" opacity="0.85"/></svg>`
}
const buildFoldableMockSvg = (p) => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1040" viewBox="0 0 960 1040"><rect width="960" height="1040" fill="${p.bg}"/><rect x="36" y="72" width="424" height="920" rx="28" fill="${p.card}" stroke="rgba(255,255,255,0.1)" stroke-width="2"/><rect x="500" y="72" width="424" height="920" rx="28" fill="${p.card}" stroke="rgba(255,255,255,0.1)" stroke-width="2"/><rect x="72" y="120" width="180" height="24" rx="8" fill="${p.ink}" opacity="0.92"/><rect x="72" y="176" width="352" height="154" rx="22" fill="${p.accent}" opacity="0.24"/><rect x="102" y="212" width="144" height="18" rx="9" fill="${p.accent}"/><rect x="102" y="250" width="240" height="32" rx="10" fill="${p.ink}"/><rect x="72" y="364" width="352" height="118" rx="20" fill="${p.bg}" opacity="0.65"/><rect x="102" y="398" width="210" height="16" rx="8" fill="${p.ink}" opacity="0.85"/><rect x="102" y="432" width="270" height="12" rx="6" fill="${p.muted}" opacity="0.5"/><rect x="72" y="510" width="352" height="118" rx="20" fill="${p.bg}" opacity="0.65"/><rect x="102" y="544" width="176" height="16" rx="8" fill="${p.ink}" opacity="0.85"/><rect x="102" y="578" width="250" height="12" rx="6" fill="${p.accent2}" opacity="0.78"/><rect x="536" y="120" width="220" height="24" rx="8" fill="${p.ink}" opacity="0.92"/><rect x="536" y="176" width="352" height="340" rx="24" fill="${p.bg}" opacity="0.65"/><circle cx="712" cy="346" r="102" fill="none" stroke="${p.accent}" stroke-width="24" stroke-dasharray="460 190" stroke-linecap="round"/><circle cx="712" cy="346" r="64" fill="none" stroke="${p.accent2}" stroke-width="18" stroke-dasharray="280 130" stroke-linecap="round"/><rect x="536" y="548" width="352" height="190" rx="22" fill="${p.bg}" opacity="0.65"/><rect x="572" y="650" width="44" height="60" rx="10" fill="${p.accent}" opacity="0.55"/><rect x="636" y="610" width="44" height="100" rx="10" fill="${p.accent}" opacity="0.8"/><rect x="700" y="580" width="44" height="130" rx="10" fill="${p.accent2}"/><rect x="764" y="622" width="44" height="88" rx="10" fill="${p.accent}" opacity="0.75"/><rect x="536" y="772" width="352" height="180" rx="22" fill="${p.accent2}" opacity="0.2"/><rect x="572" y="814" width="196" height="20" rx="10" fill="${p.accent2}"/><rect x="572" y="856" width="270" height="14" rx="7" fill="${p.ink}" opacity="0.78"/></svg>`
const buildGameLandscapeMockSvg = (p) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="620" viewBox="0 0 1280 620"><defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#05131A"/><stop offset="55%" stop-color="#0C2A36"/><stop offset="100%" stop-color="#093830"/></linearGradient><radialGradient id="orb" cx="65%" cy="38%" r="38%"><stop offset="0%" stop-color="${p.accent}" stop-opacity="0.8"/><stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="620" fill="url(#sky)"/><rect width="1280" height="620" fill="url(#orb)"/><path d="M0 440 L210 310 L420 390 L690 230 L960 360 L1180 260 L1280 320 L1280 620 L0 620 Z" fill="#071D26" opacity="0.88"/><path d="M0 510 L260 410 L540 475 L820 360 L1080 450 L1280 390 L1280 620 L0 620 Z" fill="#0B2E36" opacity="0.95"/><circle cx="835" cy="215" r="76" fill="${p.accent2}" opacity="0.3"/><circle cx="835" cy="215" r="46" fill="${p.accent}" opacity="0.92"/><rect x="44" y="36" width="260" height="44" rx="22" fill="rgba(5,19,26,0.72)" stroke="${p.accent}" stroke-width="3"/><rect x="64" y="50" width="174" height="16" rx="8" fill="${p.accent}"/><rect x="1036" y="36" width="200" height="44" rx="22" fill="rgba(5,19,26,0.72)" stroke="${p.accent2}" stroke-width="3"/><rect x="1064" y="50" width="144" height="16" rx="8" fill="${p.accent2}"/><circle cx="148" cy="496" r="68" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.35)" stroke-width="4"/><circle cx="148" cy="496" r="28" fill="${p.ink}" opacity="0.85"/><circle cx="1116" cy="490" r="42" fill="${p.accent}" opacity="0.92"/><circle cx="1012" cy="524" r="32" fill="${p.accent2}" opacity="0.88"/></svg>`
const buildWatchMockSvg = (p) => `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="510" viewBox="0 0 420 510"><rect width="420" height="510" fill="#09090B"/><circle cx="210" cy="218" r="126" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="26"/><circle cx="210" cy="218" r="126" fill="none" stroke="${p.accent}" stroke-width="26" stroke-dasharray="590 210" stroke-linecap="round"/><circle cx="210" cy="218" r="88" fill="none" stroke="${p.accent2}" stroke-width="22" stroke-dasharray="400 160" stroke-linecap="round"/><rect x="148" y="196" width="124" height="28" rx="10" fill="#FFFFFF"/><rect x="172" y="238" width="76" height="14" rx="7" fill="${p.accent}"/><rect x="64" y="384" width="292" height="72" rx="36" fill="${p.accent}" opacity="0.22" stroke="${p.accent}" stroke-width="3"/><rect x="128" y="410" width="164" height="20" rx="10" fill="#FFFFFF"/></svg>`
const buildMobileMockSvg = (p, v) => {
  const s = p.light ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.09)'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="1170" viewBox="0 0 540 1170"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.accent2}"/></linearGradient></defs><rect width="540" height="1170" fill="${p.bg}"/><rect x="34" y="114" width="164" height="24" rx="8" fill="${p.ink}" opacity="0.92"/><circle cx="478" cy="126" r="24" fill="${p.accent}" opacity="0.24"/><circle cx="478" cy="126" r="12" fill="${p.accent}"/><rect x="34" y="176" width="472" height="248" rx="32" fill="url(#m)"/><rect x="68" y="218" width="136" height="16" rx="8" fill="#FFFFFF" opacity="0.72"/><rect x="68" y="256" width="${250 - (v % 3) * 18}" height="44" rx="12" fill="#FFFFFF"/><rect x="68" y="324" width="190" height="16" rx="8" fill="#FFFFFF" opacity="0.62"/><rect x="68" y="364" width="124" height="30" rx="15" fill="rgba(0,0,0,0.22)"/><rect x="34" y="454" width="224" height="164" rx="26" fill="${p.card}" stroke="${s}" stroke-width="2"/><circle cx="94" cy="516" r="26" fill="${p.accent}" opacity="0.2"/><circle cx="94" cy="516" r="12" fill="${p.accent}"/><rect x="66" y="564" width="128" height="22" rx="8" fill="${p.ink}" opacity="0.9"/><rect x="282" y="454" width="224" height="164" rx="26" fill="${p.card}" stroke="${s}" stroke-width="2"/><circle cx="342" cy="516" r="26" fill="${p.accent2}" opacity="0.2"/><circle cx="342" cy="516" r="12" fill="${p.accent2}"/><rect x="314" y="564" width="140" height="22" rx="8" fill="${p.ink}" opacity="0.9"/><rect x="34" y="648" width="472" height="214" rx="28" fill="${p.card}" stroke="${s}" stroke-width="2"/><rect x="74" y="756" width="46" height="72" rx="12" fill="${p.accent}" opacity="0.45"/><rect x="144" y="718" width="46" height="110" rx="12" fill="${p.accent}" opacity="0.72"/><rect x="214" y="690" width="46" height="138" rx="12" fill="${p.accent}"/><rect x="284" y="732" width="46" height="96" rx="12" fill="${p.accent2}" opacity="0.8"/><rect x="354" y="682" width="46" height="146" rx="12" fill="${p.accent2}"/><rect x="424" y="746" width="46" height="82" rx="12" fill="${p.accent}" opacity="0.6"/><rect x="34" y="892" width="472" height="106" rx="24" fill="${p.card}" stroke="${s}" stroke-width="2"/><circle cx="88" cy="945" r="24" fill="${p.accent}" opacity="0.24"/><rect x="132" y="924" width="190" height="18" rx="9" fill="${p.ink}" opacity="0.88"/><rect x="132" y="956" width="128" height="12" rx="6" fill="${p.muted}" opacity="0.55"/><rect x="34" y="1022" width="472" height="106" rx="24" fill="${p.card}" stroke="${s}" stroke-width="2"/><circle cx="88" cy="1075" r="24" fill="${p.accent2}" opacity="0.24"/><rect x="132" y="1054" width="212" height="18" rx="9" fill="${p.ink}" opacity="0.88"/><rect x="132" y="1086" width="144" height="12" rx="6" fill="${p.muted}" opacity="0.55"/></svg>`
}

function buildMockScreenDataUrl(slug, model, orientation, variant) {
  const palette = MOCK_PALETTES[slug] ?? MOCK_PALETTES['saas-desktop-mobile']
  if (model === 'apple-watch-ultra' || model === 'apple-watch' || model === 'wear-os') {
    return toSvgDataUrl(buildWatchMockSvg(palette))
  }
  if (model === 'foldable-inner') return toSvgDataUrl(buildFoldableMockSvg(palette))
  if (['macbook-pro', 'macbook-air', 'pc-laptop', 'studio-display', 'imac-24'].includes(model)) {
    return toSvgDataUrl(buildDesktopMockSvg(palette, variant))
  }
  if (orientation === 'landscape') {
    return toSvgDataUrl(slug === 'google-play-launch' ? buildGameLandscapeMockSvg(palette) : buildDesktopMockSvg(palette, variant))
  }
  return toSvgDataUrl(buildMobileMockSvg(palette, variant))
}

// ─── Template → Native-Dimension Export Batches ──────────────────────────────

function extractBackdropColors(template) {
  const bgLayer = template.slideGroups?.[0]?.layers?.find((l) => l.type === 'background')
  const brandAccent = template.settings?.brandColors?.[0]?.value ?? '#E5541F'
  if (bgLayer?.fill && typeof bgLayer.fill === 'object' && Array.isArray(bgLayer.fill.stops) && bgLayer.fill.stops.length >= 2) {
    const stops = bgLayer.fill.stops
    return { start: stops[0].color, end: stops[stops.length - 1].color, accent: brandAccent }
  }
  if (typeof bgLayer?.fill === 'string') return { start: bgLayer.fill, end: bgLayer.fill, accent: brandAccent }
  return { start: '#09090B', end: '#18181B', accent: brandAccent }
}

function buildNativeExportJobs(slug, template) {
  const assets = {}
  let mockIndex = 0
  let slideCount = 0
  const selectedGroups = []

  const injectLayerMocks = (layers) => layers.map((layer) => {
    if (layer.type === 'group') return { ...layer, children: injectLayerMocks(layer.children ?? []) }
    if (layer.type === 'phone') {
      const assetKey = `mock-${slug}-${mockIndex}.svg`
      assets[assetKey] = buildMockScreenDataUrl(slug, layer.model, layer.deviceOrientation, mockIndex)
      mockIndex += 1
      return { ...layer, screenshotPath: assetKey }
    }
    return layer
  })

  for (let i = 0; i < template.slideGroups.length && slideCount < MAX_SLIDES_PER_THUMB; i += 1) {
    const group = template.slideGroups[i]
    selectedGroups.push({ ...group, id: `g${i}`, layers: injectLayerMocks(group.layers) })
    slideCount += group.numSlides ?? 1
  }

  // Group slide groups by identical canvas dimensions so every slide renders at exact 1:1 native aspect ratio.
  const buckets = []
  for (const group of selectedGroups) {
    const key = `${group.slideWidth}x${group.slideHeight}`
    const prev = buckets[buckets.length - 1]
    if (prev && prev.key === key) prev.groups.push(group)
    else buckets.push({ key, width: group.slideWidth, height: group.slideHeight, groups: [group] })
  }

  const rawSettings = template.settings ?? {}
  const jobs = buckets.map((bucket, idx) => ({
    assets,
    project: {
      id: `thumb-${slug}-${idx}`,
      name: template.name,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
      settings: {
        defaultSlideWidth: bucket.width,
        defaultSlideHeight: bucket.height,
        defaultLocale: rawSettings.defaultLocale ?? 'en',
        brandName: rawSettings.brandName ?? template.name,
        ...(rawSettings.brandColors ? { brandColors: rawSettings.brandColors } : {}),
        customFormats: [{ id: 'custom:native', label: 'Native', width: bucket.width, height: bucket.height }],
        activeFormats: ['custom:native'],
      },
      slideGroups: bucket.groups,
    },
  }))

  return { jobs, backdrop: extractBackdropColors(template) }
}

// ─── Browser-Side 640x360 WebP Compositor ────────────────────────────────────

async function compositeThumbnailWebp(page, slides, backdrop) {
  return page.evaluate(
    async ({ slideItems, bg, width, height, quality }) => {
      const loadImg = (src) => new Promise((ok, err) => {
        const img = new Image()
        img.onload = () => ok(img)
        img.onerror = () => err(new Error('Failed to decode rendered slide image'))
        img.src = src
      })
      const cleanHex = String(bg.start ?? '').replace('#', '')
      const [r0, g0, b0] = cleanHex.length === 6
        ? [parseInt(cleanHex.slice(0, 2), 16), parseInt(cleanHex.slice(2, 4), 16), parseInt(cleanHex.slice(4, 6), 16)]
        : [18, 18, 22]
      const isLight = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) > 165

      const imgs = await Promise.all(slideItems.map((s) => loadImg(s.dataUrl)))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')

      const grad = ctx.createLinearGradient(0, 0, width, height)
      grad.addColorStop(0, bg.start)
      grad.addColorStop(1, bg.end)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.055)' : 'rgba(0, 0, 0, 0.34)'
      ctx.fillRect(0, 0, width, height)

      const glow = ctx.createRadialGradient(width * 0.78, height * 0.22, 10, width * 0.78, height * 0.22, width * 0.55)
      glow.addColorStop(0, bg.accent)
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.save()
      ctx.globalAlpha = isLight ? 0.12 : 0.22
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)
      ctx.restore()

      const drawCard = (img, x, y, w, h, radius = 10) => {
        ctx.save()
        ctx.shadowColor = isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(0, 0, 0, 0.58)'
        ctx.shadowBlur = 22
        ctx.shadowOffsetY = 10
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, radius)
        ctx.fillStyle = bg.start
        ctx.fill()
        ctx.restore()

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, radius)
        ctx.clip()
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, x, y, w, h)
        ctx.restore()

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, radius)
        ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.16)'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
      }

      const ars = imgs.map((img) => img.naturalWidth / img.naturalHeight)
      const count = imgs.length

      if (count === 1) {
        const s = Math.min((width - 40) / imgs[0].naturalWidth, (height - 40) / imgs[0].naturalHeight)
        const w = imgs[0].naturalWidth * s
        const h = imgs[0].naturalHeight * s
        drawCard(imgs[0], (width - w) / 2, (height - h) / 2, w, h, 12)
      } else if (ars[0] > 1.15 && count >= 3 && ars[2] < 0.85) {
        // Widescreen desktop hero + Studio Display inset + right portrait companion
        const rightH = 320
        const rightW = rightH * ars[2]
        const rightX = width - 20 - rightW
        const heroW = rightX - 34
        const heroH = Math.min(266, heroW / ars[0])
        const actualHeroW = heroH * ars[0]
        const heroX = 20 + (heroW - actualHeroW) / 2
        drawCard(imgs[0], heroX, 18, actualHeroW, heroH, 10)
        drawCard(imgs[2], rightX, (height - rightH) / 2, rightW, rightH, 10)
        const insetW = 206
        const insetH = insetW / ars[1]
        drawCard(imgs[1], 24, height - 18 - insetH, insetW, insetH, 8)
      } else if (ars.every((ar) => ar <= 0.85)) {
        // Uniform portrait multi-slide strip (full phone frames uncropped side-by-side)
        const gap = 18
        const totalAr = ars.reduce((sum, ar) => sum + ar, 0)
        const h = Math.min(316, (width - 48 - gap * (count - 1)) / totalAr)
        let cursorX = (width - (totalAr * h + gap * (count - 1))) / 2
        const y = (height - h) / 2
        for (let i = 0; i < count; i += 1) {
          const w = ars[i] * h
          drawCard(imgs[i], cursorX, y, w, h, 11)
          cursorX += w + gap
        }
      } else {
        // Mixed-orientation multi-device kit: 2-column bento when right stack is generous, else equal-area row
        const innerH = height - 36
        const gap = 14
        const bentoRightW = count === 3 ? (innerH - gap) / (1 / ars[1] + 1 / ars[2]) : 0
        if (count === 3 && bentoRightW >= 240) {
          const leftW = innerH * ars[0]
          const startX = (width - (leftW + gap + bentoRightW)) / 2
          const h1 = bentoRightW / ars[1]
          const h2 = bentoRightW / ars[2]
          drawCard(imgs[0], startX, 18, leftW, innerH, 10)
          drawCard(imgs[1], startX + leftW + gap, 18, bentoRightW, h1, 10)
          drawCard(imgs[2], startX + leftW + gap, 18 + h1 + gap, bentoRightW, h2, 10)
        } else {
          const availW = width - 36 - gap * (count - 1)
          const weights = ars.map((ar) => Math.sqrt(ar))
          const weightSum = weights.reduce((s, w) => s + w, 0)
          const rawW = weights.map((w) => (w / weightSum) * availW)
          const rawH = rawW.map((w, i) => w / ars[i])
          const scale = Math.min(1, innerH / Math.max(...rawH))
          const finalW = rawW.map((w) => w * scale)
          const finalH = rawH.map((h) => h * scale)
          let cursorX = (width - (finalW.reduce((s, w) => s + w, 0) + gap * (count - 1))) / 2
          for (let i = 0; i < count; i += 1) {
            drawCard(imgs[i], cursorX, (height - finalH[i]) / 2, finalW[i], finalH[i], 10)
            cursorX += finalW[i] + gap
          }
        }
      }

      return canvas.toDataURL('image/webp', quality)
    },
    { slideItems: slides, bg: backdrop, width: THUMB_WIDTH, height: THUMB_HEIGHT, quality: WEBP_QUALITY },
  )
}

// ─── Main Runner ─────────────────────────────────────────────────────────────

async function renderJobSlides(browser, port, job) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
  try {
    await page.addInitScript((config) => {
      window.__EXPORT_CONFIG__ = config
    }, { project: job.project, assets: job.assets, locale: job.project.settings.defaultLocale })

    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__EXPORT_DONE__ === true, { timeout: EXPORT_TIMEOUT_MS, polling: 250 })

    const exportError = await page.evaluate(() => window.__EXPORT_ERROR__)
    if (exportError) throw new Error(exportError)
    return await page.evaluate(() => window.__EXPORT_RESULTS__ ?? [])
  } finally {
    await page.close()
  }
}

async function main() {
  const indexHtml = join(DIST_DIR, 'index.html')
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    throw new Error(`Build not found at ${indexHtml}. Run "npm run build" first.`)
  }

  mkdirSync(THUMBS_DIR, { recursive: true })
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
  const server = await startServer(0, DIST_DIR)
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 4321
  let browser

  try {
    browser = await chromium.launch({ headless: true })
    const compositorPage = await browser.newPage({ viewport: { width: THUMB_WIDTH, height: THUMB_HEIGHT } })

    for (const entry of manifest.templates) {
      const tplPath = resolve(PUBLIC_DIR, entry.file.replace(/^\/+/, ''))
      const template = JSON.parse(readFileSync(tplPath, 'utf8'))
      const { jobs, backdrop } = buildNativeExportJobs(entry.slug, template)

      const rendered = []
      for (const job of jobs) {
        const batchSlides = await renderJobSlides(browser, port, job)
        rendered.push(...batchSlides)
      }
      const slides = rendered.slice(0, MAX_SLIDES_PER_THUMB)
      if (slides.length === 0) throw new Error(`${entry.slug}: no slides rendered`)

      const webpDataUrl = await compositeThumbnailWebp(compositorPage, slides, backdrop)
      const prefix = 'data:image/webp;base64,'
      if (!webpDataUrl.startsWith(prefix)) throw new Error(`${entry.slug}: Chromium canvas did not return WebP data URL`)

      const bytes = Buffer.from(webpDataUrl.slice(prefix.length), 'base64')
      writeFileSync(join(THUMBS_DIR, `${entry.slug}.webp`), bytes)
      const dims = slides.map((s) => `${s.width}×${s.height}`).join(', ')
      console.log(`  ✓ ${entry.slug}.webp (${dims} → ${(bytes.length / 1024).toFixed(1)} KB)`)
    }
    await compositorPage.close()
  } finally {
    await browser?.close()
    await closeServer(server)
  }
}

main().catch((error) => {
  console.error('[render-template-thumbs] failed:', error)
  process.exitCode = 1
})
