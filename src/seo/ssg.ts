/**
 * [INPUT]: depends on ResolvedRoute and RouteSlug from ./types.ts; depends on ALL_ROUTES, EXTENDED_ROUTE_DEFINITIONS, INFO_ROUTE_DEFINITIONS, LOCALE_CODES, TOOL_ROUTE_DEFINITIONS, buildCanonicalUrl, buildLocalizedPath, getHreflangLinks, getHtmlLang, and getSiteUrl from ./routes.ts; depends on getLocaleBundle, getOgLocale, getRouteCopy, and getUiLabels from ./i18n.ts; depends on MOKLU_GITHUB_URL, buildOrganizationSchema, buildRouteSchemaList, buildWebSiteSchema, and serializeJsonLd from ./schema.ts; depends on getNotFoundCopy from ./notFoundCopy.ts
 * [OUTPUT]: exports escapeHtml, getRouteRelativeHtmlPath, renderStudioSkeleton, renderRouteHtml, generateSitemapXml, generateRobotsTxt, and generateLlmsTxt
 * [POS]: pure, React-free, Node-agnostic SSG HTML/XML/Markdown string generator within src/seo, emitting full OpenGraph/Twitter image dimensions & alternate locales, fallback 404 noindex head hygiene, Schema.org JSON-LD, and lean per-route lastmod sitemap.xml for scripts/prerender-seo.mjs
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ResolvedRoute, RouteSlug } from './types.ts'
import {
  ALL_ROUTES,
  EXTENDED_ROUTE_DEFINITIONS,
  INFO_ROUTE_DEFINITIONS,
  LOCALE_CODES,
  TOOL_ROUTE_DEFINITIONS,
  buildCanonicalUrl,
  buildLocalizedPath,
  getHreflangLinks,
  getHtmlLang,
  getSiteUrl,
} from './routes.ts'
import {
  getLocaleBundle,
  getOgLocale,
  getRouteCopy,
  getUiLabels,
} from './i18n.ts'
import {
  MOKLU_GITHUB_URL,
  buildOrganizationSchema,
  buildRouteSchemaList,
  buildWebSiteSchema,
  serializeJsonLd,
} from './schema.ts'
import { getNotFoundCopy } from './notFoundCopy.ts'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Relative POSIX output segments inside dist/, e.g. ['index.html'] or ['zh', 'merge-images', 'index.html']. */
export function getRouteRelativeHtmlPath(route: ResolvedRoute): readonly string[] {
  const segments = route.path.split('/').filter(Boolean)
  if (segments.length === 0) {
    return ['index.html']
  }
  return [...segments, 'index.html']
}

/**
 * Styled dual-theme Neutral Zinc Studio topbar and canvas skeleton for the 4 `/studio`
 * routes so Konva never executes in Node while initial paint matches StudioPage.
 */
export function renderStudioSkeleton(route: ResolvedRoute): string {
  const ui = getUiLabels(route.locale)
  const copy = getRouteCopy(route.locale, route.slug)
  const homeHref = buildLocalizedPath(route.locale, '')

  return [
    '<div data-testid="studio-ssg-skeleton" class="w-screen h-[100dvh] flex flex-col overflow-hidden bg-surface text-ink">',
    '  <header class="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-panel px-3">',
    '    <div class="flex items-center gap-3">',
    `      <a href="${escapeHtml(homeHref)}" class="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-ink-secondary">← Tools</a>`,
    `      <span class="text-sm font-semibold tracking-tight text-ink">${escapeHtml(ui.brandName)} <span class="ml-1 text-[10px] font-medium uppercase tracking-widest text-muted">Studio</span></span>`,
    '    </div>',
    '    <span class="text-xs text-muted">Loading Moklu Studio…</span>',
    '  </header>',
    '  <div class="flex min-w-0 flex-1 overflow-hidden">',
    '    <aside aria-hidden="true" class="hidden w-56 shrink-0 border-r border-border bg-panel lg:block"></aside>',
    '    <main class="flex flex-1 flex-col items-center justify-center bg-surface px-6 text-center">',
    `      <h1 class="text-lg font-semibold tracking-tight text-ink">${escapeHtml(copy.h1)}</h1>`,
    `      <p class="mt-2 max-w-md text-xs text-muted">${escapeHtml(copy.subtitle)}</p>`,
    '    </main>',
    '    <aside aria-hidden="true" class="hidden w-72 shrink-0 border-l border-border bg-panel lg:block"></aside>',
    '  </div>',
    '</div>',
  ].join('\n')
}

function stripManagedHeadTags(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\s+name="(?:description|robots|twitter:[^"]+)"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="alternate"\s+hreflang="[^"]+"[^>]*>\s*/gi, '')
    .replace(/<script\s+type="application\/ld\+json"[^>]*data-moklu-seo="jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
}

