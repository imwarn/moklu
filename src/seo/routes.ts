/**
 * [INPUT]: depends on RouteDefinition, RouteSlug, LocaleCode, HtmlLangCode, HreflangCode, ResolvedRoute, HreflangLink, and ToolId types from ./types.ts
 * [OUTPUT]: exports LOCALE_CODES, DEFAULT_LOCALE, DEFAULT_SITE_URL, ROUTE_SLUGS, ROUTE_DEFINITIONS, ALL_ROUTES, TOOL_ROUTE_DEFINITIONS, EXTENDED_ROUTE_DEFINITIONS, INFO_ROUTE_DEFINITIONS, PRIMARY_TOOL_SLUGS, getHtmlLang, getHreflangCode, getSiteUrl, isLocaleCode, isRouteSlug, getRouteDefinition, buildLocalizedPath, buildCanonicalUrl, getHreflangLinks, resolvePathname, getRelatedRoutes, and getHubQuickLinks
 * [POS]: single source of truth for all 46 intent/directory/extended/info slugs (184 trailing-slash localized URLs), BCP-47 lang/hreflang tags (`zh-CN`/`zh-Hans`), URL normalization, preset mapping, Hub & Spoke quick-links, and internal link graphs across client routing and build-time SSG
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type {
  HreflangCode,
  HreflangLink,
  HtmlLangCode,
  LocaleCode,
  ResolvedRoute,
  RouteDefinition,
  RouteSlug,
  ToolId,
} from './types.ts'

export const DEFAULT_SITE_URL = 'https://moklu.app'
export const DEFAULT_LOCALE: LocaleCode = 'en'
export const LOCALE_CODES: readonly LocaleCode[] = ['en', 'zh', 'ja', 'ko'] as const

const HTML_LANG_MAP: Record<LocaleCode, HtmlLangCode> = {
  en: 'en',
  zh: 'zh-CN',
  ja: 'ja',
  ko: 'ko',
}

const HREFLANG_MAP: Record<LocaleCode, Exclude<HreflangCode, 'x-default'>> = {
  en: 'en',
  zh: 'zh-Hans',
  ja: 'ja',
  ko: 'ko',
}

export function getHtmlLang(locale: LocaleCode): HtmlLangCode {
  return HTML_LANG_MAP[locale] ?? 'en'
}

export function getHreflangCode(locale: LocaleCode): Exclude<HreflangCode, 'x-default'> {
  return HREFLANG_MAP[locale] ?? 'en'
}

const LOCALE_SET: ReadonlySet<string> = new Set(LOCALE_CODES)

export const PRIMARY_TOOL_SLUGS: Record<ToolId, RouteSlug> = {
  mockup: 'browser-mockup',
  merge: 'merge-images',
  split: 'carousel-splitter',
  compress: 'compress-image',
  resize: 'resize-image',
  annotate: 'annotate-image',
  'id-photo': 'passport-photo-maker',
  'id-card': 'id-card-watermark',
}

export const ROUTE_DEFINITIONS: readonly RouteDefinition[] = [
  {
    slug: '',
    category: 'hub',
    isStudio: false,
    priority: 1.0,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: [
      'browser-mockup',
      'merge-images',
      'carousel-splitter',
      'compress-image',
      'resize-image',
      'annotate-image',
      'passport-photo-maker',
      'id-card-watermark',
      'tools',
      'magic-eraser',
      'film-photo-editor',
      'perler-bead-pattern-generator',
    ],
  },
  {
    slug: 'studio',
    category: 'studio',
    isStudio: true,
    priority: 0.9,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: [
      'browser-mockup',
      'app-store-screenshots',
      'annotate-image',
      'merge-images',
      'carousel-splitter',
      'compress-image',
    ],
  },
  // Mockup family
  {
    slug: 'browser-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: ['macbook-mockup', 'annotate-image', 'redact-screenshot', 'iphone-mockup', 'device-mockup', 'app-store-screenshots'],
  },
  {
    slug: 'macbook-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.94,
    preset: { tool: 'mockup', mockupModel: 'macbook-pro', canvasSize: 'wide' },
    relatedSlugs: ['browser-mockup', 'device-mockup', 'ipad-mockup', 'iphone-mockup', 'app-store-screenshots', 'studio'],
  },
  {
    slug: 'iphone-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'mockup', mockupModel: 'iphone-16-pro', canvasSize: 'portrait' },
    relatedSlugs: ['app-store-screenshots', 'android-store-screenshots', 'ipad-mockup', 'macbook-mockup', 'watch-mockup', 'device-mockup'],
  },
  {
    slug: 'ipad-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'mockup', mockupModel: 'ipad-13', canvasSize: 'landscape' },
    relatedSlugs: ['macbook-mockup', 'iphone-mockup', 'device-mockup', 'browser-mockup', 'watch-mockup', 'app-store-screenshots'],
  },
  {
    slug: 'watch-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.88,
    preset: { tool: 'mockup', mockupModel: 'apple-watch', canvasSize: 'square' },
    relatedSlugs: ['iphone-mockup', 'ipad-mockup', 'device-mockup', 'android-store-screenshots', 'app-store-screenshots', 'studio'],
  },
  {
    slug: 'device-mockup',
    category: 'mockup',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'mockup', mockupModel: 'pixel-9', canvasSize: 'landscape' },
    relatedSlugs: ['macbook-mockup', 'android-store-screenshots', 'browser-mockup', 'iphone-mockup', 'ipad-mockup', 'watch-mockup'],
  },
  {
    slug: 'app-store-screenshots',
    category: 'mockup',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'mockup', mockupModel: 'iphone-16-pro', canvasSize: 'story' },
    relatedSlugs: ['android-store-screenshots', 'iphone-mockup', 'macbook-mockup', 'ipad-mockup', 'device-mockup', 'studio'],
  },
  {
    slug: 'android-store-screenshots',
    category: 'mockup',
    isStudio: false,
    priority: 0.94,
    preset: { tool: 'mockup', mockupModel: 'cn-android-flagship', canvasSize: 'story' },
    relatedSlugs: ['app-store-screenshots', 'device-mockup', 'iphone-mockup', 'ipad-mockup', 'macbook-mockup', 'studio'],
  },
  {
    slug: 'redact-screenshot',
    category: 'mockup',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide', enableRedact: true },
    relatedSlugs: ['magic-eraser', 'annotate-image', 'draw-on-image', 'browser-mockup', 'remove-exif', 'stitch-screenshots'],
  },
  // Merge family
  {
    slug: 'merge-images',
    category: 'merge',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'merge', mergeDirection: 'horizontal' },
    relatedSlugs: ['combine-photos-side-by-side', 'stitch-images-vertically', 'stitch-screenshots', 'photo-collage-grid', 'merge-photos-to-pdf', 'annotate-image'],
  },
  {
    slug: 'combine-photos-side-by-side',
    category: 'merge',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'merge', mergeDirection: 'horizontal' },
    relatedSlugs: ['merge-images', 'stitch-images-vertically', 'stitch-screenshots', 'photo-collage-grid', 'merge-photos-to-pdf', 'browser-mockup'],
  },
  {
    slug: 'stitch-images-vertically',
    category: 'merge',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'merge', mergeDirection: 'vertical' },
    relatedSlugs: ['stitch-screenshots', 'merge-images', 'combine-photos-side-by-side', 'photo-collage-grid', 'merge-photos-to-pdf', 'compress-image'],
  },
  {
    slug: 'stitch-screenshots',
    category: 'merge',
    isStudio: false,
    priority: 0.92,
    preset: { tool: 'merge', mergeDirection: 'vertical', removeOverlap: true },
    relatedSlugs: ['stitch-images-vertically', 'merge-images', 'merge-photos-to-pdf', 'redact-screenshot', 'annotate-image', 'compress-image'],
  },
  {
    slug: 'photo-collage-grid',
    category: 'merge',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'merge', mergeDirection: 'grid' },
    relatedSlugs: ['merge-images', 'combine-photos-side-by-side', 'merge-photos-to-pdf', 'image-grid-splitter', 'add-border-to-photo', 'studio'],
  },
  {
    slug: 'merge-photos-to-pdf',
    category: 'merge',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'merge', mergeDirection: 'vertical', mergeFormat: 'application/pdf', pdfMode: 'multipage' },
    relatedSlugs: ['merge-images', 'stitch-screenshots', 'stitch-images-vertically', 'photo-collage-grid', 'id-card-watermark', 'compress-image-to-200kb'],
  },
  // Split family
  {
    slug: 'carousel-splitter',
    category: 'split',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'split', splitMode: 'carousel' },
    relatedSlugs: ['image-grid-splitter', 'stitch-images-vertically', 'app-store-screenshots', 'resize-image', 'compress-image', 'studio'],
  },
  {
    slug: 'image-grid-splitter',
    category: 'split',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'split', splitMode: 'grid' },
    relatedSlugs: ['carousel-splitter', 'photo-collage-grid', 'crop-image', 'resize-image', 'compress-image', 'add-border-to-photo'],
  },
  // Compress / Convert family
  {
    slug: 'compress-image',
    category: 'compress',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'compress', targetFormat: 'image/webp' },
    relatedSlugs: ['compress-image-to-50kb', 'compress-image-to-100kb', 'compress-image-to-200kb', 'heic-to-jpg', 'remove-exif', 'png-to-webp'],
  },
  {
    slug: 'compress-image-to-50kb',
    category: 'compress',
    isStudio: false,
    priority: 0.93,
    preset: { tool: 'compress', targetFormat: 'image/jpeg', targetSizeKb: 50, complianceProfile: 'target-50kb' },
    relatedSlugs: ['compress-image-to-100kb', 'compress-image-to-200kb', 'compress-image', 'passport-photo-maker', 'resize-image', 'remove-exif'],
  },
  {
    slug: 'compress-image-to-100kb',
    category: 'compress',
    isStudio: false,
    priority: 0.93,
    preset: { tool: 'compress', targetFormat: 'image/jpeg', targetSizeKb: 100, complianceProfile: 'target-100kb' },
    relatedSlugs: ['compress-image-to-50kb', 'compress-image-to-200kb', 'compress-image', 'heic-to-jpg', 'resize-image', 'id-card-watermark'],
  },
  {
    slug: 'compress-image-to-200kb',
    category: 'compress',
    isStudio: false,
    priority: 0.92,
    preset: { tool: 'compress', targetFormat: 'image/webp', targetSizeKb: 200 },
    relatedSlugs: ['compress-image-to-50kb', 'compress-image-to-100kb', 'compress-image', 'ds-160-photo-tool', 'passport-photo-maker', 'resize-image'],
  },
  {
    slug: 'heic-to-jpg',
    category: 'compress',
    isStudio: false,
    priority: 0.93,
    preset: { tool: 'compress', targetFormat: 'image/jpeg' },
    relatedSlugs: ['convert-image-format', 'compress-image', 'compress-image-to-200kb', 'remove-exif', 'png-to-webp', 'resize-image'],
  },
  {
    slug: 'remove-exif',
    category: 'compress',
    isStudio: false,
    priority: 0.92,
    preset: { tool: 'compress', targetFormat: 'image/jpeg', inspectExif: true },
    relatedSlugs: ['id-card-watermark', 'redact-screenshot', 'heic-to-jpg', 'compress-image', 'compress-image-to-200kb', 'privacy'],
  },
  {
    slug: 'convert-image-format',
    category: 'compress',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'compress', targetFormat: 'image/png' },
    relatedSlugs: ['heic-to-jpg', 'png-to-webp', 'compress-image', 'remove-exif', 'resize-image', 'crop-image'],
  },
  {
    slug: 'png-to-webp',
    category: 'compress',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'compress', targetFormat: 'image/webp' },
    relatedSlugs: ['compress-image', 'compress-image-to-200kb', 'convert-image-format', 'heic-to-jpg', 'resize-image', 'browser-mockup'],
  },
  // Resize / Crop / Pad family
  {
    slug: 'resize-image',
    category: 'resize',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'resize', resizeMode: 'resize' },
    relatedSlugs: ['discord-emoji-resizer', 'crop-image', 'add-border-to-photo', 'annotate-image', 'compress-image-to-50kb', 'compress-image-to-100kb'],
  },
  {
    slug: 'discord-emoji-resizer',
    category: 'resize',
    isStudio: false,
    priority: 0.92,
    preset: {
      tool: 'resize',
      resizeMode: 'resize',
      resizeWidth: 128,
      resizeHeight: 128,
      targetSizeKb: 256,
      enableSolidBgRemoval: true,
      complianceProfile: 'discord-emoji',
    },
    relatedSlugs: ['resize-image', 'crop-image', 'compress-image-to-200kb', 'compress-image', 'png-to-webp', 'add-border-to-photo'],
  },
  {
    slug: 'crop-image',
    category: 'resize',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'resize', resizeMode: 'crop' },
    relatedSlugs: ['resize-image', 'add-border-to-photo', 'draw-on-image', 'image-grid-splitter', 'combine-photos-side-by-side', 'compress-image'],
  },
  {
    slug: 'add-border-to-photo',
    category: 'resize',
    isStudio: false,
    priority: 0.9,
    preset: { tool: 'resize', resizeMode: 'pad' },
    relatedSlugs: ['film-photo-editor', 'resize-image', 'crop-image', 'photo-collage-grid', 'carousel-splitter', 'studio'],
  },
  // Annotate / Markup family
  {
    slug: 'annotate-image',
    category: 'annotate',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'annotate', annotateTool: 'rect' },
    relatedSlugs: ['magic-eraser', 'draw-on-image', 'redact-screenshot', 'browser-mockup', 'merge-images', 'studio'],
  },
  {
    slug: 'draw-on-image',
    category: 'annotate',
    isStudio: false,
    priority: 0.92,
    preset: { tool: 'annotate', annotateTool: 'brush' },
    relatedSlugs: ['annotate-image', 'redact-screenshot', 'browser-mockup', 'crop-image', 'remove-exif', 'studio'],
  },
  // ID Photo family
  {
    slug: 'passport-photo-maker',
    category: 'id-photo',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'id-photo', idPhotoTab: 'single' },
    relatedSlugs: ['ds-160-photo-tool', 'dv-lottery-photo-tool', 'id-photo-print-sheet', 'id-photo-background-changer', 'compress-image-to-200kb', 'id-card-watermark'],
  },
  {
    slug: 'ds-160-photo-tool',
    category: 'id-photo',
    isStudio: false,
    priority: 0.94,
    preset: {
      tool: 'id-photo',
      idPhotoPreset: 'us-passport',
      idPhotoTab: 'single',
      idPhotoBg: '#FFFFFF',
      targetSizeKb: 240,
      complianceProfile: 'ds-160',
    },
    relatedSlugs: ['dv-lottery-photo-tool', 'id-photo-print-sheet', 'passport-photo-maker', 'id-photo-background-changer', 'compress-image-to-200kb', 'remove-exif'],
  },
  {
    slug: 'dv-lottery-photo-tool',
    category: 'id-photo',
    isStudio: false,
    priority: 0.93,
    preset: {
      tool: 'id-photo',
      idPhotoPreset: 'us-passport',
      idPhotoTab: 'single',
      idPhotoBg: '#FFFFFF',
      targetSizeKb: 240,
      complianceProfile: 'dv-lottery',
    },
    relatedSlugs: ['ds-160-photo-tool', 'id-photo-print-sheet', 'passport-photo-maker', 'heic-to-jpg', 'id-photo-background-changer', 'remove-exif'],
  },
  {
    slug: 'id-photo-background-changer',
    category: 'id-photo',
    isStudio: false,
    priority: 0.94,
    preset: { tool: 'id-photo', idPhotoTab: 'trio' },
    relatedSlugs: ['passport-photo-maker', 'id-photo-print-sheet', 'compress-image-to-200kb', 'remove-exif', 'id-card-watermark', 'resize-image'],
  },
  {
    slug: 'id-photo-print-sheet',
    category: 'id-photo',
    isStudio: false,
    priority: 0.92,
    preset: { tool: 'id-photo', idPhotoTab: 'sheet', complianceProfile: 'print-sheet-4x6' },
    relatedSlugs: ['ds-160-photo-tool', 'dv-lottery-photo-tool', 'passport-photo-maker', 'id-photo-background-changer', 'id-card-watermark', 'merge-photos-to-pdf'],
  },
  // ID Card / Document family
  {
    slug: 'id-card-watermark',
    category: 'id-card',
    isStudio: false,
    priority: 0.95,
    preset: { tool: 'id-card' },
    relatedSlugs: ['passport-photo-maker', 'remove-exif', 'redact-screenshot', 'merge-photos-to-pdf', 'compress-image-to-200kb', 'crop-image'],
  },
  // All Tools directory & Extended creative tools
  {
    slug: 'tools',
    category: 'tools-hub',
    isStudio: false,
    isToolsDirectory: true,
    priority: 0.92,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: [
      'magic-eraser',
      'film-photo-editor',
      'perler-bead-pattern-generator',
      'browser-mockup',
      'merge-images',
      'carousel-splitter',
      'compress-image',
      'resize-image',
      'annotate-image',
      'passport-photo-maker',
      'id-card-watermark',
      'studio',
    ],
  },
  {
    slug: 'magic-eraser',
    category: 'extended',
    isStudio: false,
    extendedToolId: 'magic-eraser',
    priority: 0.93,
    preset: { tool: 'annotate', annotateTool: 'erase' },
    relatedSlugs: [
      'redact-screenshot',
      'annotate-image',
      'film-photo-editor',
      'remove-exif',
      'tools',
      'studio',
    ],
  },
  {
    slug: 'film-photo-editor',
    category: 'extended',
    isStudio: false,
    extendedToolId: 'film-darkroom',
    priority: 0.93,
    preset: { tool: 'resize', resizeMode: 'pad' },
    relatedSlugs: [
      'add-border-to-photo',
      'remove-exif',
      'heic-to-jpg',
      'magic-eraser',
      'tools',
      'studio',
    ],
  },
  {
    slug: 'perler-bead-pattern-generator',
    category: 'extended',
    isStudio: false,
    extendedToolId: 'bead-pattern',
    priority: 0.92,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: [
      'tools',
      'magic-eraser',
      'film-photo-editor',
      'image-grid-splitter',
      'resize-image',
      'studio',
    ],
  },
  // Trust & architecture info pages (E-E-A-T)
  {
    slug: 'about',
    category: 'info',
    isStudio: false,
    isInfoPage: true,
    priority: 0.65,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: ['merge-images', 'browser-mockup', 'carousel-splitter', 'compress-image', 'id-card-watermark', 'privacy'],
  },
  {
    slug: 'privacy',
    category: 'info',
    isStudio: false,
    isInfoPage: true,
    priority: 0.65,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: ['about', 'terms', 'id-card-watermark', 'merge-images', 'compress-image', 'browser-mockup'],
  },
  {
    slug: 'terms',
    category: 'info',
    isStudio: false,
    isInfoPage: true,
    priority: 0.55,
    preset: { tool: 'mockup', mockupModel: 'browser-chrome', canvasSize: 'wide' },
    relatedSlugs: ['about', 'privacy', 'merge-images', 'browser-mockup', 'studio', 'id-card-watermark'],
  },
] as const

export const ROUTE_SLUGS: readonly RouteSlug[] = ROUTE_DEFINITIONS.map((def) => def.slug)

export const TOOL_ROUTE_DEFINITIONS: readonly RouteDefinition[] = ROUTE_DEFINITIONS.filter(
  (def) =>
    !def.isStudio &&
    !def.isInfoPage &&
    !def.isToolsDirectory &&
    !def.extendedToolId &&
    def.slug !== '',
)

export const EXTENDED_ROUTE_DEFINITIONS: readonly RouteDefinition[] = ROUTE_DEFINITIONS.filter(
  (def) => Boolean(def.extendedToolId),
)

export const INFO_ROUTE_DEFINITIONS: readonly RouteDefinition[] = ROUTE_DEFINITIONS.filter(
  (def) => Boolean(def.isInfoPage),
)

const ROUTE_MAP = new Map<RouteSlug, RouteDefinition>(
  ROUTE_DEFINITIONS.map((def) => [def.slug, def]),
)

const SLUG_SET: ReadonlySet<string> = new Set(ROUTE_SLUGS)

export function isLocaleCode(value: string): value is LocaleCode {
  return LOCALE_SET.has(value)
}

export function isRouteSlug(value: string): value is RouteSlug {
  return SLUG_SET.has(value)
}

function readEnvSiteUrl(): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  const fromProcess = proc?.env?.VITE_SITE_URL
  if (fromProcess && fromProcess.trim()) return fromProcess.trim()

  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env
  const fromImportMeta = metaEnv?.VITE_SITE_URL
  if (fromImportMeta && fromImportMeta.trim()) return fromImportMeta.trim()

  return undefined
}

export function getSiteUrl(override?: string): string {
  const candidate = (override ?? readEnvSiteUrl() ?? DEFAULT_SITE_URL).trim()
  return candidate.replace(/\/+$/, '') || DEFAULT_SITE_URL
}

export function getRouteDefinition(slug: RouteSlug): RouteDefinition {
  const found = ROUTE_MAP.get(slug)
  if (!found) {
    return ROUTE_DEFINITIONS[0]
  }
  return found
}

export function buildLocalizedPath(locale: LocaleCode, slug: RouteSlug): string {
  if (locale === DEFAULT_LOCALE) {
    return slug === '' ? '/' : `/${slug}/`
  }
  return slug === '' ? `/${locale}/` : `/${locale}/${slug}/`
}

export function buildCanonicalUrl(
  locale: LocaleCode,
  slug: RouteSlug,
  siteUrl?: string,
): string {
  const base = getSiteUrl(siteUrl)
  const path = buildLocalizedPath(locale, slug)
  return `${base}${path}`
}

export function getHreflangLinks(slug: RouteSlug, siteUrl?: string): HreflangLink[] {
  const links: HreflangLink[] = LOCALE_CODES.map((locale) => ({
    hreflang: getHreflangCode(locale),
    href: buildCanonicalUrl(locale, slug, siteUrl),
  }))
  links.push({
    hreflang: 'x-default',
    href: buildCanonicalUrl(DEFAULT_LOCALE, slug, siteUrl),
  })
  return links
}

function toResolvedRoute(
  locale: LocaleCode,
  def: RouteDefinition,
  isFallback: boolean,
): ResolvedRoute {
  return {
    locale,
    slug: def.slug,
    path: buildLocalizedPath(locale, def.slug),
    category: def.category,
    isStudio: def.isStudio,
    isInfoPage: Boolean(def.isInfoPage),
    isToolsDirectory: Boolean(def.isToolsDirectory),
    ...(def.extendedToolId ? { extendedToolId: def.extendedToolId } : {}),
    isFallback,
    priority: def.priority,
    preset: { ...def.preset },
    tool: def.preset.tool,
    relatedSlugs: def.relatedSlugs,
  }
}

export function resolvePathname(pathname: string): ResolvedRoute {
  const cleaned = pathname.split(/[?#]/, 1)[0].trim().toLowerCase()
  const segments = cleaned.split('/').filter(Boolean)

  if (segments.length === 0) {
    return toResolvedRoute(DEFAULT_LOCALE, getRouteDefinition(''), false)
  }

  let locale: LocaleCode = DEFAULT_LOCALE
  let rest = segments

  if (segments[0] === 'en') {
    // Redirect-safe normalization for explicit /en/... paths back to root English canonical
    locale = 'en'
    rest = segments.slice(1)
  } else if (isLocaleCode(segments[0])) {
    locale = segments[0]
    rest = segments.slice(1)
  }

  if (rest.length === 0) {
    return toResolvedRoute(locale, getRouteDefinition(''), false)
  }

  const candidateSlug = rest.join('/')
  if (isRouteSlug(candidateSlug)) {
    return toResolvedRoute(locale, getRouteDefinition(candidateSlug), false)
  }

  return toResolvedRoute(locale, getRouteDefinition(''), true)
}

const COMPRESS_HUB_QUICK_LINKS: readonly RouteSlug[] = [
  'compress-image',
  'compress-image-to-50kb',
  'compress-image-to-100kb',
  'compress-image-to-200kb',
  'discord-emoji-resizer',
]

const ID_PHOTO_HUB_QUICK_LINKS: readonly RouteSlug[] = [
  'passport-photo-maker',
  'ds-160-photo-tool',
  'dv-lottery-photo-tool',
  'id-photo-print-sheet',
  'id-photo-background-changer',
]

const RESIZE_HUB_QUICK_LINKS: readonly RouteSlug[] = [
  'resize-image',
  'discord-emoji-resizer',
  'crop-image',
  'compress-image-to-50kb',
  'compress-image-to-100kb',
]

const MOCKUP_HUB_QUICK_LINKS: readonly RouteSlug[] = [
  'device-mockup',
  'macbook-mockup',
  'app-store-screenshots',
  'android-store-screenshots',
  'iphone-mockup',
]

const ANNOTATE_HUB_QUICK_LINKS: readonly RouteSlug[] = [
  'annotate-image',
  'draw-on-image',
  'redact-screenshot',
  'browser-mockup',
  'stitch-screenshots',
]

const HUB_QUICK_LINK_MAP: Partial<Record<RouteSlug, readonly RouteSlug[]>> = {
  'device-mockup': MOCKUP_HUB_QUICK_LINKS,
  'macbook-mockup': MOCKUP_HUB_QUICK_LINKS,
  'app-store-screenshots': MOCKUP_HUB_QUICK_LINKS,
  'android-store-screenshots': MOCKUP_HUB_QUICK_LINKS,
  'compress-image': COMPRESS_HUB_QUICK_LINKS,
  'compress-image-to-50kb': COMPRESS_HUB_QUICK_LINKS,
  'compress-image-to-100kb': COMPRESS_HUB_QUICK_LINKS,
  'compress-image-to-200kb': COMPRESS_HUB_QUICK_LINKS,
  'passport-photo-maker': ID_PHOTO_HUB_QUICK_LINKS,
  'ds-160-photo-tool': ID_PHOTO_HUB_QUICK_LINKS,
  'dv-lottery-photo-tool': ID_PHOTO_HUB_QUICK_LINKS,
  'id-photo-print-sheet': ID_PHOTO_HUB_QUICK_LINKS,
  'id-photo-background-changer': ID_PHOTO_HUB_QUICK_LINKS,
  'resize-image': RESIZE_HUB_QUICK_LINKS,
  'discord-emoji-resizer': RESIZE_HUB_QUICK_LINKS,
  'annotate-image': ANNOTATE_HUB_QUICK_LINKS,
  'draw-on-image': ANNOTATE_HUB_QUICK_LINKS,
  'redact-screenshot': ANNOTATE_HUB_QUICK_LINKS,
}

export function getRelatedRoutes(slug: RouteSlug, locale: LocaleCode): ResolvedRoute[] {
  const def = getRouteDefinition(slug)
  return def.relatedSlugs.map((relatedSlug) =>
    toResolvedRoute(locale, getRouteDefinition(relatedSlug), false),
  )
}

export function getHubQuickLinks(slug: RouteSlug, locale: LocaleCode): ResolvedRoute[] {
  const targets = HUB_QUICK_LINK_MAP[slug]
  if (!targets) return []
  return targets.map((targetSlug) =>
    toResolvedRoute(locale, getRouteDefinition(targetSlug), false),
  )
}

export const ALL_ROUTES: readonly ResolvedRoute[] = LOCALE_CODES.flatMap((locale) =>
  ROUTE_DEFINITIONS.map((def) => toResolvedRoute(locale, def, false)),
)
