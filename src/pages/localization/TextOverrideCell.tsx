/**
 * [INPUT]: depends on Layer/LocaleLayerPatch/TextLayer types, effectiveLocalizationMode, LocaleRichTextEditor, cellKey/types, helpers, and useStudioLocale/formatMessage from @/i18n
 * [OUTPUT]: exports TextOverrideCell localized rich-text translation cell across EN/ZH/JA/KO
 * [POS]: text override cell component inside SlideGroupSection within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { Layer, LocaleLayerPatch, TextLayer } from '@/types'
import { effectiveLocalizationMode } from '@/utils/locale'
import { LocaleRichTextEditor } from '@/components/text/LocaleRichTextEditor'
import { formatMessage, useStudioLocale } from '@/i18n'
import { cellKey, type CellStatus, type LocalizableRow } from './types'
import type { SlideBackgroundPreview } from './helpers'
import { truncate } from './helpers'

export interface TextOverrideCellProps {
  row: LocalizableRow
  locale: string
  defaultLocale: string
  activeLocale: string
  backgroundPreview: SlideBackgroundPreview
  cellStatus: CellStatus
  cellError?: string
  /** Optimistic AI result shown before the bulk translation is committed. */
  previewOverride?: LocaleLayerPatch
  /** True when the last AI translation could not preserve the source formatting. */
  formattingLostByAi?: boolean
  /** Floating styling-toolbar slot (viewport-fixed panel owned by the view). */
  toolbarSlot: HTMLElement | null
  /** Reports editing sessions so the view can show/hide the floating toolbar. */
  onEditingChange: (editing: boolean) => void
  updateBaseLayer: (slideGroupId: string, layerId: string, patch: Partial<Layer>) => void
  setLocaleContent: (slideGroupId: string, layerId: string, locale: string, patch: LocaleLayerPatch) => void
  clearLocaleContent: (slideGroupId: string, layerId: string, locale: string) => void
  onAiTranslate: () => void
}

