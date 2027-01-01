/**
 * [INPUT]: depends on react (Suspense, createElement, lazy, type ComponentType), ChunkErrorBoundary from @/components/common/ChunkErrorBoundary, buildLocalizedPath/getUiLabels/handleSpaLinkClick and ExtendedToolId/LocaleCode from @/seo, hasWorkspaceLocale/preloadWorkspaceLocale from @/workspace/i18n, StudioHandoffPayload from @/workspace/types, and lazy dynamic imports of ./BeadPatternTool, ./MagicEraserTool, ./FilmDarkroomTool, and ./locales/{beadPattern,magicEraser,filmDarkroom}
 * [OUTPUT]: exports ExtendedToolShell component, ExtendedToolShellProps type, hasExtendedTool(toolId, locale?), and preloadExtendedTool for isolated lazy loading of extended browser apps (and their shared workspace locale when needed) outside QuickWorkspace's 8-tab bar
 * [POS]: dedicated workspace shell inside src/workspace/extended; mounted by ToolLandingPage on extended tool routes and preloaded on boot/navigation by src/main.tsx and src/App.tsx with SSR-safe skeleton rendering
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { Suspense, createElement, lazy, type ComponentType } from 'react'
import { ChunkErrorBoundary } from '@/components/common/ChunkErrorBoundary'
import {
  buildLocalizedPath,
  getUiLabels,
  handleSpaLinkClick,
  type ExtendedToolId,
  type LocaleCode,
} from '@/seo'
import { hasWorkspaceLocale, preloadWorkspaceLocale } from '@/workspace/i18n'
import type { StudioHandoffPayload } from '@/workspace/types'

export interface ExtendedToolComponentProps {
  locale: LocaleCode
  theme: 'light' | 'dark'
  onOpenInStudio?: (payload: StudioHandoffPayload) => void
}

export interface ExtendedToolShellProps {
  toolId: ExtendedToolId
  locale: LocaleCode
  theme: 'light' | 'dark'
  onNavigate: (path: string) => void
  onOpenInStudio?: (payload: StudioHandoffPayload) => void
}

type ExtendedToolComponent = ComponentType<ExtendedToolComponentProps>

const extendedToolRegistry = new Map<ExtendedToolId, ExtendedToolComponent>()
const pendingExtendedToolLoads = new Map<ExtendedToolId, Promise<ExtendedToolComponent>>()
const loadedExtendedLocales = new Set<string>()

function extendedLocaleKey(toolId: ExtendedToolId, locale: LocaleCode): string {
  return `${toolId}:${locale}`
}

function requiresWorkspaceLocale(toolId: ExtendedToolId): boolean {
  return toolId === 'magic-eraser' || toolId === 'film-darkroom'
}

function preloadExtendedToolLocale(toolId: ExtendedToolId, locale: LocaleCode): Promise<unknown> {
  const key = extendedLocaleKey(toolId, locale)
  const toolLocalePromise = (() => {
    switch (toolId) {
      case 'bead-pattern':
        return import('./locales/beadPattern').then((m) => m.preloadBeadPatternLocale(locale))
      case 'magic-eraser':
        return import('./locales/magicEraser').then((m) => m.preloadMagicEraserLocale(locale))
      case 'film-darkroom':
        return import('./locales/filmDarkroom').then((m) => m.preloadFilmDarkroomLocale(locale))
    }
  })()

  const tasks: Promise<unknown>[] = [toolLocalePromise]
  if (requiresWorkspaceLocale(toolId)) {
    tasks.push(preloadWorkspaceLocale(locale))
  }

  return Promise.all(tasks).then((res) => {
    loadedExtendedLocales.add(key)
    return res
  })
}

function importExtendedTool(
  toolId: ExtendedToolId,
  locale?: LocaleCode,
): Promise<ExtendedToolComponent> {
  switch (toolId) {
    case 'bead-pattern': {
      const modulePromise = import('./BeadPatternTool').then((m) => m.BeadPatternTool)
      if (!locale) return modulePromise
      return Promise.all([modulePromise, preloadExtendedToolLocale(toolId, locale)]).then(
        ([Component]) => Component,
      )
    }
    case 'magic-eraser': {
      const modulePromise = import('./MagicEraserTool').then((m) => m.MagicEraserTool)
      if (!locale) return modulePromise
      return Promise.all([modulePromise, preloadExtendedToolLocale(toolId, locale)]).then(
        ([Component]) => Component,
      )
    }
    case 'film-darkroom': {
      const modulePromise = import('./FilmDarkroomTool').then((m) => m.FilmDarkroomTool)
      if (!locale) return modulePromise
      return Promise.all([modulePromise, preloadExtendedToolLocale(toolId, locale)]).then(
        ([Component]) => Component,
      )
    }
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function hasExtendedTool(toolId: ExtendedToolId, locale?: LocaleCode): boolean {
  if (!extendedToolRegistry.has(toolId)) return false
  if (!locale) return true
  if (requiresWorkspaceLocale(toolId) && !hasWorkspaceLocale(locale)) return false
  return loadedExtendedLocales.has(extendedLocaleKey(toolId, locale))
}

// eslint-disable-next-line react-refresh/only-export-components
export function preloadExtendedTool(
  toolId: ExtendedToolId,
  locale?: LocaleCode,
): Promise<ExtendedToolComponent> {
  const cached = extendedToolRegistry.get(toolId)
  if (cached) {
    if (locale) {
      return preloadExtendedToolLocale(toolId, locale).then(() => cached)
    }
    return Promise.resolve(cached)
  }

  const pending = pendingExtendedToolLoads.get(toolId)
  if (pending) {
    if (locale) {
      return Promise.all([pending, preloadExtendedToolLocale(toolId, locale)]).then(
        ([Component]) => Component,
      )
    }
    return pending
  }

  const promise = importExtendedTool(toolId, locale)
    .then((Component) => {
      extendedToolRegistry.set(toolId, Component)
      return Component
    })
    .finally(() => {
      pendingExtendedToolLoads.delete(toolId)
    })

  pendingExtendedToolLoads.set(toolId, promise)
  return promise
}

const LazyBeadPatternTool = lazy(() =>
  preloadExtendedTool('bead-pattern').then((Component) => ({ default: Component })),
)

const LazyMagicEraserTool = lazy(() =>
  preloadExtendedTool('magic-eraser').then((Component) => ({ default: Component })),
)

const LazyFilmDarkroomTool = lazy(() =>
  preloadExtendedTool('film-darkroom').then((Component) => ({ default: Component })),
)

function ExtendedToolSkeleton({ isDark }: { isDark: boolean }) {
  const blockCls = isDark ? 'bg-white/[0.05]' : 'bg-zinc-200/70'
  return (
    <div
      data-testid="extended-tool-skeleton"
      aria-busy="true"
      className="grid min-h-[540px] grid-cols-1 gap-4 rounded-2xl border border-border bg-panel p-4 lg:grid-cols-12"
    >
      <div className="space-y-3 lg:col-span-3">
        <div className={`h-10 rounded-xl ${blockCls}`} />
        <div className={`h-24 rounded-xl ${blockCls}`} />
        <div className={`h-32 rounded-xl ${blockCls}`} />
      </div>
      <div className="flex flex-col gap-3 lg:col-span-6">
        <div className={`h-10 rounded-xl ${blockCls}`} />
        <div className={`min-h-[380px] flex-1 rounded-xl ${blockCls}`} />
      </div>
      <div className="space-y-3 lg:col-span-3">
        <div className={`h-16 rounded-xl ${blockCls}`} />
        <div className={`h-64 rounded-xl ${blockCls}`} />
      </div>
    </div>
  )
}

export function ExtendedToolShell({
  toolId,
  locale,
  theme,
  onNavigate,
  onOpenInStudio,
}: ExtendedToolShellProps) {
  const isDark = theme === 'dark'
  const ui = getUiLabels(locale)
  const allToolsHref = buildLocalizedPath(locale, 'tools')
  const isServer = typeof window === 'undefined'
  const preloadedComponent = !isServer ? extendedToolRegistry.get(toolId) : undefined

  return (
    <div
      data-testid="extended-tool-shell"
      data-extended-tool={toolId}
      className="space-y-3"
    >
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-panel px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={allToolsHref}
            data-testid="extended-back-to-tools"
            onClick={(event) => handleSpaLinkClick(event, allToolsHref, onNavigate)}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isDark
                ? 'text-zinc-200 hover:border-accent/40 hover:text-white'
                : 'text-zinc-800 hover:border-accent/40 hover:text-zinc-950'
            }`}
          >
            <span aria-hidden="true">←</span>
            <span>{ui.backToAllTools}</span>
          </a>
          <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">
            {ui.extendedToolBadge}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-3.5 w-3.5 shrink-0 text-success"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 2 13 4v4c0 3.1-2.1 5.3-5 6-2.9-.7-5-2.9-5-6V4l5-2Z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.75 8.25 7.25 9.75 10.5 6.5" />
          </svg>
          <span>{ui.privacyBadge}</span>
        </div>
      </div>

      {/* Isolated Lazy Workspace */}
      <ChunkErrorBoundary
        locale={locale}
        surface="workspace"
        homeHref={allToolsHref}
        onNavigateHome={() => onNavigate(allToolsHref)}
      >
        {isServer ? (
          <ExtendedToolSkeleton isDark={isDark} />
        ) : preloadedComponent ? (
          createElement(preloadedComponent, {
            locale,
            theme,
            onOpenInStudio,
          })
        ) : (
          <Suspense fallback={<ExtendedToolSkeleton isDark={isDark} />}>
            {toolId === 'bead-pattern' && (
              <LazyBeadPatternTool
                locale={locale}
                theme={theme}
                onOpenInStudio={onOpenInStudio}
              />
            )}
            {toolId === 'magic-eraser' && (
              <LazyMagicEraserTool
                locale={locale}
                theme={theme}
                onOpenInStudio={onOpenInStudio}
              />
            )}
            {toolId === 'film-darkroom' && (
              <LazyFilmDarkroomTool
                locale={locale}
                theme={theme}
                onOpenInStudio={onOpenInStudio}
              />
            )}
          </Suspense>
        )}
      </ChunkErrorBoundary>
    </div>
  )
}