function buildHeadTags(route: ResolvedRoute, siteUrl?: string): string {
  const base = getSiteUrl(siteUrl)
  const copy = getRouteCopy(route.locale, route.slug)
  const notFoundCopy = route.isFallback ? getNotFoundCopy(route.locale) : null
  const headTitle = notFoundCopy ? notFoundCopy.title : copy.title
  const headDescription = notFoundCopy ? notFoundCopy.metaDescription : copy.metaDescription
  const canonicalUrl = buildCanonicalUrl(route.locale, route.slug, base)
  const ogImage = `${base}/og-image.png`
  const ogLocale = getOgLocale(route.locale)
  const alternateOgLocales = route.isFallback
    ? []
    : LOCALE_CODES.filter((locale) => locale !== route.locale).map((locale) => getOgLocale(locale))
  const hreflangs = route.isFallback ? [] : getHreflangLinks(route.slug, base)
  const schemas = route.isFallback
    ? [buildOrganizationSchema(base), buildWebSiteSchema(route, base)]
    : buildRouteSchemaList(route, base)

  const lines = [
    `<title>${escapeHtml(headTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(headDescription)}" />`,
    `<meta name="robots" content="${route.isFallback ? 'noindex, follow' : 'index, follow'}" />`,
    ...(route.isFallback ? [] : [`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`]),
    ...hreflangs.map(
      (alt) =>
        `<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" data-moklu-seo="hreflang" />`,
    ),
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Moklu" />',
    `<meta property="og:locale" content="${escapeHtml(ogLocale)}" />`,
    ...alternateOgLocales.map(
      (altLocale) =>
        `<meta property="og:locale:alternate" content="${escapeHtml(altLocale)}" data-moklu-seo="og-locale-alt" />`,
    ),
    ...(route.isFallback ? [] : [`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`]),
    `<meta property="og:title" content="${escapeHtml(headTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(headDescription)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escapeHtml(headTitle)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(headTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(headDescription)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(headTitle)}" />`,
    ...schemas.map(
      (schema) =>
        `<script type="application/ld+json" data-moklu-seo="jsonld">${serializeJsonLd(schema)}</script>`,
    ),
  ]

  return lines.map((line) => `    ${line}`).join('\n')
}

export function renderRouteHtml(
  templateHtml: string,
  route: ResolvedRoute,
  siteUrl?: string,
  bodyHtml?: string,
): string {
  const themeAttr = 'light'
  const surfaceAttr = route.isStudio ? 'studio' : 'workspace'
  let html = templateHtml.replace(
    /<html\b[^>]*>/i,
    `<html lang="${escapeHtml(getHtmlLang(route.locale))}" data-theme="${themeAttr}" data-surface="${surfaceAttr}">`,
  )

  html = stripManagedHeadTags(html)
  const headTags = buildHeadTags(route, siteUrl)
  html = html.replace(/<\/head>/i, `${headTags}\n  </head>`)

  const innerMarkup = bodyHtml ?? renderStudioSkeleton(route)
  const wrapped = `<!--moklu-ssg:start-->${innerMarkup}<!--moklu-ssg:end-->`
  const markerPattern = /<!--moklu-ssg:start-->[\s\S]*?<!--moklu-ssg:end-->/i
  const emptyRootPattern = /<div\s+id="root">\s*<\/div>/i

  if (markerPattern.test(html)) {
    html = html.replace(markerPattern, () => wrapped)
  } else if (emptyRootPattern.test(html)) {
    html = html.replace(emptyRootPattern, () => `<div id="root">${wrapped}</div>`)
  } else {
    throw new Error('Expected <div id="root"></div> or SSG marker inside HTML template')
  }

  return html
}