export function TextOverrideCell({
  row,
  locale,
  defaultLocale,
  activeLocale,
  backgroundPreview,
  cellStatus,
  cellError,
  previewOverride,
  formattingLostByAi,
  toolbarSlot,
  onEditingChange,
  updateBaseLayer,
  setLocaleContent,
  clearLocaleContent,
  onAiTranslate,
}: TextOverrideCellProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const override = row.layer.localeContent?.[locale]
  const displayOverride = previewOverride ?? override
  const isDefaultLocale = locale === defaultLocale
  const hasOverride = isDefaultLocale || typeof displayOverride?.text === 'string'
  const mode = effectiveLocalizationMode(row.layer)

  const isActiveColumn = locale === activeLocale
  const isSkipped = mode === 'skip'

  const baseLayer = row.layer as TextLayer
  const effectiveText = isDefaultLocale ? row.defaultText ?? '' : displayOverride?.text ?? ''
  const effectiveMarks = isDefaultLocale ? baseLayer.marks : displayOverride?.marks
  const baseHasMarks = (baseLayer.marks?.length ?? 0) > 0
  const overrideHasMarks = (displayOverride?.marks?.length ?? 0) > 0
  // Problem visibility: the source has styled words but this locale doesn't.
  const formattingMissing = !isDefaultLocale && hasOverride && Boolean(displayOverride?.text?.trim()) && baseHasMarks && !overrideHasMarks

  if (!isDefaultLocale && isSkipped) {
    return (
      <div className="flex min-h-[88px] h-full items-center justify-center rounded-xl border border-dashed border-danger/30 bg-danger/10 px-4 py-3">
        <span className="text-xs text-danger">{tl.skippedCell}</span>
      </div>
    )
  }

  // Translating / queued state
  if (!isDefaultLocale && (cellStatus === 'translating' || cellStatus === 'queued')) {
    return (
      <div className="flex min-h-[88px] h-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3">
        <span className="text-accent animate-spin text-sm">⟳</span>
        <span className="text-xs text-accent-text">{cellStatus === 'queued' ? tl.queued : tl.translating}</span>
      </div>
    )
  }

  // Error state
  if (!isDefaultLocale && cellStatus === 'error') {
    return (
      <div className="min-h-[88px] h-full space-y-2 rounded-xl border border-danger/35 bg-danger/10 px-4 py-3">
        <div className="text-xs text-danger">{tl.translationFailed}</div>
        {cellError && (
          <div className="text-[10px] text-danger/80 truncate" title={cellError}>
            {cellError}
          </div>
        )}
        <button
          type="button"
          onClick={onAiTranslate}
          className="text-xs text-danger hover:bg-danger/10 hover:text-ink border border-danger/35 rounded px-2 py-0.5 transition"
        >
          {tl.retry}
        </button>
      </div>
    )
  }

  if (!hasOverride) {
    return (
      <div
        className="min-h-[88px] h-full rounded-xl border border-dashed px-4 py-3"
        style={{
          borderColor: isActiveColumn ? 'color-mix(in srgb, var(--color-accent) 40%, transparent)' : 'var(--color-border)',
          background: isActiveColumn ? 'color-mix(in srgb, var(--color-accent) 6%, transparent)' : 'var(--color-panel-subtle)',
        }}
      >
        <div className="mb-2 text-xs leading-5 text-muted">
          {formatMessage(tl.inherits, { text: truncate(row.defaultText ?? '', 60) })}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setLocaleContent(row.slideGroupId, row.layerId, locale, { text: '' })}
            className="rounded-lg border border-border px-2.5 py-1 text-xs text-ink-secondary hover:border-border-strong hover:bg-panel-hover hover:text-ink transition"
          >
            {tl.manualAdd}
          </button>
          {mode === 'auto' && (
            <button
              type="button"
              onClick={onAiTranslate}
              className="rounded-lg border border-accent/40 bg-accent-soft px-2.5 py-1 text-xs text-accent-text hover:bg-accent/15 transition"
            >
              {tl.aiTranslate}
            </button>
          )}
          <span className="text-xs text-warning">{tl.missingBadge}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      data-cell-key={cellKey(row.layerId, locale)}
      className="relative min-h-[88px] h-full overflow-hidden rounded-xl border px-3 py-3"
      style={{
        scrollMarginLeft: 320,
        scrollMarginRight: 24,
        borderColor: cellStatus === 'done'
          ? 'color-mix(in srgb, var(--color-success) 60%, transparent)'
          : isActiveColumn ? 'var(--color-accent)' : 'color-mix(in srgb, var(--color-accent) 45%, transparent)',
        ...backgroundPreview.style,
      }}
    >
      {backgroundPreview.overlayColor && (backgroundPreview.overlayOpacity ?? 0) > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: backgroundPreview.overlayColor, opacity: backgroundPreview.overlayOpacity }}
        />
      )}
      <div className="relative">
        {cellStatus === 'done' && (
          <div className="text-[10px] text-success mb-1">{tl.aiTranslated}</div>
        )}
        <LocaleRichTextEditor
          baseLayer={baseLayer}
          text={effectiveText}
          marks={effectiveMarks}
          placeholder={isDefaultLocale ? tl.enterBaseText : tl.enterLocalizedText}
          toolbarSlot={toolbarSlot}
          onEditingChange={onEditingChange}
          onCommit={({ text, marks }) => {
            if (isDefaultLocale) {
              updateBaseLayer(row.slideGroupId, row.layerId, { text, marks } as Partial<Layer>)
            } else {
              setLocaleContent(row.slideGroupId, row.layerId, locale, { ...(displayOverride ?? {}), text, marks })
            }
          }}
        />

        {/* Problem visibility: formatting state */}
        {(formattingLostByAi || formattingMissing) && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-warning/35 bg-panel/85 px-2 py-1.5 backdrop-blur-sm">
            <span className="text-[10px] leading-relaxed text-warning">
              {formattingLostByAi ? tl.formattingLostByAi : tl.formattingMissing}
            </span>
          </div>
        )}

        {/* Backdrop plate: the row above sits on the real slide background (by design),
            but these controls are UI chrome, not part of the contrast test — keep them legible. */}
        <div className="mt-2 flex items-center justify-between rounded-md bg-panel/80 px-1.5 py-1 backdrop-blur-sm">
          {isDefaultLocale ? (
            <span className="text-[10px] text-muted">{tl.baseContent}</span>
          ) : mode === 'auto' && (
            <button
              type="button"
              onClick={onAiTranslate}
              className="text-[10px] text-accent-text hover:text-ink transition"
              title={tl.retranslateTitle}
            >
              {tl.retranslate}
            </button>
          )}
          {!isDefaultLocale && (
            <button
              type="button"
              onClick={() => clearLocaleContent(row.slideGroupId, row.layerId, locale)}
              className="ml-auto text-xs font-medium text-muted transition hover:text-ink"
            >
              {tl.clearCell}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
