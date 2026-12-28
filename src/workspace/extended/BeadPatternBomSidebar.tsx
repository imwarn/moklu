/**
 * [INPUT]: depends on react, BeadColorSpec and BeadPaletteSpec from @/tools/beadPalettes, BeadBomEntry from @/tools/beadPatternEngine, getWorkspaceThemeTokens from ../themeTokens, WorkspaceLocale and WorkspaceTheme from ../types, and BeadPatternStrings from ./locales/beadPattern
 * [OUTPUT]: exports BeadPatternBomSidebarProps and BeadPatternBomSidebar providing live BOM stats, prep checklist progress, color highlight/isolation, out-of-stock exclusion with 1-click restore chips, and native <dialog> color swap/merge picker
 * [POS]: right-column BOM & material preparation sidebar for the Fuse-Bead Pattern Generator in src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { BeadColorSpec, BeadPaletteSpec } from '@/tools/beadPalettes'
import type { BeadBomEntry } from '@/tools/beadPatternEngine'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { WorkspaceLocale, WorkspaceTheme } from '../types'
import type { BeadPatternStrings } from './locales/beadPattern'

export interface BeadPatternBomSidebarProps {
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  strings: BeadPatternStrings
  palette: BeadPaletteSpec
  bom: readonly BeadBomEntry[]
  totalBeads: number
  emptyPegs: number
  boardCount: number
  boardsX: number
  boardsY: number
  highlightCode: string | null
  excludedCodes: readonly string[]
  preparedCodes: ReadonlySet<string>
  onToggleHighlight: (code: string) => void
  onClearHighlight: () => void
  onHoverColor?: (code: string | null) => void
  onMergeRareColors?: (rareCodes: readonly string[]) => void
  onTogglePrepared: (code: string) => void
  onResetPrepared: () => void
  onExcludeColor: (code: string) => void
  onRestoreExcluded: (code: string) => void
  onRestoreAllExcluded: () => void
  onSwapColor: (fromCode: string, toCode: string) => void
}

function getLocalizedColorName(color: { name: string; nameZh?: string }, locale: WorkspaceLocale): string {
  if (locale === 'zh' && color.nameZh) return color.nameZh
  return color.name
}

function formatBomSubtitle(
  color: { code: string; name: string; nameZh?: string },
  locale: WorkspaceLocale,
): string {
  const raw = getLocalizedColorName(color, locale).trim()
  const suffix = ` ${color.code}`
  if (raw.length > suffix.length && raw.endsWith(suffix)) {
    return raw.slice(0, -suffix.length).trim()
  }
  return raw
}

export function BeadPatternBomSidebar({
  theme,
  locale,
  strings: s,
  palette,
  bom,
  totalBeads,
  emptyPegs,
  boardCount,
  boardsX,
  boardsY,
  highlightCode,
  excludedCodes,
  preparedCodes,
  onToggleHighlight,
  onClearHighlight,
  onHoverColor,
  onMergeRareColors,
  onTogglePrepared,
  onResetPrepared,
  onExcludeColor,
  onRestoreExcluded,
  onRestoreAllExcluded,
  onSwapColor,
}: BeadPatternBomSidebarProps) {
  const tokens = getWorkspaceThemeTokens(theme)
  const swapDialogRef = useRef<HTMLDialogElement | null>(null)
  const swapTitleId = useId()
  const swapSearchId = useId()
  const [swapFromCode, setSwapFromCode] = useState<string | null>(null)
  const [swapQuery, setSwapQuery] = useState('')
  const pointerDownOutsideRef = useRef(false)

  const preparedInBomCount = useMemo(
    () => bom.reduce((acc, item) => acc + (preparedCodes.has(item.code) ? 1 : 0), 0),
    [bom, preparedCodes],
  )

  const bomCodeSet = useMemo(() => new Set(bom.map((entry) => entry.code)), [bom])
  const excludedSet = useMemo(() => new Set(excludedCodes), [excludedCodes])
  const rareCodes = useMemo(
    () => (bom.length > 2 ? bom.filter((entry) => entry.count <= 2).map((entry) => entry.code) : []),
    [bom],
  )

  const openSwapDialog = (code: string) => {
    setSwapFromCode(code)
    setSwapQuery('')
    const dialog = swapDialogRef.current
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal()
    }
  }

  const closeSwapDialog = () => {
    const dialog = swapDialogRef.current
    if (dialog?.open) {
      dialog.close()
    }
    setSwapFromCode(null)
    setSwapQuery('')
  }

  useEffect(() => {
    const dialog = swapDialogRef.current
    if (!dialog) return
    const handleClose = () => {
      dialog.returnValue = ''
      setSwapFromCode(null)
      setSwapQuery('')
    }
    dialog.addEventListener('close', handleClose)
    return () => dialog.removeEventListener('close', handleClose)
  }, [])

  const filteredSwapOptions = useMemo(() => {
    if (!swapFromCode) return { inPattern: [] as BeadBomEntry[], paletteOthers: [] as BeadColorSpec[] }
    const q = swapQuery.trim().toLowerCase()
    const matches = (code: string, name: string, nameZh?: string) => {
      if (!q) return true
      return (
        code.toLowerCase().includes(q) ||
        name.toLowerCase().includes(q) ||
        (nameZh ? nameZh.toLowerCase().includes(q) : false)
      )
    }

    const inPattern = bom.filter(
      (entry) => entry.code !== swapFromCode && matches(entry.code, entry.name, entry.nameZh),
    )
    const paletteOthers = palette.colors.filter(
      (spec) =>
        spec.code !== swapFromCode &&
        !bomCodeSet.has(spec.code) &&
        !excludedSet.has(spec.code) &&
        matches(spec.code, spec.name, spec.nameZh),
    )
    return { inPattern, paletteOthers }
  }, [bom, bomCodeSet, excludedSet, palette.colors, swapFromCode, swapQuery])

  const handleConfirmSwap = (targetCode: string) => {
    if (swapFromCode && targetCode && targetCode !== swapFromCode) {
      onSwapColor(swapFromCode, targetCode)
    }
    closeSwapDialog()
  }

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect()
    return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
  }

  const swapSourceSpec = swapFromCode ? palette.byCode[swapFromCode] : undefined

  return (
    <aside
      aria-label={s.bomHeading}
      data-testid="bead-bom-sidebar"
      className={`flex flex-col rounded-2xl border p-3.5 ${tokens.card}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className={`text-sm font-semibold tracking-tight ${tokens.text}`}>{s.bomHeading}</h2>
        <span className={`font-mono text-[11px] font-medium ${tokens.textMuted}`}>
          {palette.shortLabel}
        </span>
      </div>

      {/* Summary KPI Grid */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <div className={`rounded-xl border px-2.5 py-2 ${tokens.cardMuted}`}>
          <div className={`text-[11px] font-medium ${tokens.textMuted}`}>{s.statBoards}</div>
          <div className={`mt-0.5 text-sm font-semibold tabular-nums ${tokens.text}`} data-testid="bead-stat-boards">
            {boardCount}
            <span className={`ml-1 text-[10px] font-normal ${tokens.textMuted}`}>
              ({boardsX}×{boardsY})
            </span>
          </div>
        </div>
        <div className={`rounded-xl border px-2.5 py-2 ${tokens.cardMuted}`}>
          <div className={`text-[11px] font-medium ${tokens.textMuted}`}>{s.statColors}</div>
          <div className={`mt-0.5 text-sm font-semibold tabular-nums ${tokens.text}`} data-testid="bead-stat-colors">
            {bom.length}
          </div>
        </div>
        <div className={`rounded-xl border px-2.5 py-2 ${tokens.cardMuted}`}>
          <div className={`text-[11px] font-medium ${tokens.textMuted}`}>{s.statTotalBeads}</div>
          <div className={`mt-0.5 text-sm font-semibold tabular-nums ${tokens.text}`} data-testid="bead-stat-total">
            {totalBeads.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
        {emptyPegs > 0 ? (
          <p className={`text-[11px] tabular-nums ${tokens.textMuted}`}>
            {s.statEmptyPegs}: {emptyPegs.toLocaleString()}
          </p>
        ) : (
          <span />
        )}
        {onMergeRareColors && rareCodes.length > 0 && (
          <button
            type="button"
            onClick={() => onMergeRareColors(rareCodes)}
            data-testid="bead-merge-rare-btn"
            className={`inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
          >
            {s.mergeRareColors(rareCodes.length)}
          </button>
        )}
      </div>

      {/* Prep Checklist Progress */}
      <div className={`mt-3 rounded-xl border p-2.5 ${tokens.cardMuted}`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-medium tabular-nums ${tokens.text}`} data-testid="bead-prep-progress">
            {s.prepProgressLabel(preparedInBomCount, bom.length)}
          </span>
          <button
            type="button"
            disabled={preparedInBomCount === 0}
            onClick={onResetPrepared}
            data-testid="bead-reset-checks"
            className={`min-h-6 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tokens.focusRing} ${tokens.textMuted} hover:text-accent-text`}
          >
            {s.resetChecks}
          </button>
        </div>
        <progress
          value={preparedInBomCount}
          max={Math.max(1, bom.length)}
          aria-label={s.prepProgressLabel(preparedInBomCount, bom.length)}
          className="mt-2 block h-1.5 w-full overflow-hidden rounded-full accent-accent"
        />
      </div>

      {/* Active Highlight Banner */}
      {highlightCode && (
        <div
          role="status"
          aria-live="polite"
          data-testid="bead-highlight-banner"
          className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-accent/35 px-2.5 py-1.5 text-xs ${tokens.accentChip}`}
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            {palette.byCode[highlightCode] && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                style={{ backgroundColor: palette.byCode[highlightCode].hex }}
              />
            )}
            <span>{s.highlightBanner(highlightCode)}</span>
          </span>
          <button
            type="button"
            onClick={onClearHighlight}
            className={`min-h-6 rounded-md px-2 py-0.5 text-[11px] font-semibold underline-offset-2 hover:underline ${tokens.focusRing}`}
          >
            {s.clearHighlight}
          </button>
        </div>
      )}

      {/* Excluded Out-of-Stock Chips Bar */}
      {excludedCodes.length > 0 && (
        <div
          data-testid="bead-excluded-bar"
          className={`mt-2.5 rounded-xl border p-2.5 ${tokens.cardMuted}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-semibold ${tokens.textMuted}`}>
              {s.excludedBarLabel(excludedCodes.length)}
            </span>
            <button
              type="button"
              onClick={onRestoreAllExcluded}
              data-testid="bead-restore-all-excluded"
              className={`min-h-6 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-accent-text hover:underline ${tokens.focusRing}`}
            >
              {s.restoreAllExcluded}
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {excludedCodes.map((code) => {
              const spec = palette.byCode[code]
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onRestoreExcluded(code)}
                  aria-label={s.restoreColorAria(code)}
                  data-testid={`bead-restore-chip-${code}`}
                  className={`inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${tokens.pillIdle} ${tokens.focusRing}`}
                >
                  {spec && (
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                      style={{ backgroundColor: spec.hex }}
                    />
                  )}
                  <span className="font-mono font-semibold">{code}</span>
                  <span aria-hidden="true" className="text-xs leading-none opacity-70">×</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Sorted BOM Color List */}
      <div
        onMouseLeave={() => onHoverColor?.(null)}
        className="mt-3 max-h-[460px] space-y-1.5 overflow-y-auto pr-0.5 lg:max-h-[540px]"
      >
        {bom.length === 0 ? (
          <p className={`py-8 text-center text-xs ${tokens.textMuted}`}>{s.emptyBomText}</p>
        ) : (
          bom.map((entry) => {
            const isHighlighted = highlightCode === entry.code
            const isPrepared = preparedCodes.has(entry.code)
            const displayName = getLocalizedColorName(entry, locale)
            const subtitleName = formatBomSubtitle(entry, locale)

            return (
              <div
                key={entry.code}
                data-testid={`bead-bom-row-${entry.code}`}
                onMouseEnter={() => onHoverColor?.(entry.code)}
                className={`flex items-center gap-2 rounded-xl border p-2 transition-colors ${
                  isHighlighted
                    ? 'border-accent bg-accent-soft/80 ring-1 ring-accent/40'
                    : isPrepared
                      ? `${tokens.cardMuted} opacity-75`
                      : `${tokens.card} hover:border-border-strong`
                }`}
              >
                {/* Prepared Checkbox */}
                <input
                  type="checkbox"
                  checked={isPrepared}
                  onChange={() => onTogglePrepared(entry.code)}
                  aria-label={s.preparedAria(entry.code)}
                  data-testid={`bead-prep-check-${entry.code}`}
                  className={`h-4 w-4 shrink-0 cursor-pointer rounded accent-accent ${tokens.focusRing}`}
                />

                {/* Highlight Toggle Row Button */}
                <button
                  type="button"
                  aria-pressed={isHighlighted}
                  onClick={() => onToggleHighlight(entry.code)}
                  data-testid={`bead-highlight-btn-${entry.code}`}
                  className={`flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-0.5 text-left transition-colors ${tokens.focusRing}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/15 shadow-xs"
                    style={{ backgroundColor: entry.hex }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-black/20" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-mono text-xs font-bold leading-tight ${tokens.text}`}>
                      {entry.code}
                    </span>
                    <span
                      title={displayName}
                      className={`block truncate text-[11px] leading-tight ${tokens.textMuted}`}
                    >
                      {subtitleName}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${tokens.cardMuted} ${tokens.text}`}
                  >
                    {s.beadsCount(entry.count)}
                  </span>
                </button>

                {/* Row Actions: Swap & Exclude */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openSwapDialog(entry.code)}
                    aria-label={s.swapColorAria(entry.code)}
                    title={s.swapColorAria(entry.code)}
                    data-testid={`bead-swap-btn-${entry.code}`}
                    className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 text-[11px] font-medium transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M3 5.5h10m0 0-2.5-2.5M13 5.5 10.5 8M13 10.5H3m0 0 2.5-2.5M3 10.5 5.5 13" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExcludeColor(entry.code)}
                    aria-label={s.excludeColorAria(entry.code)}
                    title={s.excludeColorAria(entry.code)}
                    data-testid={`bead-exclude-btn-${entry.code}`}
                    className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 text-[11px] font-medium transition-colors ${tokens.dangerGhost} ${tokens.focusRing}`}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <circle cx="8" cy="8" r="5.5" />
                      <path d="M4.2 11.8 11.8 4.2" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Native <dialog> Modal for Color Swap / Merge (Modern Web Guidance compliant) */}
      <dialog
        ref={swapDialogRef}
        aria-labelledby={swapTitleId}
        {...({ closedby: 'any' } as Record<string, unknown>)}
        onPointerDown={(e) => {
          const dialog = swapDialogRef.current
          pointerDownOutsideRef.current = dialog ? isPointerOutsideDialog(e, dialog) : false
        }}
        onPointerUp={(e) => {
          const dialog = swapDialogRef.current
          if (dialog && pointerDownOutsideRef.current && isPointerOutsideDialog(e, dialog)) {
            closeSwapDialog()
          }
          pointerDownOutsideRef.current = false
        }}
        data-testid="bead-swap-dialog"
        className={`m-auto w-[min(92vw,460px)] max-h-[82vh] overflow-hidden rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-[2px] ${tokens.card} ${tokens.text}`}
      >
        {swapFromCode && (
          <div className="flex max-h-[82vh] flex-col">
            <div className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${tokens.border}`}>
              <div className="flex items-center gap-2">
                {swapSourceSpec && (
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 rounded-full border border-black/20"
                    style={{ backgroundColor: swapSourceSpec.hex }}
                  />
                )}
                <h3 id={swapTitleId} className={`text-sm font-semibold ${tokens.text}`}>
                  {s.swapModalTitle(swapFromCode)}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeSwapDialog}
                aria-label={s.swapModalClose}
                className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border ${tokens.buttonSecondary} ${tokens.focusRing}`}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="p-4">
              <p className={`text-xs ${tokens.textMuted}`}>{s.swapModalDesc}</p>
              <label htmlFor={swapSearchId} className="sr-only">
                {s.swapModalSearchLabel}
              </label>
              <input
                id={swapSearchId}
                type="search"
                value={swapQuery}
                onChange={(e) => setSwapQuery(e.target.value)}
                placeholder={s.swapModalSearchPlaceholder}
                className={`mt-3 w-full rounded-lg border px-3 py-2 text-xs outline-none ${tokens.input}`}
              />

              <div className="mt-3 max-h-[46vh] space-y-3 overflow-y-auto pr-1">
                {filteredSwapOptions.inPattern.length > 0 && (
                  <div>
                    <div className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wide ${tokens.textMuted}`}>
                      {s.swapModalInPattern}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {filteredSwapOptions.inPattern.map((entry) => (
                        <button
                          key={entry.code}
                          type="button"
                          onClick={() => handleConfirmSwap(entry.code)}
                          data-testid={`bead-swap-target-${entry.code}`}
                          className={`flex min-h-9 items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ${tokens.pillIdle} ${tokens.focusRing}`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: entry.hex }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono font-bold">{entry.code}</span>
                            <span className={`block truncate text-[10px] ${tokens.textMuted}`}>
                              {getLocalizedColorName(entry, locale)}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredSwapOptions.paletteOthers.length > 0 && (
                  <div>
                    <div className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wide ${tokens.textMuted}`}>
                      {s.swapModalAllPalette}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {filteredSwapOptions.paletteOthers.slice(0, 60).map((spec) => (
                        <button
                          key={spec.code}
                          type="button"
                          onClick={() => handleConfirmSwap(spec.code)}
                          data-testid={`bead-swap-target-${spec.code}`}
                          className={`flex min-h-9 items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ${tokens.pillIdle} ${tokens.focusRing}`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: spec.hex }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono font-bold">{spec.code}</span>
                            <span className={`block truncate text-[10px] ${tokens.textMuted}`}>
                              {getLocalizedColorName(spec, locale)}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredSwapOptions.inPattern.length === 0 &&
                  filteredSwapOptions.paletteOthers.length === 0 && (
                    <p className={`py-6 text-center text-xs ${tokens.textMuted}`}>
                      {s.swapModalNoMatches}
                    </p>
                  )}
              </div>
            </div>

            <div className={`flex justify-end border-t px-4 py-2.5 ${tokens.border}`}>
              <button
                type="button"
                onClick={closeSwapDialog}
                className={`min-h-8 rounded-lg px-3 py-1.5 text-xs font-semibold ${tokens.buttonSecondary} ${tokens.focusRing}`}
              >
                {s.swapModalCancel}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </aside>
  )
}
