/**
 * [INPUT]: none (leaf domain contract for the SEO, i18n, extended tool registry, and SSG subsystem)
 * [OUTPUT]: exports LocaleCode, HtmlLangCode, HreflangCode, ToolId, ExtendedToolId, ExtendedRouteSlug, RouteCategory, InfoPageSlug, RouteSlug, CoreRouteSlug, SecondaryToolSlug, IdPhotoRouteSlug, LongTailRouteSlug, StoreMockupRouteSlug, GrowthRouteSlug, ComplianceProfileId, RoutePreset, RouteDefinition, ResolvedRoute, HreflangLink, RouteSpecTable, RouteCopy, ExtendedNavSummary, UiLabels, ToolsDirectoryUiLabels, ExtendedLocaleBundle, and LocaleBundle types
 * [POS]: foundational type contract within src/seo, imported by routes.ts, extendedTools.ts, locales/*.ts, locales/extended/*.ts, i18n.ts, schema.ts, useSeoHead.ts, UI chrome, and prerender-seo.mjs
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export type LocaleCode = 'en' | 'zh' | 'ja' | 'ko'

export type HtmlLangCode = 'en' | 'zh-CN' | 'ja' | 'ko'

export type HreflangCode = 'en' | 'zh-Hans' | 'ja' | 'ko' | 'x-default'

export type ToolId = 'mockup' | 'merge' | 'split' | 'compress' | 'resize' | 'annotate' | 'id-photo' | 'id-card'

export type ExtendedToolId = 'bead-pattern' | 'magic-eraser' | 'film-darkroom'

export type ExtendedRouteSlug =
  | 'tools'
  | 'perler-bead-pattern-generator'
  | 'magic-eraser'
  | 'film-photo-editor'

export type RouteCategory = 'hub' | 'studio' | 'info' | 'tools-hub' | 'extended' | ToolId

export type InfoPageSlug = 'about' | 'privacy' | 'terms'

export type RouteSlug =
  | ''
  | 'studio'
  | 'browser-mockup'
  | 'macbook-mockup'
  | 'iphone-mockup'
  | 'ipad-mockup'
  | 'watch-mockup'
  | 'device-mockup'
  | 'app-store-screenshots'
  | 'android-store-screenshots'
  | 'redact-screenshot'
  | 'merge-images'
  | 'combine-photos-side-by-side'
  | 'stitch-images-vertically'
  | 'stitch-screenshots'
  | 'photo-collage-grid'
  | 'merge-photos-to-pdf'
  | 'carousel-splitter'
  | 'image-grid-splitter'
  | 'compress-image'
  | 'compress-image-to-50kb'
  | 'compress-image-to-100kb'
  | 'compress-image-to-200kb'
  | 'heic-to-jpg'
  | 'remove-exif'
  | 'convert-image-format'
  | 'png-to-webp'
  | 'resize-image'
  | 'discord-emoji-resizer'
  | 'crop-image'
  | 'add-border-to-photo'
  | 'annotate-image'
  | 'draw-on-image'
  | 'passport-photo-maker'
  | 'ds-160-photo-tool'
  | 'dv-lottery-photo-tool'
  | 'id-photo-background-changer'
  | 'id-photo-print-sheet'
  | 'id-card-watermark'
  | InfoPageSlug
  | ExtendedRouteSlug

export type CoreRouteSlug = Exclude<RouteSlug, ExtendedRouteSlug>

export type SecondaryToolSlug = Extract<
  RouteSlug,
  | 'merge-photos-to-pdf'
  | 'carousel-splitter'
  | 'image-grid-splitter'
  | 'compress-image'
  | 'convert-image-format'
  | 'png-to-webp'
  | 'resize-image'
  | 'crop-image'
  | 'add-border-to-photo'
  | 'id-card-watermark'
>

export type IdPhotoRouteSlug = Extract<
  RouteSlug,
  | 'passport-photo-maker'
  | 'id-photo-background-changer'
  | 'id-photo-print-sheet'
>

export type LongTailRouteSlug = Extract<
  RouteSlug,
  | 'ds-160-photo-tool'
  | 'dv-lottery-photo-tool'
  | 'compress-image-to-50kb'
  | 'compress-image-to-100kb'
  | 'discord-emoji-resizer'
>

export type StoreMockupRouteSlug = Extract<
  RouteSlug,
  'macbook-mockup' | 'android-store-screenshots'
>

export type GrowthRouteSlug = Extract<
  RouteSlug,
  | 'ipad-mockup'
  | 'watch-mockup'
  | 'stitch-screenshots'
  | 'heic-to-jpg'
  | 'remove-exif'
  | 'compress-image-to-200kb'
  | 'redact-screenshot'
  | 'annotate-image'
  | 'draw-on-image'
  | IdPhotoRouteSlug
  | LongTailRouteSlug
  | StoreMockupRouteSlug
>

export type ComplianceProfileId =
  | 'ds-160'
  | 'dv-lottery'
  | 'target-50kb'
  | 'target-100kb'
  | 'discord-emoji'
  | 'print-sheet-4x6'

export interface RoutePreset {
  tool: ToolId
  mockupModel?: string
  canvasSize?: string
  mergeDirection?: 'horizontal' | 'vertical' | 'grid'
  mergeFormat?: 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf'
  removeOverlap?: boolean
  pdfMode?: 'multipage' | 'single'
  splitMode?: 'carousel' | 'grid'
  targetFormat?: 'image/png' | 'image/jpeg' | 'image/webp'
  targetSizeKb?: number
  inspectExif?: boolean
  enableRedact?: boolean
  resizeMode?: 'resize' | 'crop' | 'pad'
  resizeWidth?: number
  resizeHeight?: number
  enableSolidBgRemoval?: boolean
  annotateTool?: 'select' | 'brush' | 'erase' | 'rect' | 'arrow' | 'text'
  idPhotoPreset?: string
  idPhotoTab?: 'single' | 'trio' | 'sheet'
  idPhotoBg?: string
  complianceProfile?: ComplianceProfileId
}

export interface RouteDefinition {
  slug: RouteSlug
  category: RouteCategory
  isStudio: boolean
  isInfoPage?: boolean
  isToolsDirectory?: boolean
  extendedToolId?: ExtendedToolId
  priority: number
  preset: RoutePreset
  relatedSlugs: readonly RouteSlug[]
}

export interface ResolvedRoute {
  locale: LocaleCode
  slug: RouteSlug
  path: string
  category: RouteCategory
  isStudio: boolean
  isInfoPage: boolean
  isToolsDirectory: boolean
  extendedToolId?: ExtendedToolId
  isFallback: boolean
  priority: number
  preset: RoutePreset
  tool: ToolId
  relatedSlugs: readonly RouteSlug[]
}

export interface HreflangLink {
  hreflang: HreflangCode
  href: string
}

export interface HowToStepCopy {
  title: string
  description: string
}

export interface HighlightCopy {
  title: string
  description: string
}

export interface FaqItemCopy {
  question: string
  answer: string
}

export interface RouteSpecTable {
  heading: string
  subheading?: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

export interface RouteCopy {
  navLabel: string
  title: string
  metaDescription: string
  badge: string
  h1: string
  subtitle: string
  specTable?: RouteSpecTable
  steps: readonly [HowToStepCopy, HowToStepCopy, HowToStepCopy]
  highlights: readonly [HighlightCopy, HighlightCopy, HighlightCopy]
  faqs: readonly FaqItemCopy[]
}

export interface ExtendedNavSummary {
  navLabel: string
  badge: string
  shortDescription: string
}

export interface UiLabels {
  brandName: string
  brandTagline: string
  skipToContent: string
  openStudio: string
  openStudioShort: string
  openInStudioCta: string
  proBadge: string
  proUpgrade: string
  proActive: string
  themeLight: string
  themeDark: string
  toggleThemeAria: string
  languageLabel: string
  menuToggleAria: string
  primaryNavAria: string
  mobileNavAria: string
  quickLinksLabel: string
  navMore: string
  navMoreAria: string
  navAllTools: string
  navExtendedTools: string
  navCoreOverflowLabel: string
  backToAllTools: string
  extendedToolBadge: string
  extendedNavSummaries: Record<ExtendedRouteSlug, ExtendedNavSummary>
  navCategories: Record<ToolId, string>
  dropzoneTitle: string
  dropzoneSubtitle: string
  privacyBadge: string
  privacyBannerTitle: string
  privacyBannerDescription: string
  privacyProofPoints: readonly [string, string, string]
  howToHeading: string
  howToSubheading: string
  highlightsHeading: string
  highlightsSubheading: string
  relatedToolsHeading: string
  relatedToolsSubheading: string
  directoryHeading: string
  directorySubheading: string
  faqHeading: string
  faqSubheading: string
  studioBannerTitle: string
  studioBannerDescription: string
  studioBannerAction: string
  studioBannerProAction: string
  footerDescription: string
  footerGroups: {
    mockups: string
    mergeSplit: string
    optimizeResize: string
    documentsStudio: string
  }
  footerLanguages: string
  footerOpenSource: string
  footerLocalFirstNote: string
  footerCopyright: string
}

export interface ToolsDirectoryUiLabels {
  searchPlaceholder: string
  searchAriaLabel: string
  clearSearch: string
  clearFilters: string
  emptyTitle: string
  emptyDescription: string
  resultsCountLabel: string
  categoryAll: string
  categoryExtended: string
  categoryMockups: string
  categoryMergeSplit: string
  categoryOptimizeResize: string
  categoryAnnotateId: string
  extendedSectionHeading: string
  extendedSectionSubheading: string
  coreSectionHeading: string
  coreSectionSubheading: string
  openToolCta: string
  localBadge: string
  extendedBadge: string
  backToAllTools: string
  studioCardTitle: string
  studioCardDescription: string
  popularPresetsHeading: string
}

export interface ExtendedLocaleBundle {
  code: LocaleCode
  directoryUi: ToolsDirectoryUiLabels
  routes: Record<ExtendedRouteSlug, RouteCopy>
}

export interface LocaleBundle {
  code: LocaleCode
  nativeName: string
  shortLabel: string
  ogLocale: string
  ui: UiLabels
  routes: Record<CoreRouteSlug, RouteCopy>
}