export function generateSitemapXml(
  siteUrl?: string,
  lastmod: string | ReadonlyMap<string, string> = new Date().toISOString().slice(0, 10),
): string {
  const base = getSiteUrl(siteUrl)
  const fallbackLastmod =
    typeof lastmod === 'string' ? lastmod : new Date().toISOString().slice(0, 10)

  const urlNodes = ALL_ROUTES.map((route) => {
    const loc = buildCanonicalUrl(route.locale, route.slug, base)
    const routeLastmod =
      typeof lastmod === 'string' ? lastmod : (lastmod.get(route.path) ?? fallbackLastmod)
    const alternates = getHreflangLinks(route.slug, base)
      .map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />`,
      )
      .join('\n')

    return [
      '  <url>',
      `    <loc>${escapeHtml(loc)}</loc>`,
      `    <lastmod>${escapeHtml(routeLastmod)}</lastmod>`,
      alternates,
      '  </url>',
    ].join('\n')
  }).join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n')
}

export function generateRobotsTxt(siteUrl?: string): string {
  const base = getSiteUrl(siteUrl)
  return [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
}

export function generateLlmsTxt(siteUrl?: string): string {
  const base = getSiteUrl(siteUrl)
  const coreSlugs: readonly RouteSlug[] = [
    '',
    'tools',
    ...TOOL_ROUTE_DEFINITIONS.map((def) => def.slug),
    ...EXTENDED_ROUTE_DEFINITIONS.map((def) => def.slug),
    'studio',
  ]
  const infoSlugs: readonly RouteSlug[] = INFO_ROUTE_DEFINITIONS.map((def) => def.slug)

  const lines: string[] = [
    '# Moklu',
    '',
    `> Moklu (${base}/) is an open-source, 100% browser-local screenshot mockup studio and online image toolkit spanning 46 dedicated routes across English, Simplified Chinese (在线图片拼接 / 无痕消除笔 / 胶片色彩与景深相框 / 证件照制作 / 截图套壳 / 图片标注 / 拼豆图纸生成器), Japanese, and Korean (184 localized SSG URLs). Every image operation runs directly in client-side HTML5 Canvas and lazy local WASM with zero server uploads and zero forced watermarks.`,
    '',
    '## Core Capabilities & Boundaries',
    '',
    '- Privacy architecture: 100% client-side HTML5 Canvas, DataView binary parsing, and lazy local WASM/WebGPU (HEIC decoding, MODNet FP16 portrait matting, consent-gated LaMa FP16 ROI inpainting, and consent-gated Depth Anything V2 Small monocular depth); zero image bytes leave the user device; works offline once loaded.',
    '- Pricing & watermarks: All core browser tools and standard exports are free with zero watermarks.',
    '- Online Image Merger & Multi-Page PDF (在线图片拼接): Horizontal side-by-side, vertical long stitching (with optional 100% local pixel-matching smart scroll-overlap removal, fixed top/bottom bar trimming, and interactive ghost-overlay seam fine-tuning), and 2 to 6 column grid layouts (cover/contain fit, 1:1 / 4:3 / 3:4 / auto ratios), match-min / match-max / original (start/center/end) alignment, drag-and-drop reorder, Reverse order, per-image 90-degree rotation, gap (0 to 64px), padding (0 to 80px), radius (0 to 48px), per-image borders (0 to 24px), custom color picker, 1-click Copy to Clipboard (PNG), Mode A Multi-Page A4 / Fit printable PDF 1.4 & Mode B Single-Page Long PDF 1.4 export (50% to 100% quality), lossless multi-layer handoff to Moklu Studio, and local browser IndexedDB draft autosave.',
    '- Screenshot Mockups, Desktop/Store Compliance, Local Redaction & Studio: 23 device & browser frames across 6 categories (Phone: iPhone 16 Pro, Pixel 9, neutral CN Flagship; Tablet & Foldable: iPad, Android Tablet, Foldable; Desktop & MacBook: MacBook Pro 16:10 notch, MacBook Air 16:10, Studio Display, iMac 24", Chromebook, Surface 16:9 with Dark/Silver/Gold finishes; Watch Ultra & Wear OS; Browser: Chrome, Safari, Minimal; Frameless), Google Play / HarmonyOS NEXT / Xiaomi / OPPO (<1MB) / vivo (<2MB) / macOS App Store (2880x1800) store compliance presets (24-bit opaque PNG/JPEG, Foldable Inner 2000x2200, Feature Graphic 1024x500, frameless 480x480 Wear OS), 3-second local Blur / Pixelate / Solid Mask / Spotlight / Magic Erase screenshot redaction, plus 1-click non-destructive handoff to Moklu Studio (Konva multi-layer canvas editor with Zero-Key JSON localization and Playwright headless CLI).',
    '- Local Batch Compressor, HEIC/AVIF Converter, Target-KB & EXIF/GPS Inspector: Client-side iPhone HEIC/HEIF (native decode first, lazy local WASM fallback) and AVIF/PNG/JPEG/WebP conversion, deterministic Target-KB binary search compression (50KB / 100KB / 200KB / 500KB / custom for exam, KYC, resume, and portal caps), and zero-dependency binary EXIF/GPS inspector & offline stripper.',
    '- Vector Image Annotator & Inline Markup (图片标注): Pure client-side vector brush, magic eraser brush, rounded rectangle, directional arrow, and inline text annotation layers with 8-handle resizing, color swatches, 50-step Undo/Redo, and 1-click inline Annotate modal inside Mockup, Resize, and Merge.',
    '- Local Passport, DS-160 & DV Lottery ID Photo Maker (证件照制作 / 美签 DS-160 / 换底色 / 六寸排版): 100% browser-local MODNet FP16 portrait matting with Guided Filter, 2D Euclidean Distance Transform Exclusion Band priors, and scene-linear foreground color decontamination (zero hair halo, zero server uploads), exact presets for US Visa DS-160 and DV Lottery (600x600px, pure white #FFFFFF, <=240KB JPEG), 1-inch (25x35mm / 295x413px), 2-inch (35x49mm / 413x579px), Schengen/JP/KR 35x45mm & 30x40mm plus custom mm/px, White/Blue/Red/Gray/resume gradient backdrops with 1-click Trio ZIP, binary-search exam KB caps (<=30KB/50KB/100KB/200KB/240KB JPG), and 300 DPI 6-inch (4R, 6-up 2x2 in tight-fit or safe-margin) & A4 print sheets (JPEG/PNG/PDF). Preserves authentic facial features and clothing for official compliance without AI face reshaping or synthetic suit swapping.',
    '- Carousel & Grid Splitter, Discord Emoji Resizer (128x128px / <256KB transparent PNG with optional 1-click local solid-backdrop removal), Resizer/Cropper/Border Pad, and Offline ID Card A4 Watermark Maker (ISO/IEC 7810 ID-1 physical scale).',
    '- All Tools Directory (/tools/) & Extended Browser Apps: (1) Local Magic Eraser (/magic-eraser/, 无痕消除笔 / マジック消しゴム / 매직 지우개) featuring Brush & Rectangle erase modes, instant 0 MB multi-scale Pull-Push + structure-tensor directional fill with zero auto-download, optional user-initiated Apache-2.0 LaMa FP16 512x512 ROI ONNX neural texture inpainting, and 100% bit-exact untouched pixel preservation; (2) Film & Bokeh Darkroom (/film-photo-editor/, 胶片色彩与景深相框 / フィルム写真加工＆EXIF枠 / 필름 사진 보정 & EXIF 액자) featuring 6 scene-linear 35mm film stocks, two-scale red-layer highlight halation, midtone-weighted organic silver grain, instant 0 MB Portrait Radial & Tilt-Shift optical bokeh plus consent-gated Apache-2.0 Depth Anything V2 Small ONNX click-to-refocus 3D depth bokeh, and GPS-safe EXIF camera signature frames; (3) Fuse-Bead Pattern Generator (/perler-bead-pattern-generator/, 拼豆图纸生成器 / アイロンビーズ図案メーカー / 펄러비즈 도안 생성기) supporting Perler, MARD 221 (skipping transparent H1), Hama, and Artkal palettes with OKLab perceptual color matching, out-of-stock color exclusion and auto-remapping, 1-click border flood-fill and optional local MODNet FP16 background removal, A/B/C/D multi-board splitting (52x52 / 29x29 / custom), interactive pixel editing with 50-step Undo/Redo, printable Blueprint PNG, Multi-Page A4 PDF, 3D Bead Preview PNG, and BOM CSV export.',
    '- Explicit boundaries: No fixed photo count limit, with an 8192px / 64MP canvas safety ceiling (auto-scaled with visible UI notice). PDF export creates printable Mode A Multi-Page A4/Fit PDF 1.4 packets or Mode B Single-Page PDF 1.4 sheets from images rather than merging existing PDF documents. Vertical stitching provides optional smart long-screenshot overlap removal, fixed top/bottom bar trimming, and ghost-overlay seam fine-tuning via 100% local pixel matching (falling back safely to full frames when no clear overlap is found), supports lossless multi-layer handoff to Moklu Studio for further editing, and autosaves user drafts locally in browser IndexedDB.',
    `- Open-source repository: ${MOKLU_GITHUB_URL} (MIT License)`,
    `- Sitemap: ${base}/sitemap.xml`,
    '',
  ]

  for (const locale of LOCALE_CODES) {
    const bundle = getLocaleBundle(locale)
    lines.push(`## ${bundle.nativeName} (${getHtmlLang(locale)})`)
    lines.push('')
    for (const slug of coreSlugs) {
      const copy = getRouteCopy(locale, slug)
      const url = buildCanonicalUrl(locale, slug, base)
      lines.push(`- [${copy.navLabel}](${url}): ${copy.metaDescription}`)
    }
    for (const slug of infoSlugs) {
      const copy = getRouteCopy(locale, slug)
      const url = buildCanonicalUrl(locale, slug, base)
      lines.push(`- [${copy.navLabel}](${url}): ${copy.metaDescription}`)
    }
    lines.push('')
  }

  return `${lines.join('\n').trimEnd()}\n`
}
