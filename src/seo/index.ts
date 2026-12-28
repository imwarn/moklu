/**
 * [INPUT]: depends on types, extendedTools, routes, i18n, notFoundCopy, navHelpers, schema, useSeoHead, quickFacts, InfoPageContent, NotFoundContent, SiteHeader, SeoLandingSections, and SiteFooter within src/seo
 * [OUTPUT]: re-exports the complete public SEO, extended tool registry, i18n, nav-helper, schema, head-management, Quick Facts, trust info page, 404 Not Found view, and UI chrome API for src/App.tsx and src/pages/*
 * [POS]: sole external entry barrel for the src/seo module
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export type {
  LocaleCode,
  HtmlLangCode,
  HreflangCode,
  ToolId,
  ExtendedToolId,
  ExtendedRouteSlug,
  RouteCategory,
  InfoPageSlug,
  RouteSlug,
  CoreRouteSlug,
  SecondaryToolSlug,
  IdPhotoRouteSlug,
  LongTailRouteSlug,
  StoreMockupRouteSlug,
  GrowthRouteSlug,
  ComplianceProfileId,
  RoutePreset,
  RouteDefinition,
  ResolvedRoute,
  HreflangLink,
  HowToStepCopy,
  HighlightCopy,
  FaqItemCopy,
  RouteSpecTable,
  RouteCopy,
  ExtendedNavSummary,
  UiLabels,
  ToolsDirectoryUiLabels,
  ExtendedLocaleBundle,
  LocaleBundle,
} from './types.ts'

export type {
  ExtendedToolCategory,
  ExtendedToolBadgeType,
  ExtendedToolSlug,
  ExtendedToolRegistryEntry,
} from './extendedTools.ts'

export {
  EXTENDED_TOOLS,
  EXTENDED_TOOL_SLUGS,
  isExtendedToolId,
  getExtendedToolById,
  getExtendedToolBySlug,
} from './extendedTools.ts'

export {
  DEFAULT_SITE_URL,
  DEFAULT_LOCALE,
  LOCALE_CODES,
  PRIMARY_TOOL_SLUGS,
  ROUTE_DEFINITIONS,
  ROUTE_SLUGS,
  TOOL_ROUTE_DEFINITIONS,
  EXTENDED_ROUTE_DEFINITIONS,
  INFO_ROUTE_DEFINITIONS,
  ALL_ROUTES,
  getHtmlLang,
  getHreflangCode,
  isLocaleCode,
  isRouteSlug,
  getSiteUrl,
  getRouteDefinition,
  buildLocalizedPath,
  buildCanonicalUrl,
  getHreflangLinks,
  resolvePathname,
  getRelatedRoutes,
  getHubQuickLinks,
} from './routes.ts'

export { handleSpaLinkClick } from './navHelpers.ts'

export {
  LOCALE_BUNDLES,
  SUPPORTED_LOCALES,
  isExtendedSeoSlug,
  hasSeoLocale,
  hasExtendedSeoLocale,
  preloadSeoLocale,
  preloadExtendedSeoLocale,
  preloadAllSeoLocales,
  getLocaleBundle,
  getUiLabels,
  getToolsDirectoryUi,
  getRouteCopy,
  getOgLocale,
} from './i18n.ts'

export type {
  ApplicationCategory,
  OrganizationSchema,
  WebSiteSchema,
  BreadcrumbListSchema,
  WebPageSchema,
  ItemListEntrySchema,
  ItemListSchema,
  CollectionPageSchema,
  WebApplicationSchema,
  HowToSchema,
  FaqPageSchema,
  RouteStructuredData,
} from './schema.ts'

export {
  MOKLU_GITHUB_URL,
  resolveApplicationCategory,
  buildOrganizationSchema,
  buildWebSiteSchema,
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  buildCollectionPageSchema,
  buildWebApplicationSchema,
  buildHowToSchema,
  buildFaqPageSchema,
  buildRouteSchemas,
  buildRouteSchemaList,
  serializeJsonLd,
} from './schema.ts'

export { applySeoHead, useSeoHead } from './useSeoHead.ts'

export type { QuickFactItem, ToolQuickFacts } from './quickFacts.ts'
export { getToolQuickFacts } from './quickFacts.ts'

export type { InfoPageContentProps } from './InfoPageContent.tsx'
export { InfoPageContent } from './InfoPageContent.tsx'

export type { NotFoundCopy } from './notFoundCopy.ts'
export { getNotFoundCopy } from './notFoundCopy.ts'

export type { NotFoundContentProps } from './NotFoundContent.tsx'
export { NotFoundContent } from './NotFoundContent.tsx'

export type { SiteHeaderProps } from './SiteHeader.tsx'
export { SiteHeader } from './SiteHeader.tsx'

export type { SeoLandingSectionsProps } from './SeoLandingSections.tsx'
export { SeoLandingSections } from './SeoLandingSections.tsx'

export type { SiteFooterProps } from './SiteFooter.tsx'
export { SiteFooter } from './SiteFooter.tsx'
