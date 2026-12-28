/**
 * [INPUT]: depends on react (Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useState), src/seo (InfoPageContent, NotFoundContent, SeoLandingSections, SiteFooter, SiteHeader, buildLocalizedPath, getHubQuickLinks, getRouteCopy, getUiLabels, handleSpaLinkClick, useSeoHead, ResolvedRoute), ToolsDirectoryContent from @/seo/ToolsDirectoryContent, QuickWorkspace from @/workspace/QuickWorkspace, ExtendedToolShell from @/workspace/extended/ExtendedToolShell, StudioHandoffPayload from @/workspace/types, lazy createToolsWorkspaceEngines from @/workspace/engineAdapter, dynamic import of @/bridge/studioHandoff (stageImagesIntoStudioAfterBootstrap), src/commercial/entitlements (isEffectivePro, useEntitlementStore), lazy-loaded @/commercial/PricingModal, src/theme/themeStore (applyDocumentTheme, useThemeStore), buildNotFoundTelemetryProps/trackFunnelEvent from @/utils/telemetry, and PhoneModel from @/types
 * [OUTPUT]: exports ToolLandingPage component rendering the /tools/ ToolsDirectoryContent, isolated ExtendedToolShell on extended tool routes, zero-splash above-the-fold QuickWorkspace + Hub & Spoke quick-links strip on core routes, editorial InfoPageContent on /about|/privacy|/terms, or 4-locale NotFoundContent on fallback routes (emitting privacy-safe not_found_view / tool_view telemetry), plus localized SEO sections, pre-paint adaptive Light/Dark chrome sync, on-demand PricingModal, and lazy Studio handoff
 * [POS]: primary landing page in src/pages; serves '/', /tools/, extended tools, all SEO tool routes, /about|/privacy|/terms, and 404 fallback routes across en/zh/ja/ko without loading Konva, Studio stores, unused tool panels, or unused extended apps
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { isEffectivePro, useEntitlementStore } from '@/commercial/entitlements'
import {
  InfoPageContent,
  NotFoundContent,
  SeoLandingSections,
  SiteFooter,
  SiteHeader,
  buildLocalizedPath,
  getHubQuickLinks,
  getRouteCopy,
  getUiLabels,
  handleSpaLinkClick,
  useSeoHead,
  type ResolvedRoute,
} from '@/seo'
import { ToolsDirectoryContent } from '@/seo/ToolsDirectoryContent'
import { applyDocumentTheme, useThemeStore } from '@/theme/themeStore'
import type { PhoneModel } from '@/types'
import { buildNotFoundTelemetryProps, trackFunnelEvent } from '@/utils/telemetry'
import { QuickWorkspace } from '@/workspace/QuickWorkspace'
import { ExtendedToolShell } from '@/workspace/extended/ExtendedToolShell'
import { createToolsWorkspaceEngines } from '@/workspace/engineAdapter'
import type { StudioHandoffPayload as WorkspaceHandoffPayload } from '@/workspace/types'

const PricingModal = lazy(() =>
  import('@/commercial/PricingModal').then((m) => ({ default: m.PricingModal })),
)

const VALID_PHONE_MODELS = new Set<PhoneModel>([
  'iphone-16-pro',
  'iphone-16-pro-plain',
  'pixel-9',
  'pixel-9-plain',
  'apple-watch',
  'wear-os',
  'ipad-13',
  'android-tablet',
  'screen-16-9',
  'screen-16-10',
  'browser-chrome',
  'browser-safari',
  'browser-minimal',
])

function toPhoneModel(value?: string): PhoneModel | undefined {
  if (!value) return undefined
  return VALID_PHONE_MODELS.has(value as PhoneModel) ? (value as PhoneModel) : undefined
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export interface ToolLandingPageProps {
  route: ResolvedRoute
  onNavigate: (path: string) => void
}

export function ToolLandingPage({ route, onNavigate }: ToolLandingPageProps) {
  useSeoHead(route)

  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)
  const syncSystemTheme = useThemeStore((s) => s.syncSystemTheme)

  const tier = useEntitlementStore((s) => s.tier)
  const proPreviewEnabled = useEntitlementStore((s) => s.proPreviewEnabled)
  const isPro = isEffectivePro({ tier, proPreviewEnabled })

  const [pricingOpen, setPricingOpen] = useState(false)
  const engines = useMemo(() => createToolsWorkspaceEngines(), [])
  const copy = getRouteCopy(route.locale, route.slug)
  const ui = getUiLabels(route.locale)
  const hubQuickLinks = useMemo(
    () =>
      route.isToolsDirectory || route.extendedToolId
        ? []
        : getHubQuickLinks(route.slug, route.locale),
    [route.extendedToolId, route.isToolsDirectory, route.locale, route.slug],
  )
  const isDark = resolvedTheme === 'dark'
  const telemetryTool = route.isToolsDirectory
    ? 'tools-hub'
    : (route.extendedToolId ?? route.tool)

  // Sync Light/Dark document theme synchronously before paint so returning from dark /studio never flashes.
  useIsomorphicLayoutEffect(() => {
    applyDocumentTheme(resolvedTheme, 'workspace')
    document.documentElement.dataset.surface = 'workspace'
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => syncSystemTheme(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [syncSystemTheme])

  const notFoundPath = typeof window !== 'undefined' ? window.location.pathname : '/404'

  useEffect(() => {
    if (route.isFallback) {
      trackFunnelEvent('not_found_view', buildNotFoundTelemetryProps(notFoundPath, route.locale))
      return
    }
    if (route.isInfoPage) return
    trackFunnelEvent('tool_view', {
      tool: telemetryTool,
      slug: route.slug || 'home',
      locale: route.locale,
    })
  }, [notFoundPath, route.isFallback, route.isInfoPage, route.locale, route.slug, telemetryTool])

  const handleOpenProModal = useCallback(() => {
    trackFunnelEvent('pro_cta_clicked', {
      tool: telemetryTool,
      slug: route.slug || 'home',
      locale: route.locale,
    })
    setPricingOpen(true)
  }, [route.locale, route.slug, telemetryTool])

  const handleOpenInStudio = useCallback(
    (payload: WorkspaceHandoffPayload) => {
      trackFunnelEvent('studio_handoff', {
        tool: telemetryTool,
        mode: payload.mode ?? 'canvas',
        locale: route.locale,
      })
      void import('@/bridge/studioHandoff')
        .then(({ stageImagesIntoStudioAfterBootstrap }) =>
          stageImagesIntoStudioAfterBootstrap({
            ...payload,
            mockupModel: toPhoneModel(payload.mockupModel),
          }),
        )
        .then(() => {
          onNavigate(buildLocalizedPath(route.locale, 'studio'))
        })
        .catch((err) => {
          console.error('[Moklu] Studio handoff failed:', err)
        })
    },
    [onNavigate, route.locale, telemetryTool],
  )

  return (
    <div
      data-testid="tool-landing-page"
      data-theme={resolvedTheme}
      className={`min-h-[100dvh] flex flex-col bg-surface transition-colors ${
        isDark ? 'text-zinc-100' : 'text-zinc-950'
      }`}
    >
      <SiteHeader
        route={route}
        theme={resolvedTheme}
        onNavigate={onNavigate}
        onToggleTheme={toggleTheme}
        onOpenProModal={handleOpenProModal}
        isPro={isPro}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {route.isFallback ? (
          <NotFoundContent
            route={route}
            theme={resolvedTheme}
            onNavigate={onNavigate}
          />
        ) : route.isInfoPage ? (
          <InfoPageContent
            route={route}
            theme={resolvedTheme}
            onNavigate={onNavigate}
          />
        ) : route.isToolsDirectory ? (
          <>
            <ToolsDirectoryContent
              route={route}
              theme={resolvedTheme}
              onNavigate={onNavigate}
            />
            <SeoLandingSections
              route={route}
              theme={resolvedTheme}
              onNavigate={onNavigate}
              onOpenProModal={handleOpenProModal}
              isPro={isPro}
            />
          </>
        ) : route.extendedToolId ? (
          <>
            {/* Compact Above-the-Fold Hero + Dedicated Extended Tool Shell */}
            <section className="mx-auto max-w-7xl px-3 pt-4 pb-8 sm:px-6 sm:pt-5 lg:px-8">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl space-y-1">
                  <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-accent-text">
                    {copy.badge}
                  </span>
                  <h1
                    className={`text-2xl font-bold tracking-tight sm:text-3xl ${
                      isDark ? 'text-zinc-50' : 'text-zinc-950'
                    }`}
                  >
                    {copy.h1}
                  </h1>
                  <p className="text-sm leading-relaxed text-muted sm:text-base">
                    {copy.subtitle}
                  </p>
                </div>
              </div>

              <ExtendedToolShell
                key={route.slug}
                toolId={route.extendedToolId}
                locale={route.locale}
                theme={resolvedTheme}
                onNavigate={onNavigate}
                onOpenInStudio={handleOpenInStudio}
              />
            </section>

            <SeoLandingSections
              route={route}
              theme={resolvedTheme}
              onNavigate={onNavigate}
              onOpenProModal={handleOpenProModal}
              isPro={isPro}
            />
          </>
        ) : (
          <>
            {/* Compact Above-the-Fold Hero + Instant 8-Tool Workspace */}
            <section className="mx-auto max-w-7xl px-3 pt-4 pb-8 sm:px-6 sm:pt-5 lg:px-8">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl space-y-1">
                  <span
                    className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-accent-text"
                  >
                    {copy.badge}
                  </span>
                  <h1
                    className={`text-2xl font-bold tracking-tight sm:text-3xl ${
                      isDark ? 'text-zinc-50' : 'text-zinc-950'
                    }`}
                  >
                    {copy.h1}
                  </h1>
                  <p className="text-sm leading-relaxed text-muted sm:text-base">
                    {copy.subtitle}
                  </p>
                </div>
              </div>

              <QuickWorkspace
                key={route.slug}
                preset={route.preset}
                locale={route.locale}
                theme={resolvedTheme}
                engines={engines}
                onOpenInStudio={handleOpenInStudio}
                onOpenProModal={handleOpenProModal}
              />

              {hubQuickLinks.length > 0 && (
                <nav
                  aria-label={ui.quickLinksLabel}
                  data-testid="hub-quick-links"
                  className="mt-4 flex items-center gap-2 overflow-x-auto pb-1"
                >
                  <span className="shrink-0 text-xs font-medium text-muted">
                    {ui.quickLinksLabel}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {hubQuickLinks.map((target) => {
                      const targetCopy = getRouteCopy(target.locale, target.slug)
                      const isCurrent = target.slug === route.slug
                      return (
                        <a
                          key={target.slug}
                          href={target.path}
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={(event) => handleSpaLinkClick(event, target.path, onNavigate)}
                          className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            isCurrent
                              ? 'border-accent/50 bg-accent-soft text-accent-text'
                              : isDark
                                ? 'border-border bg-panel text-zinc-200 hover:border-accent/50 hover:bg-zinc-900 hover:text-white'
                                : 'border-border bg-panel text-zinc-700 hover:border-accent/50 hover:bg-accent-soft/40 hover:text-zinc-950'
                          }`}
                        >
                          {targetCopy.navLabel}
                        </a>
                      )
                    })}
                  </div>
                </nav>
              )}
            </section>

            <SeoLandingSections
              route={route}
              theme={resolvedTheme}
              onNavigate={onNavigate}
              onOpenProModal={handleOpenProModal}
              isPro={isPro}
            />
          </>
        )}
      </main>

      <SiteFooter
        route={route}
        theme={resolvedTheme}
        onNavigate={onNavigate}
      />

      {pricingOpen && (
        <Suspense fallback={null}>
          <PricingModal
            open={pricingOpen}
            onClose={() => setPricingOpen(false)}
            locale={route.locale}
            theme={resolvedTheme}
          />
        </Suspense>
      )}
    </div>
  )
}
