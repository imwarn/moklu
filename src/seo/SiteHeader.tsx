/**
 * [INPUT]: depends on useEffect, useId, useRef, useState, and type KeyboardEvent from react; depends on ResolvedRoute from ./types.ts; depends on EXTENDED_TOOLS from ./extendedTools.ts; depends on PRIMARY_TOOL_SLUGS, buildLocalizedPath, and getHreflangCode from ./routes.ts; depends on SUPPORTED_LOCALES and getUiLabels from ./i18n.ts; depends on DESKTOP_LG_INLINE_NAV_COUNT, DESKTOP_LG_OVERFLOW_TOOLS, NAV_TOOL_ORDER, handleSpaLinkClick, isLgOverflowNavActive, isMoreNavActive, and isToolNavActive from ./navHelpers.ts
 * [OUTPUT]: exports SiteHeader component and SiteHeaderProps type
 * [POS]: top-level semantic site navigation bar within src/seo, rendering skip-to-content link, responsive zero-overflow desktop nav (6 inline + More at lg 1024px, 8 inline + More at xl 1280px) with accessible More popover menu for folded/extended/all tools, mobile drawer with extended tools section, 4-locale switcher, theme toggle, Pro CTA, and Studio link
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { ResolvedRoute } from './types.ts'
import { EXTENDED_TOOLS } from './extendedTools.ts'
import { PRIMARY_TOOL_SLUGS, buildLocalizedPath, getHreflangCode } from './routes.ts'
import { SUPPORTED_LOCALES, getUiLabels } from './i18n.ts'
import {
  DESKTOP_LG_INLINE_NAV_COUNT,
  DESKTOP_LG_OVERFLOW_TOOLS,
  NAV_TOOL_ORDER,
  handleSpaLinkClick,
  isLgOverflowNavActive,
  isMoreNavActive,
  isToolNavActive,
} from './navHelpers.ts'

export interface SiteHeaderProps {
  route: ResolvedRoute
  theme: 'light' | 'dark'
  onNavigate: (path: string) => void
  onToggleTheme: () => void
  onOpenProModal?: () => void
  isPro?: boolean
}

function getVisibleMenuItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) return []
  return Array.from(container.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(
    (el) => el.offsetParent !== null,
  )
}

export function SiteHeader({
  route,
  theme,
  onNavigate,
  onToggleTheme,
  onOpenProModal,
  isPro = false,
}: SiteHeaderProps) {
  const ui = getUiLabels(route.locale)
  const isDark = theme === 'dark'
  const [langOpen, setLangOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const langRef = useRef<HTMLDivElement | null>(null)
  const moreRef = useRef<HTMLDivElement | null>(null)
  const moreBtnRef = useRef<HTMLButtonElement | null>(null)
  const moreMenuRef = useRef<HTMLDivElement | null>(null)
  const morePendingFocusRef = useRef<'first' | 'last' | null>(null)
  const menuBtnRef = useRef<HTMLButtonElement | null>(null)
  const moreBtnId = useId()
  const moreMenuId = useId()

  const homeHref = buildLocalizedPath(route.locale, '')
  const toolsHref = buildLocalizedPath(route.locale, 'tools')
  const studioHref = buildLocalizedPath(route.locale, 'studio')
  const activeLocaleMeta =
    SUPPORTED_LOCALES.find((item) => item.code === route.locale) ?? SUPPORTED_LOCALES[0]
  const moreActive = isMoreNavActive(route)
  const lgOverflowActive = isLgOverflowNavActive(route)

  useEffect(() => {
    if (!langOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLangOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [langOpen])

  useEffect(() => {
    if (!moreOpen) return
    if (morePendingFocusRef.current) {
      const targetEdge = morePendingFocusRef.current
      morePendingFocusRef.current = null
      const items = getVisibleMenuItems(moreMenuRef.current)
      if (items.length > 0) {
        ;(targetEdge === 'last' ? items[items.length - 1] : items[0]).focus({
          preventScroll: true,
        })
      }
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMoreOpen(false)
        moreBtnRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen])

  const handleMoreTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setLangOpen(false)
      if (moreOpen) {
        const items = getVisibleMenuItems(moreMenuRef.current)
        if (items.length > 0) {
          ;(event.key === 'ArrowUp' ? items[items.length - 1] : items[0]).focus({
            preventScroll: true,
          })
        }
      } else {
        morePendingFocusRef.current = event.key === 'ArrowUp' ? 'last' : 'first'
        setMoreOpen(true)
      }
    }
  }

  const handleMoreMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      setMoreOpen(false)
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = getVisibleMenuItems(moreMenuRef.current)
    if (items.length === 0) return
    event.preventDefault()
    const currentIndex = items.indexOf(document.activeElement as HTMLElement)
    let nextIndex = 0
    if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = items.length - 1
    } else if (event.key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length
    } else if (event.key === 'ArrowUp') {
      nextIndex = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length
    }
    items[nextIndex]?.focus({ preventScroll: true })
  }

  const surfaceCls = isDark
    ? 'bg-surface/85 border-border text-zinc-100'
    : 'bg-panel/85 border-border text-zinc-900'

  const subtleBtnCls = isDark
    ? 'border-border bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09] hover:text-white'
    : 'border-border bg-surface text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'

  const proBtnToneCls = isPro
    ? isDark
      ? 'border-success/40 bg-success/12 text-success'
      : 'border-success/35 bg-panel text-success'
    : isDark
      ? 'border-border bg-white/[0.04] text-zinc-200 hover:border-accent/40 hover:text-white'
      : 'border-border bg-panel text-zinc-800 hover:border-accent/40 hover:text-zinc-950'

  const popoverPanelCls = isDark
    ? 'text-zinc-100 shadow-[0_18px_40px_-16px_rgba(9,9,11,0.85)]'
    : 'text-zinc-900 shadow-[0_18px_40px_-16px_rgba(24,24,27,0.16)]'

  const navInactiveCls = isDark
    ? 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
    : 'text-muted hover:bg-zinc-100 hover:text-zinc-950'

  const moreBtnToneCls = moreActive
    ? 'bg-accent-soft text-accent-text'
    : lgOverflowActive
      ? isDark
        ? 'bg-accent-soft text-accent-text xl:bg-transparent xl:text-zinc-300 xl:hover:bg-white/[0.06] xl:hover:text-white'
        : 'bg-accent-soft text-accent-text xl:bg-transparent xl:text-muted xl:hover:bg-zinc-100 xl:hover:text-zinc-950'
      : moreOpen
        ? isDark
          ? 'bg-white/[0.08] text-white'
          : 'bg-zinc-100 text-zinc-950'
        : navInactiveCls

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${surfaceCls}`}
    >
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-accent ${
          isDark ? 'focus:text-zinc-50' : 'focus:text-zinc-950'
        }`}
      >
        {ui.skipToContent}
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:gap-2 lg:px-4 xl:gap-3 xl:px-8">
        {/* Brand + Primary desktop nav */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4 lg:gap-2.5 xl:gap-5">
          <a
            href={homeHref}
            aria-label={ui.brandName}
            onClick={(event) => {
              setMobileOpen(false)
              setMoreOpen(false)
              handleSpaLinkClick(event, homeHref, onNavigate)
            }}
            className="group flex shrink-0 items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-2.5"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              fill="none"
              className="h-8 w-8 shrink-0"
            >
              <path
                fill="currentColor"
                d="M6 8a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4v-4h-4v4H6V12h4V8H6Z"
              />
              <rect fill="var(--color-accent)" x="12" y="2" width="18" height="18" rx="4" />
              <rect fill="var(--color-accent-fg)" x="18" y="6" width="6" height="2" rx="1" />
            </svg>
            <span className="hidden text-lg font-bold tracking-tight min-[350px]:inline">
              {ui.brandName}
            </span>
          </a>

          {/* Primary desktop tool navigation (6 inline + More at lg; 8 inline + More at xl) */}
          <nav
            aria-label={ui.primaryNavAria}
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {NAV_TOOL_ORDER.map((toolId, index) => {
              const targetSlug = PRIMARY_TOOL_SLUGS[toolId]
              const href = buildLocalizedPath(route.locale, targetSlug)
              const isActive = isToolNavActive(route, toolId)
              const responsiveVisCls =
                index >= DESKTOP_LG_INLINE_NAV_COUNT ? 'hidden xl:inline-flex' : 'inline-flex'

              return (
                <a
                  key={toolId}
                  href={href}
                  aria-current={route.slug === targetSlug ? 'page' : undefined}
                  onClick={(event) => {
                    setMoreOpen(false)
                    handleSpaLinkClick(event, href, onNavigate)
                  }}
                  className={`${responsiveVisCls} items-center whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:px-2.5 xl:text-sm ${
                    isActive ? 'bg-accent-soft text-accent-text font-semibold' : navInactiveCls
                  }`}
                >
                  {ui.navCategories[toolId]}
                </a>
              )
            })}

            {/* Accessible More dropdown */}
            <div
              ref={moreRef}
              className="relative"
              onBlur={(event) => {
                if (
                  moreOpen &&
                  event.relatedTarget &&
                  moreRef.current &&
                  !moreRef.current.contains(event.relatedTarget as Node)
                ) {
                  setMoreOpen(false)
                }
              }}
            >
              <button
                ref={moreBtnRef}
                id={moreBtnId}
                type="button"
                data-testid="nav-more-btn"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-controls={moreMenuId}
                aria-label={ui.navMoreAria}
                onClick={() => {
                  setLangOpen(false)
                  setMoreOpen((open) => !open)
                }}
                onKeyDown={handleMoreTriggerKeyDown}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:px-2.5 xl:text-sm ${moreBtnToneCls}`}
              >
                <span>{ui.navMore}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-150 ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.25 6.25 8 10l3.75-3.75" />
                </svg>
              </button>

              {moreOpen && (
                <div
                  ref={moreMenuRef}
                  id={moreMenuId}
                  role="menu"
                  aria-labelledby={moreBtnId}
                  data-testid="nav-more-menu"
                  onKeyDown={handleMoreMenuKeyDown}
                  className={`absolute left-0 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-panel p-1.5 ${popoverPanelCls}`}
                >
                  {/* Folded Tier-1 core tools visible only at lg (1024px-1279px) */}
                  <div className="xl:hidden">
                    <div className="px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted">
                      {ui.navCoreOverflowLabel}
                    </div>
                    {DESKTOP_LG_OVERFLOW_TOOLS.map((toolId) => {
                      const targetSlug = PRIMARY_TOOL_SLUGS[toolId]
                      const href = buildLocalizedPath(route.locale, targetSlug)
                      const isActive = isToolNavActive(route, toolId)
                      return (
                        <a
                          key={toolId}
                          href={href}
                          role="menuitem"
                          aria-current={route.slug === targetSlug ? 'page' : undefined}
                          onClick={(event) => {
                            setMoreOpen(false)
                            handleSpaLinkClick(event, href, onNavigate)
                          }}
                          className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            isActive
                              ? 'bg-accent-soft font-semibold text-accent-text'
                              : isDark
                                ? 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                                : 'text-zinc-800 hover:bg-zinc-100 hover:text-zinc-950'
                          }`}
                        >
                          <span>{ui.navCategories[toolId]}</span>
                          <span aria-hidden="true" className="text-[11px] opacity-55">
                            →
                          </span>
                        </a>
                      )
                    })}
                    <hr aria-hidden="true" className="my-1.5 border-border" />
                  </div>

                  {/* Extended & Creative tools */}
                  <div className="px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted">
                    {ui.navExtendedTools}
                  </div>
                  {EXTENDED_TOOLS.map((tool) => {
                    const href = buildLocalizedPath(route.locale, tool.slug)
                    const summary = ui.extendedNavSummaries[tool.slug]
                    const isCurrent = route.slug === tool.slug
                    return (
                      <a
                        key={tool.id}
                        href={href}
                        role="menuitem"
                        data-testid={`nav-more-extended-${tool.id}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={(event) => {
                          setMoreOpen(false)
                          handleSpaLinkClick(event, href, onNavigate)
                        }}
                        className={`block rounded-xl px-3 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isCurrent
                            ? 'bg-accent-soft text-accent-text'
                            : isDark
                              ? 'text-zinc-100 hover:bg-white/[0.06]'
                              : 'text-zinc-900 hover:bg-zinc-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">{summary.navLabel}</span>
                          <span className="rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-text">
                            {ui.extendedToolBadge}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">
                          {summary.shortDescription}
                        </p>
                      </a>
                    )
                  })}

                  <hr aria-hidden="true" className="my-1.5 border-border" />

                  {/* All Tools Directory link */}
                  <a
                    href={toolsHref}
                    role="menuitem"
                    data-testid="nav-more-all-tools"
                    aria-current={route.slug === 'tools' ? 'page' : undefined}
                    onClick={(event) => {
                      setMoreOpen(false)
                      handleSpaLinkClick(event, toolsHref, onNavigate)
                    }}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      route.slug === 'tools'
                        ? 'bg-accent-soft text-accent-text'
                        : isDark
                          ? 'text-zinc-100 hover:bg-white/[0.06] hover:text-white'
                          : 'text-zinc-900 hover:bg-zinc-100 hover:text-zinc-950'
                    }`}
                  >
                    <span>{ui.navAllTools}</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Locale switcher with real crawlable anchor links */}
          <div ref={langRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false)
                setLangOpen((open) => !open)
              }}
              aria-expanded={langOpen}
              aria-haspopup="menu"
              aria-label={ui.languageLabel}
              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-1.5 sm:px-2.5 ${subtleBtnCls}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4 opacity-75"
              >
                <circle cx="10" cy="10" r="7.5" />
                <path d="M2.8 10h14.4M10 2.5c2.2 2.2 3.2 4.8 3.2 7.5s-1 5.3-3.2 7.5c-2.2-2.2-3.2-4.8-3.2-7.5S7.8 4.7 10 2.5Z" />
              </svg>
              <span>{activeLocaleMeta.shortLabel}</span>
            </button>

            {langOpen && (
              <div
                role="menu"
                aria-label={ui.languageLabel}
                className={`absolute right-0 mt-2 w-40 overflow-hidden rounded-2xl border border-border bg-panel p-1.5 ${popoverPanelCls}`}
              >
                {SUPPORTED_LOCALES.map((item) => {
                  const href = buildLocalizedPath(item.code, route.slug)
                  const active = item.code === route.locale
                  return (
                    <a
                      key={item.code}
                      href={href}
                      hrefLang={getHreflangCode(item.code)}
                      role="menuitem"
                      aria-current={active ? 'true' : undefined}
                      onClick={(event) => {
                        setLangOpen(false)
                        handleSpaLinkClick(event, href, onNavigate)
                      }}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-accent-soft text-accent-text'
                          : isDark
                            ? 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                            : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                      }`}
                    >
                      <span>{item.nativeName}</span>
                      <span className="text-[10px] uppercase opacity-60">{item.code}</span>
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={ui.toggleThemeAria}
            title={isDark ? ui.themeLight : ui.themeDark}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${subtleBtnCls}`}
          >
            {isDark ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <circle cx="10" cy="10" r="3.5" />
                <path
                  strokeLinecap="round"
                  d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8Z"
                />
              </svg>
            )}
          </button>

          {/* Pro button */}
          {onOpenProModal && (
            <button
              type="button"
              onClick={onOpenProModal}
              className={`hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline-flex xl:px-3 ${proBtnToneCls}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-3.5 w-3.5 shrink-0"
              >
                {isPro ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8.5 6.5 11.5 12.5 5" />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 2.25 9.6 6.4 13.75 8 9.6 9.6 8 13.75 6.4 9.6 2.25 8 6.4 6.4 8 2.25Z"
                  />
                )}
              </svg>
              <span>{isPro ? ui.proActive : ui.proUpgrade}</span>
            </button>
          )}

          {/* Studio CTA */}
          <a
            href={studioHref}
            onClick={(event) => {
              setMobileOpen(false)
              setMoreOpen(false)
              handleSpaLinkClick(event, studioHref, onNavigate)
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-accent-strong px-2.5 text-xs font-semibold text-accent-fg shadow-[0_1px_2px_rgba(24,24,27,0.1)] transition-[filter,transform] hover:brightness-95 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-1.5 sm:px-3 xl:px-3.5"
          >
            <span className="hidden sm:inline">{ui.openStudio}</span>
            <span className="sm:hidden">{ui.openStudioShort}</span>
            <span aria-hidden="true">↗</span>
          </a>

          {/* Mobile menu toggle */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-tool-nav"
            aria-label={ui.menuToggleAria}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border focus:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden ${subtleBtnCls}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
            >
              {mobileOpen ? (
                <path strokeLinecap="round" d="M5 5l10 10M15 5 5 15" />
              ) : (
                <path strokeLinecap="round" d="M3.5 6h13M3.5 10h13M3.5 14h13" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          id="mobile-tool-nav"
          aria-label={ui.mobileNavAria}
          className="border-t border-border bg-panel px-3 py-3 sm:px-4 lg:hidden"
        >
          <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2">
            {NAV_TOOL_ORDER.map((toolId) => {
              const targetSlug = PRIMARY_TOOL_SLUGS[toolId]
              const href = buildLocalizedPath(route.locale, targetSlug)
              const isActive = isToolNavActive(route, toolId)
              return (
                <a
                  key={toolId}
                  href={href}
                  aria-current={route.slug === targetSlug ? 'page' : undefined}
                  onClick={(event) => {
                    setMobileOpen(false)
                    handleSpaLinkClick(event, href, onNavigate)
                  }}
                  className={`rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isActive
                      ? 'bg-accent-soft font-semibold text-accent-text'
                      : isDark
                        ? 'text-zinc-200 hover:bg-white/[0.06]'
                        : 'text-zinc-700 hover:bg-zinc-200/70'
                  }`}
                >
                  {ui.navCategories[toolId]}
                </a>
              )
            })}
          </div>

          {/* Mobile Extended Tools & All Tools Directory */}
          <div className="mt-3 border-t border-border pt-3">
            <div className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide text-muted">
              {ui.navExtendedTools}
            </div>
            <div className="space-y-1.5">
              {EXTENDED_TOOLS.map((tool) => {
                const href = buildLocalizedPath(route.locale, tool.slug)
                const summary = ui.extendedNavSummaries[tool.slug]
                const isCurrent = route.slug === tool.slug
                return (
                  <a
                    key={tool.id}
                    href={href}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={(event) => {
                      setMobileOpen(false)
                      handleSpaLinkClick(event, href, onNavigate)
                    }}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isCurrent
                        ? 'border-accent/40 bg-accent-soft text-accent-text'
                        : isDark
                          ? 'border-border bg-surface text-zinc-100 hover:border-accent/40'
                          : 'border-border bg-surface text-zinc-900 hover:border-accent/40'
                    }`}
                  >
                    <span>{summary.navLabel}</span>
                    <span className="rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-text">
                      {ui.extendedToolBadge}
                    </span>
                  </a>
                )
              })}
              <a
                href={toolsHref}
                aria-current={route.slug === 'tools' ? 'page' : undefined}
                onClick={(event) => {
                  setMobileOpen(false)
                  handleSpaLinkClick(event, toolsHref, onNavigate)
                }}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  route.slug === 'tools'
                    ? 'bg-accent-soft text-accent-text'
                    : isDark
                      ? 'text-zinc-200 hover:bg-white/[0.06]'
                      : 'text-zinc-800 hover:bg-zinc-200/70'
                }`}
              >
                <span>{ui.navAllTools}</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>

          {onOpenProModal && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenProModal()
              }}
              className={`mt-2.5 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:hidden ${proBtnToneCls}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-3.5 w-3.5 shrink-0"
              >
                {isPro ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8.5 6.5 11.5 12.5 5" />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 2.25 9.6 6.4 13.75 8 9.6 9.6 8 13.75 6.4 9.6 2.25 8 6.4 6.4 8 2.25Z"
                  />
                )}
              </svg>
              <span>{isPro ? ui.proActive : ui.proUpgrade}</span>
            </button>
          )}
        </nav>
      )}
    </header>
  )
}
