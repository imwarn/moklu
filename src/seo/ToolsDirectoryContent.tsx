/**
 * [INPUT]: depends on useId, useMemo, useRef, useState, and type KeyboardEvent from react; depends on ResolvedRoute and ToolId from ./types.ts; depends on EXTENDED_TOOLS from ./extendedTools.ts; depends on PRIMARY_TOOL_SLUGS, TOOL_ROUTE_DEFINITIONS, and buildLocalizedPath from ./routes.ts; depends on getRouteCopy, getToolsDirectoryUi, and getUiLabels from ./i18n.ts; depends on NAV_TOOL_ORDER and handleSpaLinkClick from ./navHelpers.ts
 * [OUTPUT]: exports ToolsDirectoryContent component and ToolsDirectoryContentProps type
 * [POS]: dedicated full-site /tools/ directory catalog view within src/seo, rendering an IME-safe real-time search bar, 6 accessible category filter chips, Extended & Creative Tools spotlight section, categorized 8-core-tool cards with popular preset pills, Studio banner CTA, and accessible empty-search recovery
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { ResolvedRoute, ToolId } from './types.ts'
import { EXTENDED_TOOLS } from './extendedTools.ts'
import { PRIMARY_TOOL_SLUGS, TOOL_ROUTE_DEFINITIONS, buildLocalizedPath } from './routes.ts'
import { getRouteCopy, getToolsDirectoryUi, getUiLabels } from './i18n.ts'
import { NAV_TOOL_ORDER, handleSpaLinkClick } from './navHelpers.ts'

export interface ToolsDirectoryContentProps {
  route: ResolvedRoute
  theme: 'light' | 'dark'
  onNavigate: (path: string) => void
}

type DirectoryCategoryId =
  | 'all'
  | 'extended'
  | 'mockups'
  | 'merge-split'
  | 'optimize-resize'
  | 'annotate-id'

const TOOL_TO_CATEGORY: Readonly<Record<ToolId, Exclude<DirectoryCategoryId, 'all' | 'extended'>>> = {
  mockup: 'mockups',
  merge: 'merge-split',
  split: 'merge-split',
  compress: 'optimize-resize',
  resize: 'optimize-resize',
  annotate: 'annotate-id',
  'id-photo': 'annotate-id',
  'id-card': 'annotate-id',
}

function normalizeQuery(value: string): string {
  return value.trim().toLowerCase()
}

export function ToolsDirectoryContent({
  route,
  theme,
  onNavigate,
}: ToolsDirectoryContentProps) {
  const isDark = theme === 'dark'
  const copy = getRouteCopy(route.locale, 'tools')
  const ui = getUiLabels(route.locale)
  const dirUi = getToolsDirectoryUi(route.locale)
  const studioHref = buildLocalizedPath(route.locale, 'studio')

  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<DirectoryCategoryId>('all')
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const searchId = useId()

  const normalizedQuery = normalizeQuery(query)

  const categories = useMemo(
    () =>
      [
        { id: 'all', label: dirUi.categoryAll },
        { id: 'extended', label: dirUi.categoryExtended },
        { id: 'mockups', label: dirUi.categoryMockups },
        { id: 'merge-split', label: dirUi.categoryMergeSplit },
        { id: 'optimize-resize', label: dirUi.categoryOptimizeResize },
        { id: 'annotate-id', label: dirUi.categoryAnnotateId },
      ] as const,
    [dirUi],
  )

  const extendedCards = useMemo(() => {
    return EXTENDED_TOOLS.map((tool) => {
      const toolCopy = getRouteCopy(route.locale, tool.slug)
      const href = buildLocalizedPath(route.locale, tool.slug)
      const searchText = [
        tool.id,
        tool.slug,
        tool.category,
        ...tool.tags,
        toolCopy.navLabel,
        toolCopy.h1,
        toolCopy.subtitle,
        toolCopy.metaDescription,
        toolCopy.badge,
      ]
        .join(' ')
        .toLowerCase()
      return { tool, toolCopy, href, searchText }
    })
  }, [route.locale])

  const coreCards = useMemo(() => {
    return NAV_TOOL_ORDER.map((toolId) => {
      const primarySlug = PRIMARY_TOOL_SLUGS[toolId]
      const primaryCopy = getRouteCopy(route.locale, primarySlug)
      const primaryHref = buildLocalizedPath(route.locale, primarySlug)
      const category = TOOL_TO_CATEGORY[toolId]
      const presets = TOOL_ROUTE_DEFINITIONS.filter((def) => def.preset.tool === toolId).map(
        (def) => {
          const presetCopy = getRouteCopy(route.locale, def.slug)
          return {
            slug: def.slug,
            href: buildLocalizedPath(route.locale, def.slug),
            navLabel: presetCopy.navLabel,
            searchText: [
              def.slug,
              presetCopy.navLabel,
              presetCopy.h1,
              presetCopy.metaDescription,
              presetCopy.badge,
            ]
              .join(' ')
              .toLowerCase(),
          }
        },
      )
      const searchText = [
        toolId,
        ui.navCategories[toolId],
        primaryCopy.navLabel,
        primaryCopy.h1,
        primaryCopy.subtitle,
        primaryCopy.metaDescription,
        primaryCopy.badge,
        ...presets.map((p) => p.searchText),
      ]
        .join(' ')
        .toLowerCase()

      return {
        toolId,
        category,
        categoryLabel: ui.navCategories[toolId],
        primarySlug,
        primaryCopy,
        primaryHref,
        presets,
        searchText,
      }
    })
  }, [route.locale, ui.navCategories])

  const visibleExtendedCards = useMemo(() => {
    if (activeCategory !== 'all' && activeCategory !== 'extended') return []
    if (!normalizedQuery) return extendedCards
    return extendedCards.filter((item) => item.searchText.includes(normalizedQuery))
  }, [activeCategory, extendedCards, normalizedQuery])

  const visibleCoreCards = useMemo(() => {
    if (activeCategory === 'extended') return []
    return coreCards.filter((card) => {
      if (activeCategory !== 'all' && card.category !== activeCategory) return false
      if (!normalizedQuery) return true
      return card.searchText.includes(normalizedQuery)
    })
  }, [activeCategory, coreCards, normalizedQuery])

  const showStudioCard = useMemo(() => {
    if (activeCategory !== 'all') return false
    if (!normalizedQuery) return true
    const studioText = [
      'studio',
      'konva',
      'canvas',
      'multi-layer',
      dirUi.studioCardTitle,
      dirUi.studioCardDescription,
    ]
      .join(' ')
      .toLowerCase()
    return studioText.includes(normalizedQuery)
  }, [activeCategory, dirUi.studioCardDescription, dirUi.studioCardTitle, normalizedQuery])

  const totalVisibleCount = visibleExtendedCards.length + visibleCoreCards.length
  const isFiltered = activeCategory !== 'all' || normalizedQuery.length > 0

  const handleClearFilters = () => {
    setQuery('')
    setActiveCategory('all')
    searchInputRef.current?.focus()
  }

  const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      // IME-safe: never disrupt CJK composition confirmation
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return
      }
      event.preventDefault()
      return
    }
    if (event.key === 'Escape' && query.length > 0) {
      event.preventDefault()
      setQuery('')
    }
  }

  const headingCls = isDark ? 'text-zinc-50' : 'text-zinc-950'
  const mutedCls = 'text-muted'
  const cardCls = isDark
    ? 'border-border bg-panel text-zinc-100'
    : 'border-border bg-panel text-zinc-900 shadow-[0_1px_2px_rgba(24,24,27,0.04)]'
  const spotlightCardCls = isDark
    ? 'border-accent/35 bg-gradient-to-br from-accent/15 via-panel to-panel text-zinc-100'
    : 'border-accent/30 bg-gradient-to-br from-accent-soft/90 via-panel to-panel text-zinc-900 shadow-[0_2px_10px_-4px_rgba(24,24,27,0.08)]'
  const chipInactiveCls = isDark
    ? 'border-border bg-panel text-zinc-300 hover:border-accent/40 hover:bg-white/[0.04] hover:text-white'
    : 'border-border bg-panel text-zinc-700 hover:border-accent/40 hover:bg-zinc-100 hover:text-zinc-950'
  const presetPillCls = isDark
    ? 'border-border bg-surface text-zinc-300 hover:border-accent/50 hover:text-white'
    : 'border-border bg-surface text-zinc-700 hover:border-accent/50 hover:bg-accent-soft/40 hover:text-zinc-950'

  return (
    <section
      data-testid="tools-directory-page"
      className="mx-auto max-w-7xl px-3 pt-5 pb-8 sm:px-6 sm:pt-7 lg:px-8"
    >
      {/* Compact Hero + Search & Category Filter Bar */}
      <div className="space-y-5">
        <div className="max-w-3xl space-y-2">
          <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-accent-text">
            {copy.badge}
          </span>
          <h1 className={`text-2xl font-bold tracking-tight sm:text-4xl ${headingCls}`}>
            {copy.h1}
          </h1>
          <p className={`text-sm leading-relaxed sm:text-base ${mutedCls}`}>
            {copy.subtitle}
          </p>
        </div>

        {/* Search + Filter Controls */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor={searchId} className="sr-only">
                {dirUi.searchAriaLabel}
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
              >
                <circle cx="9" cy="9" r="5.75" />
                <path strokeLinecap="round" d="m13.5 13.5 3.5 3.5" />
              </svg>
              <input
                ref={searchInputRef}
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={dirUi.searchPlaceholder}
                autoComplete="off"
                data-testid="tools-directory-search"
                className={`h-11 w-full rounded-lg border border-border bg-surface pr-10 pl-10 text-sm transition-colors placeholder:text-muted/80 focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isDark ? 'text-zinc-100' : 'text-zinc-950'
                }`}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    searchInputRef.current?.focus()
                  }}
                  aria-label={dirUi.clearSearch}
                  className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-hover hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
              <span
                aria-live="polite"
                data-testid="tools-directory-count"
                className="text-xs font-medium text-muted tabular-nums"
              >
                {totalVisibleCount} {dirUi.resultsCountLabel}
              </span>
              {isFiltered && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-accent-text transition-colors hover:border-accent/40 hover:bg-accent-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {dirUi.clearFilters}
                </button>
              )}
            </div>
          </div>

          {/* Category filter chips */}
          <div
            role="group"
            aria-label={dirUi.searchAriaLabel}
            className="mt-3.5 flex flex-wrap items-center gap-1.5"
          >
            {categories.map((cat) => {
              const pressed = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={pressed}
                  data-testid={`tools-filter-${cat.id}`}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    pressed
                      ? 'border-accent/50 bg-accent-soft text-accent-text'
                      : chipInactiveCls
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Directory Content or Empty State */}
      {totalVisibleCount === 0 ? (
        <div
          role="status"
          data-testid="tools-directory-empty"
          className={`mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border p-10 text-center ${cardCls}`}
        >
          <h2 className={`text-lg font-semibold ${headingCls}`}>{dirUi.emptyTitle}</h2>
          <p className={`max-w-md text-sm leading-relaxed ${mutedCls}`}>
            {dirUi.emptyDescription}
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            data-testid="tools-directory-clear-filters"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-accent-strong px-4 py-2 text-xs font-semibold text-accent-fg transition-[filter,transform] hover:brightness-95 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {dirUi.clearFilters}
          </button>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {/* Spotlight: Extended & Creative Tools */}
          {visibleExtendedCards.length > 0 && (
            <div data-testid="tools-directory-extended" className="space-y-4">
              <div className="max-w-3xl space-y-1">
                <h2 className={`text-xl font-bold tracking-tight sm:text-2xl ${headingCls}`}>
                  {dirUi.extendedSectionHeading}
                </h2>
                <p className={`text-sm leading-relaxed ${mutedCls}`}>
                  {dirUi.extendedSectionSubheading}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {visibleExtendedCards.map(({ tool, toolCopy, href }) => (
                  <article
                    key={tool.id}
                    data-testid={`tools-card-extended-${tool.id}`}
                    className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${spotlightCardCls}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`moklu-dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black_0%,transparent_72%)] ${
                        isDark ? 'text-zinc-500/20' : 'text-zinc-400/35'
                      }`}
                    />
                    <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                      <div className="max-w-2xl space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-accent/35 bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">
                            {dirUi.extendedBadge}
                          </span>
                          <span className="inline-flex items-center rounded-full border border-success/30 bg-success/[0.08] px-2.5 py-0.5 text-[11px] font-semibold text-success">
                            {dirUi.localBadge}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className={`text-xl font-bold tracking-tight sm:text-2xl ${headingCls}`}>
                            {toolCopy.h1}
                          </h3>
                          <p className={`text-sm leading-relaxed sm:text-base ${mutedCls}`}>
                            {toolCopy.metaDescription}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {tool.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                                isDark
                                  ? 'border-border bg-surface/80 text-zinc-200'
                                  : 'border-border bg-panel/90 text-zinc-700'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center">
                        <a
                          href={href}
                          onClick={(event) => handleSpaLinkClick(event, href, onNavigate)}
                          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-accent-strong px-5 py-2.5 text-sm font-semibold text-accent-fg shadow-[0_1px_2px_rgba(24,24,27,0.12)] transition-[filter,transform] hover:brightness-95 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <span>{dirUi.openToolCta}</span>
                          <span aria-hidden="true">→</span>
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Core Tier-1 Image & Mockup Tools */}
          {visibleCoreCards.length > 0 && (
            <div data-testid="tools-directory-core" className="space-y-4">
              <div className="max-w-3xl space-y-1">
                <h2 className={`text-xl font-bold tracking-tight sm:text-2xl ${headingCls}`}>
                  {dirUi.coreSectionHeading}
                </h2>
                <p className={`text-sm leading-relaxed ${mutedCls}`}>
                  {dirUi.coreSectionSubheading}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {visibleCoreCards.map((card) => (
                  <article
                    key={card.toolId}
                    data-testid={`tools-card-core-${card.toolId}`}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:p-6 ${cardCls}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <a
                          href={card.primaryHref}
                          onClick={(event) => handleSpaLinkClick(event, card.primaryHref, onNavigate)}
                          className={`group inline-flex items-center gap-1.5 text-base font-bold tracking-tight transition-colors hover:text-accent-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-lg ${headingCls}`}
                        >
                          <span>{card.categoryLabel}</span>
                          <span
                            aria-hidden="true"
                            className="text-sm text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text"
                          >
                            →
                          </span>
                        </a>
                        <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
                          {dirUi.localBadge}
                        </span>
                      </div>

                      <p className={`text-xs leading-relaxed sm:text-sm ${mutedCls}`}>
                        {card.primaryCopy.metaDescription}
                      </p>
                    </div>

                    {card.presets.length > 0 && (
                      <div className="border-t border-border pt-3">
                        <div className="mb-2 text-[11px] font-semibold text-muted">
                          {dirUi.popularPresetsHeading}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {card.presets.map((preset) => {
                            const matchesQuery =
                              normalizedQuery.length > 0 &&
                              preset.searchText.includes(normalizedQuery)
                            return (
                              <a
                                key={preset.slug}
                                href={preset.href}
                                onClick={(event) =>
                                  handleSpaLinkClick(event, preset.href, onNavigate)
                                }
                                className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                                  matchesQuery
                                    ? 'border-accent/50 bg-accent-soft text-accent-text'
                                    : presetPillCls
                                }`}
                              >
                                {preset.navLabel}
                              </a>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Studio Multi-Layer Canvas CTA */}
          {showStudioCard && (
            <div
              className={`flex flex-col items-start justify-between gap-4 rounded-2xl border p-6 md:flex-row md:items-center ${cardCls}`}
            >
              <div className="max-w-2xl space-y-1">
                <h2 className={`text-lg font-bold tracking-tight ${headingCls}`}>
                  {dirUi.studioCardTitle}
                </h2>
                <p className={`text-sm leading-relaxed ${mutedCls}`}>
                  {dirUi.studioCardDescription}
                </p>
              </div>
              <a
                href={studioHref}
                onClick={(event) => handleSpaLinkClick(event, studioHref, onNavigate)}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-accent-strong px-5 py-2.5 text-sm font-semibold text-accent-fg shadow-[0_1px_2px_rgba(24,24,27,0.1)] transition-[filter,transform] hover:brightness-95 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>{ui.openStudio}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
