/**
 * [INPUT]: depends on react RefObject and useStudioLocale/formatMessage from @/i18n
 * [OUTPUT]: exports BulkTranslateBar bulk AI translation toolbar supporting both BYOK API mode and Zero-Key copy/paste mode across EN/ZH/JA/KO
 * [POS]: bulk translation control bar within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { RefObject } from 'react'
import { formatMessage, useStudioLocale } from '@/i18n'

export interface BulkTranslateBarProps {
  nonDefaultLocales: string[]
  bulkEligibleCount: number
  hasApiKey: boolean
  isBulkRunning: boolean
  overwriteExisting: boolean
  setOverwriteExisting: (value: boolean) => void
  onBulkTranslate: () => void
  bulkCancelRef: RefObject<boolean>
  onOpenAiSettings: () => void
  onOpenKeylessTranslate?: () => void
}

export function BulkTranslateBar({
  nonDefaultLocales,
  bulkEligibleCount,
  hasApiKey,
  isBulkRunning,
  overwriteExisting,
  setOverwriteExisting,
  onBulkTranslate,
  bulkCancelRef,
  onOpenAiSettings,
  onOpenKeylessTranslate,
}: BulkTranslateBarProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization

  if (nonDefaultLocales.length === 0) return null

  const canRunBulk = !isBulkRunning && bulkEligibleCount > 0

  return (
    <section className="border-b border-border-subtle bg-panel-subtle/80 px-4 py-3 sm:px-8 backdrop-blur-xl shrink-0">
      <div className="flex items-center gap-2.5 sm:gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">{tl.bulkTranslateLabel}</span>
          <span className="text-xs text-accent-text">
            {formatMessage(bulkEligibleCount === 1 ? tl.cellsCountOne : tl.cellsCountOther, { count: bulkEligibleCount })}
          </span>
        </div>

        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={overwriteExisting}
            onChange={(e) => setOverwriteExisting(e.target.checked)}
            className="accent-accent w-3 h-3"
          />
          <span className="text-xs text-ink-secondary">{tl.overwriteExisting}</span>
        </label>

        <button
          type="button"
          data-testid="bulk-translate-btn"
          onClick={hasApiKey ? onBulkTranslate : (onOpenKeylessTranslate ?? onBulkTranslate)}
          disabled={!canRunBulk}
          className={`rounded-lg border px-4 py-1.5 text-xs font-medium transition ${
            isBulkRunning
              ? 'border-accent/30 text-accent-text cursor-wait'
              : bulkEligibleCount === 0
                ? 'border-border-subtle text-muted/60 cursor-not-allowed'
                : 'border-accent/50 bg-accent-soft text-accent-text hover:bg-accent/15 hover:text-ink'
          }`}
        >
          {isBulkRunning
            ? tl.translatingStatus
            : formatMessage(nonDefaultLocales.length === 1 ? tl.translateAllOne : tl.translateAllOther, {
                count: nonDefaultLocales.length,
              })}
        </button>

        <button
          type="button"
          data-testid="open-keyless-translate-btn"
          onClick={onOpenKeylessTranslate ?? onBulkTranslate}
          disabled={!canRunBulk}
          className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition ${
            !canRunBulk
              ? 'border-border-subtle text-muted/60 cursor-not-allowed'
              : 'border-border bg-panel text-ink-secondary hover:border-accent/50 hover:bg-panel-hover hover:text-ink'
          }`}
        >
          {tl.copyPasteTranslateBtn}
        </button>

        {!hasApiKey && (
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="text-xs text-warning hover:text-ink underline underline-offset-2 transition"
          >
            {tl.noApiKeyCta}
          </button>
        )}

        {isBulkRunning && (
          <button
            type="button"
            onClick={() => { bulkCancelRef.current = true }}
            className="text-xs text-danger hover:text-ink transition"
          >
            {tl.stop}
          </button>
        )}
      </div>
    </section>
  )
}
