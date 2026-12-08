/**
 * [INPUT]: depends on react useMemo/Fragment, domain types, effectiveLocalizationMode/getLanguageName, ModeSelector, TextOverrideCell, ImageOverrideCell, helpers, types, and useStudioLocale/formatMessage/splitMessageTemplate from @/i18n
 * [OUTPUT]: exports SlideGroupSection collapsible slide group localization matrix localized across EN/ZH/JA/KO
 * [POS]: per-slide-group table section within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment, useMemo } from 'react'
import type { BrandColor, Layer, LocaleLayerPatch, LocalizationMode, SlideGroup } from '@/types'
import { effectiveLocalizationMode, getLanguageName } from '@/utils/locale'
import { formatMessage, splitMessageTemplate, useStudioLocale } from '@/i18n'
import { ModeSelector } from './ModeSelector'
import { TextOverrideCell } from './TextOverrideCell'
import { ImageOverrideCell } from './ImageOverrideCell'
import { isOverrideComplete, getPlatformBadge, getSlideBackgroundPreview } from './helpers'
import type { CellKey, CellStatus, LocalizableRow } from './types'
import { cellKey } from './types'

export interface SlideGroupSectionProps {
  slideGroup: SlideGroup
  rows: LocalizableRow[]
  collapsed: boolean
  onToggleCollapse: () => void
  activeLocale: string
  defaultLocale: string
  brandColors: BrandColor[]
  locales: string[]
  gridTemplateColumns: string
  cellStatus: Map<CellKey, CellStatus>
  cellError: Map<CellKey, string>
  previewOverrides: Map<CellKey, LocaleLayerPatch>
  lostFormattingCells: Set<CellKey>
  toolbarSlotEl: HTMLElement | null
  onSingleAiTranslate: (row: LocalizableRow, locale: string) => void
  onNavigateToLayer: (row: LocalizableRow) => void
  onModeUpdate: (row: LocalizableRow, mode: LocalizationMode | undefined) => void
  updateLayerInSlideGroup: (slideGroupId: string, layerId: string, patch: Partial<Layer>) => void
  setLocaleContent: (slideGroupId: string, layerId: string, locale: string, patch: LocaleLayerPatch) => void
  clearLocaleContent: (slideGroupId: string, layerId: string, locale: string) => void
  getAsset: (key: string) => string | undefined
  openUploadPicker: (target: { slideGroupId: string; layerId: string; locale: string; layerType: 'phone' | 'image' }) => void
  setEditingTextCell: (value: { layerId: string; layerName: string; locale: string; slideGroupId: string } | null) => void
  scrollContainerRef: (el: HTMLDivElement | null) => void
  onHorizontalScroll: (scrollLeft: number) => void
}

export function SlideGroupSection({
  slideGroup,
  rows,
  collapsed,
  onToggleCollapse,
  activeLocale,
  defaultLocale,
  brandColors,
  locales,
  gridTemplateColumns,
  cellStatus,
  cellError,
  previewOverrides,
  lostFormattingCells,
  toolbarSlotEl,
  onSingleAiTranslate,
  onNavigateToLayer,
  onModeUpdate,
  updateLayerInSlideGroup,
  setLocaleContent,
  clearLocaleContent,
  getAsset,
  openUploadPicker,
  setEditingTextCell,
  scrollContainerRef,
  onHorizontalScroll,
}: SlideGroupSectionProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const activeProgress = rows.filter((row) => isOverrideComplete(row, activeLocale, defaultLocale)).length
  const eligibleRows = rows.filter((r) => effectiveLocalizationMode(r.layer) !== 'skip')
  const backgroundPreview = useMemo(
    () => getSlideBackgroundPreview(slideGroup, brandColors),
    [slideGroup, brandColors],
  )
  const activeLanguageName = getLanguageName(activeLocale)

  return (
    <section
      className="overflow-hidden rounded-[24px] border border-border bg-panel shadow-[var(--shadow-island)]"
    >
      {/* Section header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5 text-left transition hover:bg-panel-hover"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-secondary">{collapsed ? '▸' : '▾'}</span>
          <div>
            <div className="text-xl text-ink" style={{ fontFamily: 'Iowan Old Style, Palatino Linotype, serif' }}>
              {slideGroup.name}
            </div>
            <div className="mt-1 text-sm text-muted">
              {splitMessageTemplate(tl.sectionSummary).map((part, idx) => (
                <Fragment key={idx}>
                  {part.type === 'token' ? (
                    part.key === 'language' ? (
                      <span className="font-medium text-accent-text">{activeLanguageName}</span>
                    ) : part.key === 'eligible' ? (
                      eligibleRows.length
                    ) : part.key === 'complete' ? (
                      activeProgress
                    ) : part.key === 'total' ? (
                      eligibleRows.length
                    ) : (
                      ''
                    )
                  ) : (
                    part.value
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-full border border-border-subtle bg-panel-subtle px-3 py-1 text-xs uppercase tracking-[0.18em] text-muted">
          {slideGroup.slideWidth} × {slideGroup.slideHeight}
        </div>
      </button>

      {!collapsed && (
        <div
          className="overflow-x-auto border-t border-border-subtle pr-4 py-4"
          ref={scrollContainerRef}
          onScroll={(e) => onHorizontalScroll(e.currentTarget.scrollLeft)}
        >
          <div className="w-max">
            {/* Column headers */}
            <div
              className="grid gap-3 pr-6 pb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted"
              style={{ gridTemplateColumns }}
            >
              <div className="py-2 pl-4 pr-3 md:sticky md:left-0 z-10 bg-panel">{tl.layerColumn}</div>
              {locales.map((locale) => (
                <div
                  key={locale}
                  className="px-3 py-2 flex items-center gap-2"
                  style={{
                    color: locale === activeLocale ? 'var(--color-accent-text)' : undefined,
                  }}
                >
                  <span>{getLanguageName(locale)}</span>
                  <span className="font-mono text-[10px] opacity-60">{locale}</span>
                  {locale === defaultLocale && <span className="text-[9px] text-muted">{tl.defaultBadgeParen}</span>}
                </div>
              ))}
            </div>

            {/* Rows */}
            <div className="pr-6">
              {rows.map((row) => {
                const platformBadge = getPlatformBadge(row.layer.ownerFormat)
                const mode = effectiveLocalizationMode(row.layer)

                return (
                  <div
                    key={row.layerId}
                    className="grid gap-3"
                    style={{ gridTemplateColumns }}
                  >
                    {/* Layer column — sticky left on md+ */}
                    <div className="md:sticky md:left-0 z-10 flex h-full flex-col pl-4 bg-panel">
                      <div className="flex min-h-[80px] flex-1 flex-col justify-between rounded-xl border border-border-subtle bg-panel-subtle/60 px-4 py-3 mb-3">
                        <div className="flex items-start gap-3" style={{ paddingLeft: row.depth * 16 }}>
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-sm font-semibold mt-0.5"
                            style={{ color: row.layerType === 'text' ? 'var(--color-accent-text)' : 'var(--color-ink)' }}
                          >
                            {row.layerType === 'text' ? 'T' : row.layerType === 'phone' ? '📱' : '🖼'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onNavigateToLayer(row)}
                              className="truncate font-medium text-ink text-sm hover:text-accent-text transition text-left w-full"
                              title={tl.goToLayerTitle}
                            >
                              {row.layerName}
                            </button>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[10px] uppercase tracking-[0.14em] text-muted">
                                {t.properties.layerTypes[row.layerType] ?? row.layerType}
                              </span>
                              {platformBadge && (
                                <span
                                  className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${
                                    platformBadge.platform === 'ios'
                                      ? 'border-[#0284c7]/30 bg-[#0284c7]/10 text-[#0369a1] dark:border-[#5ac8fa]/40 dark:bg-[#5ac8fa]/12 dark:text-[#5ac8fa]'
                                      : 'border-[#65a30d]/30 bg-[#65a30d]/10 text-[#3f6212] dark:border-[#a4c639]/40 dark:bg-[#a4c639]/12 dark:text-[#a4c639]'
                                  }`}
                                >
                                  {formatMessage(tl.platformOnly, { platform: platformBadge.label })}
                                </span>
                              )}
                              {mode === 'skip' && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded border border-danger/30 bg-danger/10 text-danger">
                                  {tl.badgeSkip}
                                </span>
                              )}
                              {mode === 'manual' && row.layerType === 'text' && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded border border-warning/30 bg-warning/10 text-warning">
                                  {tl.badgeManual}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Mode selector */}
                        <ModeSelector
                          layer={row.layer}
                          onUpdate={(newMode) => onModeUpdate(row, newMode)}
                        />
                      </div>
                    </div>

                    {/* Locale cells */}
                    {locales.map((locale) => {
                      if (row.layerType === 'text') {
                        return (
                          <TextOverrideCell
                            key={`${row.layerId}-${locale}`}
                            row={row}
                            locale={locale}
                            defaultLocale={defaultLocale}
                            activeLocale={activeLocale}
                            backgroundPreview={backgroundPreview}
                            cellStatus={cellStatus.get(cellKey(row.layerId, locale)) ?? 'idle'}
                            cellError={cellError.get(cellKey(row.layerId, locale))}
                            previewOverride={previewOverrides.get(cellKey(row.layerId, locale))}
                            formattingLostByAi={lostFormattingCells.has(cellKey(row.layerId, locale))}
                            toolbarSlot={toolbarSlotEl}
                            onEditingChange={(editing) =>
                              setEditingTextCell(editing ? { layerId: row.layerId, layerName: row.layerName, locale, slideGroupId: row.slideGroupId } : null)
                            }
                            updateBaseLayer={updateLayerInSlideGroup}
                            setLocaleContent={setLocaleContent}
                            clearLocaleContent={clearLocaleContent}
                            onAiTranslate={() => onSingleAiTranslate(row, locale)}
                          />
                        )
                      }
                      return (
                        <ImageOverrideCell
                          key={`${row.layerId}-${locale}`}
                          row={row}
                          locale={locale}
                          defaultLocale={defaultLocale}
                          activeLocale={activeLocale}
                          getAsset={getAsset}
                          onUpload={() => openUploadPicker({
                            slideGroupId: row.slideGroupId,
                            layerId: row.layerId,
                            locale,
                            layerType: row.layerType === 'phone' ? 'phone' : 'image',
                          })}
                          onClear={() => clearLocaleContent(row.slideGroupId, row.layerId, locale)}
                        />
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
