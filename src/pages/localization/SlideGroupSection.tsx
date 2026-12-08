/**
 * [INPUT]: depends on react useMemo/Fragment, domain types, effectiveLocalizationMode/getLanguageName, ChevronDownIcon/LayerTypeIcon from @/components/ui/StudioIcons, ModeSelector, TextOverrideCell, ImageOverrideCell, helpers, types, and useStudioLocale/formatMessage/splitMessageTemplate from @/i18n
 * [OUTPUT]: exports SlideGroupSection collapsible slide group localization matrix with slide index badge, aspect-matched slide preview thumbnail, geometric layer icons, and aligned grid rows localized across EN/ZH/JA/KO
 * [POS]: per-slide-group table section within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment, useMemo } from 'react'
import type { BrandColor, Layer, LocaleLayerPatch, LocalizationMode, SlideGroup } from '@/types'
import { effectiveLocalizationMode, getLanguageName } from '@/utils/locale'
import { formatMessage, splitMessageTemplate, useStudioLocale } from '@/i18n'
import { ChevronDownIcon, LayerTypeIcon } from '@/components/ui/StudioIcons'
import { ModeSelector } from './ModeSelector'
import { TextOverrideCell } from './TextOverrideCell'
import { ImageOverrideCell } from './ImageOverrideCell'
import { isOverrideComplete, isRenderableImageSrc, getPlatformBadge, getSlideBackgroundPreview } from './helpers'
import type { CellKey, CellStatus, LocalizableRow } from './types'
import { cellKey } from './types'

export interface SlideGroupSectionProps {
  slideGroup: SlideGroup
  slideIndex?: number
  thumbnailDataUrl?: string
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

const SLIDE_PREVIEW_HEIGHT = 44
const SLIDE_PREVIEW_MIN_WIDTH = 28
const SLIDE_PREVIEW_MAX_WIDTH = 56

export function SlideGroupSection({
  slideGroup,
  slideIndex,
  thumbnailDataUrl,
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
  const safeThumb = isRenderableImageSrc(thumbnailDataUrl) ? thumbnailDataUrl : undefined
  const aspectRatio = slideGroup.slideHeight > 0 ? slideGroup.slideWidth / slideGroup.slideHeight : 1
  const previewWidth = Math.max(
    SLIDE_PREVIEW_MIN_WIDTH,
    Math.min(SLIDE_PREVIEW_MAX_WIDTH, Math.round(SLIDE_PREVIEW_HEIGHT * aspectRatio)),
  )

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border bg-panel shadow-[var(--shadow-island)]"
    >
      {/* Section header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-panel-hover sm:px-6 sm:py-4"
      >
        <div className="flex min-w-0 items-center gap-3">
          <ChevronDownIcon
            size={15}
            className={`text-muted transition-transform duration-150 ${collapsed ? '-rotate-90' : ''}`}
          />
          {slideIndex !== undefined && (
            <span className="shrink-0 rounded-md border border-border-subtle bg-panel-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted">
              {String(slideIndex).padStart(2, '0')}
            </span>
          )}
          <div
            className="relative h-11 shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface"
            style={{
              width: `${previewWidth}px`,
              ...(safeThumb ? {} : backgroundPreview.style),
            }}
            aria-hidden="true"
          >
            {safeThumb ? (
              <img src={safeThumb} alt="" className="h-full w-full object-cover" />
            ) : (
              backgroundPreview.overlayColor && (backgroundPreview.overlayOpacity ?? 0) > 0 && (
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundColor: backgroundPreview.overlayColor,
                    opacity: backgroundPreview.overlayOpacity,
                  }}
                />
              )
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold tracking-tight text-ink">
              {slideGroup.name}
            </div>
            <div className="mt-0.5 text-xs text-muted">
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
        <div className="shrink-0 whitespace-nowrap rounded-full border border-border-subtle bg-panel-subtle px-2.5 py-1 font-mono text-[11px] text-muted">
          {slideGroup.slideWidth} × {slideGroup.slideHeight}
        </div>
      </button>

      {!collapsed && (
        <div
          className="overflow-x-auto border-t border-border-subtle py-4 pr-4"
          ref={scrollContainerRef}
          onScroll={(e) => onHorizontalScroll(e.currentTarget.scrollLeft)}
        >
          <div className="w-max">
            {/* Column headers */}
            <div
              className="grid gap-3 pb-2.5 pr-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              style={{ gridTemplateColumns }}
            >
              <div className="z-10 bg-panel py-1.5 pl-4 pr-3 md:sticky md:left-0">{tl.layerColumn}</div>
              {locales.map((locale) => {
                const isActive = locale === activeLocale
                return (
                  <div
                    key={locale}
                    className={`flex items-center gap-1.5 px-3 py-1.5 ${isActive ? 'text-ink' : 'text-muted'}`}
                  >
                    {isActive && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    )}
                    <span className="truncate">{getLanguageName(locale)}</span>
                    <span className="font-mono text-[10px] opacity-60">{locale}</span>
                    {locale === defaultLocale && (
                      <span className="text-[10px] font-normal normal-case tracking-normal text-muted">
                        {tl.defaultBadgeParen}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Rows */}
            <div className="space-y-3 pr-6">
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
                    <div className="z-10 flex h-full flex-col bg-panel pl-4 md:sticky md:left-0">
                      <div className="flex min-h-[88px] flex-1 flex-col justify-between rounded-xl border border-border-subtle bg-panel-subtle/60 px-3.5 py-3">
                        <div className="flex items-start gap-2.5" style={{ paddingLeft: row.depth * 14 }}>
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-panel ${
                              row.layerType === 'text' ? 'text-accent-text' : 'text-ink-secondary'
                            }`}
                          >
                            <LayerTypeIcon type={row.layerType} size={15} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onNavigateToLayer(row)}
                              className="w-full truncate text-left text-sm font-medium text-ink transition hover:text-accent-text"
                              title={tl.goToLayerTitle}
                            >
                              {row.layerName}
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
                                {t.properties.layerTypes[row.layerType] ?? row.layerType}
                              </span>
                              {platformBadge && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[9px] font-medium ${
                                    platformBadge.platform === 'ios'
                                      ? 'border-[#0284c7]/30 bg-[#0284c7]/10 text-[#0369a1] dark:border-[#5ac8fa]/40 dark:bg-[#5ac8fa]/12 dark:text-[#5ac8fa]'
                                      : 'border-[#65a30d]/30 bg-[#65a30d]/10 text-[#3f6212] dark:border-[#a4c639]/40 dark:bg-[#a4c639]/12 dark:text-[#a4c639]'
                                  }`}
                                >
                                  {formatMessage(tl.platformOnly, { platform: platformBadge.label })}
                                </span>
                              )}
                              {mode === 'skip' && (
                                <span className="rounded border border-danger/30 bg-danger/10 px-1.5 py-0.5 text-[9px] text-danger">
                                  {tl.badgeSkip}
                                </span>
                              )}
                              {mode === 'manual' && row.layerType === 'text' && (
                                <span className="rounded border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[9px] text-warning">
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
