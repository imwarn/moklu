/**
 * [INPUT]: depends on CoreRouteSlug, ExtendedLocaleBundle, ExtendedRouteSlug, LocaleBundle, LocaleCode, RouteCopy, RouteSlug, ToolsDirectoryUiLabels, and UiLabels types from ./types.ts; depends on EXTENDED_TOOL_SLUGS from ./extendedTools.ts; dynamically imports ./locales/{en,zh,ja,ko}.ts and ./locales/extended/{en,zh,ja,ko}.ts on demand (with automatic top-level eager preload in SSR, Node SSG, and Vitest)
 * [OUTPUT]: exports LOCALE_BUNDLES, SUPPORTED_LOCALES, isExtendedSeoSlug, hasSeoLocale, hasExtendedSeoLocale, preloadSeoLocale, preloadExtendedSeoLocale, preloadAllSeoLocales, getLocaleBundle, getUiLabels, getToolsDirectoryUi, getRouteCopy, and getOgLocale
 * [POS]: central code-split i18n registry and lookup facade within src/seo, ensuring existing 168 core pages never download extended SEO copy until navigating to /tools/ or an extended tool route
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { EXTENDED_TOOL_SLUGS } from './extendedTools.ts'
import { importExtendedSeoLocale } from './locales/extended/index.ts'
import type {
  CoreRouteSlug,
  ExtendedLocaleBundle,
  ExtendedRouteSlug,
  LocaleBundle,
  LocaleCode,
  RouteCopy,
  RouteSlug,
  ToolsDirectoryUiLabels,
  UiLabels,
} from './types.ts'

export const SUPPORTED_LOCALES: readonly {
  code: LocaleCode
  nativeName: string
  shortLabel: string
  ogLocale: string
}[] = [
  { code: 'en', nativeName: 'English', shortLabel: 'EN', ogLocale: 'en_US' },
  { code: 'zh', nativeName: '简体中文', shortLabel: '中文', ogLocale: 'zh_CN' },
  { code: 'ja', nativeName: '日本語', shortLabel: '日本語', ogLocale: 'ja_JP' },
  { code: 'ko', nativeName: '한국어', shortLabel: '한국어', ogLocale: 'ko_KR' },
] as const

const OG_LOCALE_BY_CODE: Readonly<Record<LocaleCode, string>> = {
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
  ko: 'ko_KR',
}

const ALL_SEO_LOCALE_CODES: readonly LocaleCode[] = ['en', 'zh', 'ja', 'ko']
const EXTENDED_SEO_SLUG_SET: ReadonlySet<string> = new Set<string>(['tools', ...EXTENDED_TOOL_SLUGS])

const seoLocaleRegistry = new Map<LocaleCode, LocaleBundle>()
const pendingSeoLocaleLoads = new Map<LocaleCode, Promise<LocaleBundle>>()
const extendedLocaleRegistry = new Map<LocaleCode, ExtendedLocaleBundle>()
const pendingExtendedLocaleLoads = new Map<LocaleCode, Promise<ExtendedLocaleBundle>>()

// Populated incrementally on client routes and eagerly in SSR/Node/Vitest.
export const LOCALE_BUNDLES = {} as Record<LocaleCode, LocaleBundle>

function registerSeoLocale(locale: LocaleCode, bundle: LocaleBundle): LocaleBundle {
  seoLocaleRegistry.set(locale, bundle)
  LOCALE_BUNDLES[locale] = bundle
  return bundle
}

function importSeoLocale(locale: LocaleCode): Promise<LocaleBundle> {
  switch (locale) {
    case 'zh':
      return import('./locales/zh.ts').then((m) => m.ZH_LOCALE)
    case 'ja':
      return import('./locales/ja.ts').then((m) => m.JA_LOCALE)
    case 'ko':
      return import('./locales/ko.ts').then((m) => m.KO_LOCALE)
    case 'en':
    default:
      return import('./locales/en.ts').then((m) => m.EN_LOCALE)
  }
}

export function isExtendedSeoSlug(slug: string): slug is ExtendedRouteSlug {
  return EXTENDED_SEO_SLUG_SET.has(slug)
}

export function hasSeoLocale(locale: LocaleCode): boolean {
  return seoLocaleRegistry.has(locale)
}

export function hasExtendedSeoLocale(locale: LocaleCode): boolean {
  return extendedLocaleRegistry.has(locale)
}

export function preloadExtendedSeoLocale(locale: LocaleCode): Promise<ExtendedLocaleBundle> {
  const cached = extendedLocaleRegistry.get(locale)
  if (cached) return Promise.resolve(cached)

  const pending = pendingExtendedLocaleLoads.get(locale)
  if (pending) return pending

  const promise = importExtendedSeoLocale(locale)
    .then((bundle) => {
      extendedLocaleRegistry.set(locale, bundle)
      return bundle
    })
    .finally(() => {
      pendingExtendedLocaleLoads.delete(locale)
    })

  pendingExtendedLocaleLoads.set(locale, promise)
  return promise
}

function loadCoreSeoLocale(locale: LocaleCode): Promise<LocaleBundle> {
  const cached = seoLocaleRegistry.get(locale)
  if (cached) return Promise.resolve(cached)

  const pending = pendingSeoLocaleLoads.get(locale)
  if (pending) return pending

  const promise = importSeoLocale(locale)
    .then((bundle) => registerSeoLocale(locale, bundle))
    .finally(() => {
      pendingSeoLocaleLoads.delete(locale)
    })

  pendingSeoLocaleLoads.set(locale, promise)
  return promise
}

export function preloadSeoLocale(locale: LocaleCode, slug?: RouteSlug): Promise<LocaleBundle> {
  const corePromise = loadCoreSeoLocale(locale)
  if (slug && isExtendedSeoSlug(slug)) {
    return Promise.all([corePromise, preloadExtendedSeoLocale(locale)]).then(([bundle]) => bundle)
  }
  return corePromise
}

export async function preloadAllSeoLocales(): Promise<void> {
  await Promise.all(
    ALL_SEO_LOCALE_CODES.flatMap((locale) => [
      loadCoreSeoLocale(locale),
      preloadExtendedSeoLocale(locale),
    ]),
  )
}

// Eagerly register all 4 core and extended locales in Node SSG, Vite SSR, and Vitest;
// Rolldown dead-code-eliminates this branch (and its top-level await) in client builds.
if (typeof import.meta.env === 'undefined' || import.meta.env.SSR || import.meta.env.MODE === 'test') {
  await preloadAllSeoLocales()
}

export function getLocaleBundle(locale: LocaleCode): LocaleBundle {
  const bundle =
    seoLocaleRegistry.get(locale) ??
    seoLocaleRegistry.get('en') ??
    seoLocaleRegistry.values().next().value
  if (!bundle) {
    throw new Error(`SEO locale "${locale}" is not loaded yet. Call preloadSeoLocale("${locale}") before rendering.`)
  }
  return bundle
}

export function getUiLabels(locale: LocaleCode): UiLabels {
  return getLocaleBundle(locale).ui
}

export function getToolsDirectoryUi(locale: LocaleCode): ToolsDirectoryUiLabels {
  const extended =
    extendedLocaleRegistry.get(locale) ??
    extendedLocaleRegistry.get('en') ??
    extendedLocaleRegistry.values().next().value
  if (extended) {
    return extended.directoryUi
  }
  const ui = getUiLabels(locale)
  return {
    searchPlaceholder: ui.directoryHeading,
    searchAriaLabel: ui.directoryHeading,
    clearSearch: 'Clear',
    clearFilters: 'Clear',
    emptyTitle: ui.directoryHeading,
    emptyDescription: ui.directorySubheading,
    resultsCountLabel: ui.navAllTools,
    categoryAll: ui.navAllTools,
    categoryExtended: ui.navExtendedTools,
    categoryMockups: ui.footerGroups.mockups,
    categoryMergeSplit: ui.footerGroups.mergeSplit,
    categoryOptimizeResize: ui.footerGroups.optimizeResize,
    categoryAnnotateId: ui.footerGroups.documentsStudio,
    extendedSectionHeading: ui.navExtendedTools,
    extendedSectionSubheading: ui.extendedNavSummaries.tools.shortDescription,
    coreSectionHeading: ui.directoryHeading,
    coreSectionSubheading: ui.directorySubheading,
    openToolCta: ui.openStudio,
    localBadge: ui.privacyBadge,
    extendedBadge: ui.extendedToolBadge,
    backToAllTools: ui.backToAllTools,
    studioCardTitle: ui.openStudio,
    studioCardDescription: ui.studioBannerDescription,
    popularPresetsHeading: ui.quickLinksLabel,
  }
}

function buildExtendedRouteSummaryFallback(
  bundle: LocaleBundle,
  slug: ExtendedRouteSlug,
): RouteCopy {
  const summary = bundle.ui.extendedNavSummaries[slug]
  const fallbackStep = { title: summary.navLabel, description: summary.shortDescription }
  return {
    navLabel: summary.navLabel,
    title: `${summary.navLabel} | ${bundle.ui.brandName}`,
    metaDescription: summary.shortDescription,
    badge: summary.badge,
    h1: summary.navLabel,
    subtitle: summary.shortDescription,
    steps: [fallbackStep, fallbackStep, fallbackStep],
    highlights: [fallbackStep, fallbackStep, fallbackStep],
    faqs: [],
  }
}

export function getRouteCopy(locale: LocaleCode, slug: RouteSlug): RouteCopy {
  const bundle = getLocaleBundle(locale)
  if (isExtendedSeoSlug(slug)) {
    const extended = extendedLocaleRegistry.get(locale)
    if (extended) {
      return extended.routes[slug]
    }
    return buildExtendedRouteSummaryFallback(bundle, slug)
  }
  const coreSlug: CoreRouteSlug = slug
  const fallbackEn = seoLocaleRegistry.get('en')
  return bundle.routes[coreSlug] ?? fallbackEn?.routes[coreSlug] ?? bundle.routes[''] ?? fallbackEn?.routes['']
}

export function getOgLocale(locale: LocaleCode): string {
  return OG_LOCALE_BY_CODE[locale] ?? OG_LOCALE_BY_CODE.en
}
