/**
 * [INPUT]: depends on react, ModalShell from @/components/ui/ModalShell, isHeicFile from @/tools, qualityToPngColorCount from @/tools/pngEncoder, trackFunnelEvent from @/utils/telemetry, BeforeAfterSlider from ./BeforeAfterSlider, ComplianceBadgeBar from ../ComplianceBadgeBar, buildCompressComplianceBadges from ../complianceBadges, mergeCompressDraftWithPreset from ../presetDraftMerge, p1ToolsLocale from ../locales/p1ToolsLocale, canvasUtils, draftStorage, i18n, themeTokens, uiPrimitives, useDebouncedValue, useToolDraft, and workspace types
 * [OUTPUT]: exports ExifPrivacyBanner, CompressPreviewModal, CompressQuickTool, testable status/banner/result/max-edge presentation helpers & subcomponents supporting lossless/quantized PNG quality slider and target-KB binary-search compression, live target-KB compliance badges, preset-priority draft restoration, Max Edge presets + custom px input + live dimension summary, auto-trim margins toggle + proactive detection banner, bloat/already-optimal WebP suggestion banner with single-image live probe, container-query responsive item cards, HEIC/EXIF ingestion & inspector banner, interactive Before/After split slider with resolution/trim/kept-original wiring, clipboard copy, trust microcopy, telemetry, draft auto-save, and ZIP download
 * [POS]: local batch image compressor, target-KB optimizer, and EXIF stripper panel inside src/workspace/tools; delegates encoding to injected engines.compress
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ModalShell } from '@/components/ui/ModalShell'
import { isHeicFile } from '@/tools'
import { qualityToPngColorCount } from '@/tools/pngEncoder'
import { trackFunnelEvent } from '@/utils/telemetry'
import {
  copyImageToClipboard, createDemoImageInput, formatBytes, loadHtmlImage,
  readFileAsImageInput, triggerBlobDownload, type DemoVariant,
} from '../canvasUtils'
import { ComplianceBadgeBar } from '../ComplianceBadgeBar'
import { buildCompressComplianceBadges } from '../complianceBadges'
import { deserializeDraftImages, type WorkspaceToolDraft } from '../draftStorage'
import { getWorkspaceStrings } from '../i18n'
import { getP1ToolsStrings } from '../locales/p1ToolsLocale'
import { mergeCompressDraftWithPreset } from '../presetDraftMerge'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type {
  WorkspaceCompressItem, WorkspaceCompressOptions, WorkspaceEngines, WorkspaceExifSummary, WorkspaceImageFormat,
  WorkspaceImageInput, WorkspaceLocale, WorkspaceTheme, WorkspaceToolPanelProps,
} from '../types'
import { DraftStatusBar, DropZone, PreviewBusyOverlay, SegmentedControl, SliderField } from '../uiPrimitives'
import { useDebouncedValue } from '../useDebouncedValue'
import { useToolDraft } from '../useToolDraft'
import { BeforeAfterSlider } from './BeforeAfterSlider'

type CompressMode = 'quality' | 'target-kb'

interface CompressDraftSettings {
  format: WorkspaceImageFormat
  qualityPercent: number
  maxWidthKey: string
  customMaxEdgePx: number
  trimMargins: boolean
  compressMode: CompressMode
  targetKb: number
  preserveOriginalDimensions: boolean
}

const MAX_EDGE_OPTIONS = [
  { value: '0', label: 'Original' },
  { value: '1920', label: '1920px' },
  { value: '1280', label: '1280px' },
  { value: '800', label: '800px' },
  { value: 'custom', label: 'Custom' },
] as const

const TARGET_KB_PRESETS = [
  { value: 50, label: '50 KB' },
  { value: 100, label: '100 KB' },
  { value: 200, label: '200 KB' },
  { value: 500, label: '500 KB' },
  { value: 1024, label: '1 MB' },
] as const

function clampTargetKb(raw: number): number {
  if (!Number.isFinite(raw)) return 200
  return Math.max(10, Math.min(10240, Math.round(raw)))
}

// eslint-disable-next-line react-refresh/only-export-components
export function clampMaxEdgePx(raw: number): number {
  if (!Number.isFinite(raw)) return 1200
  return Math.max(64, Math.min(8192, Math.round(raw)))
}

// eslint-disable-next-line react-refresh/only-export-components
export function resolveEffectiveMaxEdge(maxWidthKey: string, customMaxEdgePx: number): number | undefined {
  if (maxWidthKey === 'custom') return clampMaxEdgePx(customMaxEdgePx)
  const parsed = Number(maxWidthKey)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

// eslint-disable-next-line react-refresh/only-export-components
export function isAbortError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'name' in err &&
      (err as { name?: unknown }).name === 'AbortError',
  )
}

export interface CancellableCompressRunResult {
  items?: WorkspaceCompressItem[]
  errorMessage?: string
  aborted: boolean
}

// eslint-disable-next-line react-refresh/only-export-components
export async function runCancellableCompress(
  compress: WorkspaceEngines['compress'],
  images: WorkspaceImageInput[],
  options: Omit<WorkspaceCompressOptions, 'signal'>,
  signal: AbortSignal | undefined,
  fallbackError: string,
): Promise<CancellableCompressRunResult> {
  try {
    const items = await compress(images, signal ? { ...options, signal } : options)
    if (signal?.aborted) return { aborted: true }
    return { items, aborted: false }
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return { aborted: true }
    }
    return {
      aborted: false,
      errorMessage: err instanceof Error && err.message ? err.message : fallbackError,
    }
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function shouldRunWebpEstimateProbe(params: {
  format: WorkspaceImageFormat
  isBusy: boolean
  images: ReadonlyArray<WorkspaceImageInput>
  results: ReadonlyArray<WorkspaceCompressItem>
}): boolean {
  const { format, isBusy, images, results } = params
  if (isBusy || format === 'image/webp') return false
  if (images.length !== 1 || results.length !== 1) return false
  const singleImage = images[0]
  const singleResult = results[0]
  if (singleResult.id !== singleImage.id) return false
  return Boolean(singleResult.keptOriginal || singleResult.outputBytes > singleResult.originalBytes)
}

export interface CompressHeaderPillView {
  text: string
  variant: 'positive' | 'warning'
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildCompressHeaderPill(
  results: ReadonlyArray<WorkspaceCompressItem>,
  locale: WorkspaceLocale,
): CompressHeaderPillView | null {
  if (results.length === 0) return null
  const s = getWorkspaceStrings(locale)
  if (results.every((item) => item.keptOriginal === true)) {
    return { text: s.compress.keptOriginalTotal, variant: 'positive' }
  }
  const totalOriginal = results.reduce((acc, item) => acc + item.originalBytes, 0)
  const totalOutput = results.reduce((acc, item) => acc + item.outputBytes, 0)
  const totalSavedPct =
    totalOriginal > 0 ? Math.round(((totalOriginal - totalOutput) / totalOriginal) * 100) : 0
  if (totalSavedPct >= 0) {
    return { text: `${s.compress.totalSaved}: -${totalSavedPct}%`, variant: 'positive' }
  }
  return { text: `${s.compress.totalLarger}: +${Math.abs(totalSavedPct)}%`, variant: 'warning' }
}

// eslint-disable-next-line react-refresh/only-export-components
export function getPngQualityModeTag(qualityPercent: number, locale: WorkspaceLocale): string {
  const p1 = getP1ToolsStrings(locale)
  if (qualityPercent >= 100) return p1.compress.pngLosslessTag
  return p1.compress.pngQuantizedTag(qualityToPngColorCount(qualityPercent / 100))
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildCompressDimensionSummary(
  item: Pick<WorkspaceCompressItem, 'width' | 'height' | 'originalWidth' | 'originalHeight'>,
  locale: WorkspaceLocale,
): string {
  const p1 = getP1ToolsStrings(locale)
  const origW = item.originalWidth ?? item.width
  const origH = item.originalHeight ?? item.height
  const retainedPct = Math.round(((item.width * item.height) / Math.max(1, origW * origH)) * 100)
  return p1.compress.dimensionSummary(origW, origH, item.width, item.height, retainedPct)
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildWebpSuggestionMessage(params: {
  locale: WorkspaceLocale
  results: ReadonlyArray<WorkspaceCompressItem>
  probeBytes?: number | null
}): string {
  const { locale, results, probeBytes } = params
  const p1 = getP1ToolsStrings(locale)
  if (results.length === 1 && typeof probeBytes === 'number' && Number.isFinite(probeBytes)) {
    const single = results[0]
    if (probeBytes > 0 && probeBytes < single.originalBytes) {
      const savePct = Math.round(((single.originalBytes - probeBytes) / single.originalBytes) * 100)
      return p1.compress.largerHintWithEstimate(formatBytes(probeBytes), savePct)
    }
  }
  return p1.compress.largerHintGeneric
}

async function createRasterCompressDemoInput(variant: DemoVariant, filename: string): Promise<WorkspaceImageInput> {
  const base = createDemoImageInput(variant, filename)
  if (typeof document === 'undefined') return base
  try {
    const img = await loadHtmlImage(base.dataUrl)
    const canvas = document.createElement('canvas')
    canvas.width = base.width
    canvas.height = base.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return base
    ctx.drawImage(img, 0, 0, base.width, base.height)
    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!pngBlob) return base
    const pngFile = new File([pngBlob], filename, { type: 'image/png' })
    const loaded = await readFileAsImageInput(pngFile, filename)
    return { ...loaded, isDemo: true }
  } catch {
    return base
  }
}

function formatExposureSummary(exif: WorkspaceExifSummary): string | null {
  const parts = [exif.exposureTime, exif.fNumber, exif.iso !== undefined ? `ISO ${exif.iso}` : undefined].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}

function formatCameraSummary(exif: WorkspaceExifSummary): string | null {
  const parts = [exif.make, exif.model].filter((part): part is string => Boolean(part && part.trim()))
  return parts.length > 0 ? parts.join(' ') : null
}

export interface ExifPrivacyBannerProps {
  items: Array<{ id: string; name: string; exif?: WorkspaceExifSummary }>
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  defaultExpanded?: boolean
}

export function ExifPrivacyBanner({ items, locale, theme, defaultExpanded = false }: ExifPrivacyBannerProps) {
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded)

  const exifItems = items.filter((item): item is { id: string; name: string; exif: WorkspaceExifSummary } =>
    Boolean(item.exif?.hasExif),
  )
  if (exifItems.length === 0) return null

  const totalTags = exifItems.reduce((sum, item) => sum + Math.max(1, item.exif.tagCount), 0)
  const hasGps = exifItems.some((item) => Boolean(item.exif.gps))
  const bannerLabel = hasGps ? p1.compress.exifBannerWithGps(totalTags) : p1.compress.exifBannerNoGps(totalTags)

  return (
    <div
      data-testid="compress-exif-banner"
      className={`mb-3 rounded-xl border p-3 ${
        theme === 'dark' ? 'border-warning/40 bg-warning/10 text-zinc-100' : 'border-warning/35 bg-warning/[0.08] text-zinc-900'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span aria-hidden="true" className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-warning text-[10px] font-bold text-zinc-950">
            !
          </span>
          <p className="text-xs font-semibold leading-snug text-warning">{bannerLabel}</p>
        </div>
        <button
          type="button"
          data-testid="compress-exif-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className={`min-h-7 shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
        >
          {expanded ? p1.compress.exifHide : p1.compress.exifInspect}
        </button>
      </div>

      {expanded && (
        <div data-testid="compress-exif-details" className="mt-2.5 space-y-2 border-t border-warning/25 pt-2.5 text-[11px]">
          {exifItems.map((entry) => {
            const camera = formatCameraSummary(entry.exif)
            const exposure = formatExposureSummary(entry.exif)
            return (
              <div key={entry.id} className={`rounded-lg border p-2.5 ${tokens.card}`}>
                <p className={`truncate font-semibold ${tokens.text}`}>{entry.name}</p>
                <dl className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {entry.exif.gps && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifGpsLabel}:</dt>
                      <dd className="font-mono font-semibold text-warning tabular-nums">
                        {entry.exif.gps.latitude.toFixed(5)}, {entry.exif.gps.longitude.toFixed(5)}
                      </dd>
                    </div>
                  )}
                  {camera && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifCameraLabel}:</dt>
                      <dd className={`truncate font-medium ${tokens.text}`}>{camera}</dd>
                    </div>
                  )}
                  {entry.exif.dateTimeOriginal && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifDateLabel}:</dt>
                      <dd className={`font-mono tabular-nums ${tokens.text}`}>{entry.exif.dateTimeOriginal}</dd>
                    </div>
                  )}
                  {exposure && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifExposureLabel}:</dt>
                      <dd className={`font-mono tabular-nums ${tokens.text}`}>{exposure}</dd>
                    </div>
                  )}
                  {entry.exif.software && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifSoftwareLabel}:</dt>
                      <dd className={`truncate ${tokens.text}`}>{entry.exif.software}</dd>
                    </div>
                  )}
                  {entry.exif.orientation !== undefined && (
                    <div className="flex gap-1.5">
                      <dt className={`shrink-0 font-medium ${tokens.textSubtle}`}>{p1.compress.exifOrientationLabel}:</dt>
                      <dd className={`font-mono tabular-nums ${tokens.text}`}>#{entry.exif.orientation}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )
          })}
          <p className={`text-[11px] font-medium ${tokens.textMuted}`}>{p1.compress.exifStripGuarantee}</p>
        </div>
      )}
    </div>
  )
}

export interface CompressPreviewModalProps {
  item: WorkspaceCompressItem
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  onClose: () => void
  onDownload: (item: WorkspaceCompressItem) => void
  onCopy?: (item: WorkspaceCompressItem) => void
  copied?: boolean
}

export function CompressPreviewModal({
  item, theme, locale, onClose, onDownload, onCopy, copied = false,
}: CompressPreviewModalProps) {
  const s = getWorkspaceStrings(locale)
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const pct = Math.round(item.savedRatio * 100)
  const origW = item.originalWidth ?? item.width
  const origH = item.originalHeight ?? item.height
  const dimsChanged = origW !== item.width || origH !== item.height
  const deltaLabel = item.keptOriginal
    ? p1.compress.keptOriginalBadge
    : pct >= 0
      ? `-${pct}%`
      : `+${Math.abs(pct)}%`

  const header = (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className={`truncate text-sm font-bold ${tokens.text}`}>{item.filename}</p>
        <p className={`text-xs tabular-nums ${tokens.textSubtle}`}>
          {dimsChanged ? `${origW}×${origH} → ${item.width}×${item.height}` : `${item.width} × ${item.height}`} · {formatBytes(item.originalBytes)} → {formatBytes(item.outputBytes)} ({deltaLabel})
        </p>
      </div>
      <button
        type="button"
        data-testid="compress-preview-close"
        aria-label={s.common.closePreview}
        onClick={onClose}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
      >
        ×
      </button>
    </div>
  )

  return (
    <ModalShell
      open
      onClose={onClose}
      title={item.filename}
      header={header}
      showCloseButton={false}
      maxWidth="max-w-4xl"
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-3 sm:p-4 backdrop-blur-xs"
      backdropStyle={{}}
      panelClassName={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border p-3.5 sm:p-4 shadow-2xl ${tokens.card}`}
      panelStyle={{}}
    >
      <div data-testid="compress-preview-modal" className="flex flex-1 flex-col overflow-y-auto">
        <BeforeAfterSlider
          originalSrc={item.originalDataUrl ?? item.dataUrl}
          compressedSrc={item.dataUrl}
          originalBytes={item.originalBytes}
          outputBytes={item.outputBytes}
          filename={item.filename}
          width={item.width}
          height={item.height}
          originalWidth={item.originalWidth}
          originalHeight={item.originalHeight}
          keptOriginal={item.keptOriginal}
          trimmedOriginalSrc={item.trimmedOriginalDataUrl}
          isTrimmed={item.trimmed}
          locale={locale}
          theme={theme}
          copied={copied}
          onCopy={onCopy ? () => onCopy(item) : undefined}
          onDownload={() => onDownload(item)}
        />
      </div>
    </ModalShell>
  )
}

export interface CompressHeaderStatusPillProps {
  results: ReadonlyArray<WorkspaceCompressItem>
  locale: WorkspaceLocale
  theme: WorkspaceTheme
}

export function CompressHeaderStatusPill({ results, locale, theme }: CompressHeaderStatusPillProps) {
  const pill = buildCompressHeaderPill(results, locale)
  if (!pill) return null
  const tokens = getWorkspaceThemeTokens(theme)
  return (
    <span
      data-testid="compress-total-badge"
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
        pill.variant === 'positive' ? tokens.privacyBadge : tokens.badgeWarning
      }`}
    >
      {pill.text}
    </span>
  )
}

export interface CompressSuggestionBannersProps {
  results: ReadonlyArray<WorkspaceCompressItem>
  format: WorkspaceImageFormat
  trimMargins: boolean
  webpProbeBytes?: number | null
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onSwitchToWebp: () => void
  onEnableTrimMargins: () => void
}

export function CompressSuggestionBanners({
  results,
  format,
  trimMargins,
  webpProbeBytes = null,
  locale,
  theme,
  onSwitchToWebp,
  onEnableTrimMargins,
}: CompressSuggestionBannersProps) {
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)

  const significantMarginItems = !trimMargins
    ? results.filter((item) => item.hasSignificantMargins === true)
    : []
  const maxMarginRatio = significantMarginItems.reduce(
    (max, item) => Math.max(max, item.marginAreaRatio ?? 0),
    0,
  )
  const showTrimBanner = significantMarginItems.length > 0
  const showWebpBanner =
    format !== 'image/webp' &&
    results.length > 0 &&
    results.some((item) => item.keptOriginal || item.outputBytes > item.originalBytes)

  if (!showTrimBanner && !showWebpBanner) return null

  return (
    <>
      {showTrimBanner && (
        <div
          data-testid="compress-trim-suggest-banner"
          className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
            theme === 'dark' ? 'border-accent/40 bg-accent/10 text-zinc-100' : 'border-accent/30 bg-accent-soft/70 text-zinc-900'
          }`}
        >
          <p className={`min-w-0 flex-1 leading-snug font-medium ${tokens.text}`}>
            {p1.compress.trimMarginsDetectedNotice(Math.round(maxMarginRatio * 100))}
          </p>
          <button
            type="button"
            data-testid="compress-trim-enable-btn"
            onClick={onEnableTrimMargins}
            className={`min-h-7 shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
          >
            {p1.compress.trimMarginsEnableAction}
          </button>
        </div>
      )}

      {showWebpBanner && (
        <div
          data-testid="compress-webp-suggest-banner"
          className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
            theme === 'dark' ? 'border-warning/40 bg-warning/10 text-zinc-100' : 'border-warning/35 bg-warning/[0.08] text-zinc-900'
          }`}
        >
          <p className="min-w-0 flex-1 leading-snug font-medium text-warning">
            {buildWebpSuggestionMessage({ locale, results, probeBytes: webpProbeBytes })}
          </p>
          <button
            type="button"
            data-testid="compress-switch-webp-btn"
            onClick={onSwitchToWebp}
            className={`min-h-7 shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
          >
            {p1.compress.switchToWebpAction}
          </button>
        </div>
      )}
    </>
  )
}

export interface CompressPngTargetFallbackNoticeProps {
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onSwitchToWebp: () => void
}

export function CompressPngTargetFallbackNotice({
  locale,
  theme,
  onSwitchToWebp,
}: CompressPngTargetFallbackNoticeProps) {
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  return (
    <div
      data-testid="compress-png-target-fallback-note"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-[11px] ${
        theme === 'dark' ? 'border-warning/40 bg-warning/10 text-zinc-100' : 'border-warning/35 bg-warning/[0.08] text-zinc-900'
      }`}
    >
      <p className="min-w-0 flex-1 leading-snug text-warning">{p1.compress.pngTargetFallbackNote}</p>
      <button
        type="button"
        data-testid="compress-png-target-webp-btn"
        onClick={onSwitchToWebp}
        className={`min-h-7 shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
      >
        {p1.compress.switchToWebpAction}
      </button>
    </div>
  )
}

export interface CompressMaxEdgeControlProps {
  maxWidthKey: string
  customMaxEdgePx: number
  primaryResult?: WorkspaceCompressItem | null
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onMaxWidthKeyChange: (nextKey: string) => void
  onCustomMaxEdgeChange: (nextPx: number) => void
}

export function CompressMaxEdgeControl({
  maxWidthKey,
  customMaxEdgePx,
  primaryResult = null,
  locale,
  theme,
  onMaxWidthKeyChange,
  onCustomMaxEdgeChange,
}: CompressMaxEdgeControlProps) {
  const s = getWorkspaceStrings(locale)
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)

  return (
    <div className="space-y-2">
      <SegmentedControl
        theme={theme}
        label={s.compress.maxWidthLabel}
        value={maxWidthKey}
        options={MAX_EDGE_OPTIONS.map((opt) => ({
          value: opt.value,
          label:
            opt.value === '0'
              ? s.compress.keepOriginalWidth
              : opt.value === 'custom'
                ? p1.compress.maxEdgeCustomLabel
                : opt.label,
        }))}
        onChange={onMaxWidthKeyChange}
      />
      {maxWidthKey === 'custom' && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            data-testid="compress-custom-max-edge"
            aria-label={p1.compress.maxEdgeInputAria}
            min={64}
            max={8192}
            step={10}
            value={customMaxEdgePx}
            onChange={(e) => onCustomMaxEdgeChange(clampMaxEdgePx(Number(e.target.value)))}
            className={`h-9 w-full rounded-lg border px-3 text-xs font-semibold tabular-nums ${tokens.input}`}
          />
          <span className={`shrink-0 text-xs font-semibold ${tokens.textMuted}`}>px</span>
        </div>
      )}
      {primaryResult && (
        <p
          data-testid="compress-dimension-summary"
          className={`text-[11px] font-medium tabular-nums ${tokens.textSubtle}`}
        >
          {buildCompressDimensionSummary(primaryResult, locale)}
        </p>
      )}
    </div>
  )
}

export interface CompressResultListProps {
  results: ReadonlyArray<WorkspaceCompressItem>
  compressMode: CompressMode
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onPreview: (id: string) => void
  onDownload: (item: WorkspaceCompressItem) => void
  onRemove: (id: string) => void
}

export function CompressResultList({
  results,
  compressMode,
  locale,
  theme,
  onPreview,
  onDownload,
  onRemove,
}: CompressResultListProps) {
  const s = getWorkspaceStrings(locale)
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)

  return (
    <>
      <p className={`mb-2 text-[11px] ${tokens.textSubtle}`}>{s.compress.clickToPreview}</p>
      <ul className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
        {results.map((item, idx) => {
          const pct = Math.round(item.savedRatio * 100)
          const origW = item.originalWidth ?? item.width
          const origH = item.originalHeight ?? item.height
          const dimsChanged = origW !== item.width || origH !== item.height
          const dimsText = dimsChanged
            ? `${origW}×${origH} → ${item.width}×${item.height}`
            : `${item.width}×${item.height}`

          return (
            <li
              key={item.id}
              data-testid={`compress-item-${idx}`}
              className={`@container flex flex-col gap-2.5 rounded-xl border p-2.5 @md:flex-row @md:items-center @md:justify-between ${tokens.card}`}
            >
              <button
                type="button"
                data-testid={`compress-preview-btn-${idx}`}
                title={s.compress.clickToPreview}
                aria-label={`${s.common.inspectPreview}: ${item.filename}`}
                onClick={() => onPreview(item.id)}
                className={`group flex w-full min-w-0 items-center gap-3 rounded-lg text-left @md:w-auto @md:flex-1 ${tokens.focusRing}`}
              >
                <img src={item.dataUrl} alt={item.filename} className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-black/10 transition-transform group-hover:scale-105" />
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-xs font-semibold group-hover:text-accent-text ${tokens.text}`}>{item.filename}</p>
                  <p className={`mt-0.5 text-[11px] leading-snug tabular-nums ${tokens.textSubtle}`}>
                    {formatBytes(item.originalBytes)} → {formatBytes(item.outputBytes)} · {dimsText}
                    {compressMode === 'target-kb' && item.appliedQuality !== undefined
                      ? ` · ${p1.compress.appliedQualityLabel} ${Math.round(item.appliedQuality * 100)}%`
                      : ''}
                  </p>
                </div>
              </button>
              <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-current/10 pt-2 @md:shrink-0 @md:border-t-0 @md:pt-0">
                {item.trimmed && (
                  <span
                    data-testid={`compress-item-trimmed-${idx}`}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tokens.accentChip}`}
                  >
                    {p1.compress.trimmedBadge}
                  </span>
                )}
                {compressMode === 'target-kb' && item.targetBytesMet && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tokens.badgePositive}`}>{p1.compress.targetMetBadge}</span>
                )}
                {item.keptOriginal ? (
                  <span
                    data-testid={`compress-item-status-${idx}`}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tokens.privacyBadge}`}
                  >
                    {p1.compress.keptOriginalBadge}
                  </span>
                ) : item.metadataStripped ? (
                  <span
                    data-testid={`compress-item-status-${idx}`}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tokens.privacyBadge}`}
                  >
                    {p1.compress.metadataStrippedBadge}
                  </span>
                ) : (
                  <span
                    data-testid={`compress-item-status-${idx}`}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${pct >= 0 ? tokens.badgePositive : tokens.badgeWarning}`}
                  >
                    {pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`}
                  </span>
                )}
                <button type="button" data-testid={`compress-compare-btn-${idx}`} onClick={() => onPreview(item.id)} className={`min-h-8 rounded-lg px-2 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.accentChip}`}>
                  {p1.compress.compareAction}
                </button>
                <button type="button" onClick={() => onDownload(item)} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}>
                  {s.common.downloadImage}
                </button>
                <button
                  type="button"
                  data-testid={`compress-remove-${idx}`}
                  title={s.common.remove}
                  aria-label={`${s.common.remove}: ${item.filename}`}
                  onClick={() => onRemove(item.id)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold ${tokens.focusRing} ${tokens.dangerGhost}`}
                >
                  ×
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function CompressQuickTool({ preset, locale, theme, engines }: WorkspaceToolPanelProps) {
  const s = getWorkspaceStrings(locale)
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const targetKbInputId = useId()
  const initialTargetMode = Boolean(preset.targetSizeKb && preset.targetSizeKb > 0)

  const rawInitialFormat: WorkspaceImageFormat = preset.targetFormat ?? 'image/webp'
  const [images, setImages] = useState<WorkspaceImageInput[]>([])
  const [compressMode, setCompressMode] = useState<CompressMode>(initialTargetMode ? 'target-kb' : 'quality')
  const [targetKb, setTargetKb] = useState<number>(() => clampTargetKb(preset.targetSizeKb ?? 200))
  const [preserveOriginalDimensions, setPreserveOriginalDimensions] = useState<boolean>(false)
  const [format, setFormat] = useState<WorkspaceImageFormat>(rawInitialFormat)
  const [qualityPercent, setQualityPercent] = useState<number>(82)
  const [maxWidthKey, setMaxWidthKey] = useState<string>('0')
  const [customMaxEdgePx, setCustomMaxEdgePx] = useState<number>(1200)
  const [trimMargins, setTrimMargins] = useState<boolean>(false)
  const [results, setResults] = useState<WorkspaceCompressItem[]>([])
  const [webpProbe, setWebpProbe] = useState<{ key: string; bytes: number } | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [decodingHeic, setDecodingHeic] = useState(false)
  const [zipping, setZipping] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const draftSettings = useMemo<CompressDraftSettings>(
    () => ({
      format,
      qualityPercent,
      maxWidthKey,
      customMaxEdgePx,
      trimMargins,
      compressMode,
      targetKb,
      preserveOriginalDimensions,
    }),
    [format, qualityPercent, maxWidthKey, customMaxEdgePx, trimMargins, compressMode, targetKb, preserveOriginalDimensions],
  )

  const handleRestoreDraft = (draft: WorkspaceToolDraft<CompressDraftSettings>) => {
    const restored = deserializeDraftImages(draft.images)
    if (restored.length > 0) setImages(restored)
    const patch = mergeCompressDraftWithPreset(draft.settings, preset)
    if (patch.compressMode !== undefined) setCompressMode(patch.compressMode)
    if (patch.targetKb !== undefined) setTargetKb(patch.targetKb)
    if (patch.preserveOriginalDimensions !== undefined) setPreserveOriginalDimensions(patch.preserveOriginalDimensions)
    if (patch.format !== undefined) setFormat(patch.format)
    if (patch.qualityPercent !== undefined) setQualityPercent(patch.qualityPercent)
    if (patch.maxWidthKey !== undefined) setMaxWidthKey(patch.maxWidthKey)
    if (patch.customMaxEdgePx !== undefined) setCustomMaxEdgePx(clampMaxEdgePx(patch.customMaxEdgePx))
    if (patch.trimMargins !== undefined) setTrimMargins(patch.trimMargins)
  }

  const { hasDraft, clearDraft } = useToolDraft<CompressDraftSettings>({
    toolId: 'compress', images, settings: draftSettings, onRestore: handleRestoreDraft,
  })

  useEffect(() => () => {
    if (copyTimerRef.current !== null && typeof window !== 'undefined') window.clearTimeout(copyTimerRef.current)
  }, [])

  const handleClearAll = () => {
    setImages([])
    setResults([])
    setWebpProbe(null)
    setProcessing(false)
    setPreviewId(null)
    setCopiedId(null)
    void clearDraft()
  }

  const debouncedQualityPercent = useDebouncedValue(qualityPercent)
  const debouncedTargetKb = useDebouncedValue(targetKb)
  const debouncedCustomMaxEdgePx = useDebouncedValue(customMaxEdgePx)
  const effectiveMaxEdge = resolveEffectiveMaxEdge(maxWidthKey, debouncedCustomMaxEdgePx)
  const anyExif = images.some((item) => Boolean(item.exif?.hasExif))
  const forceReencode = Boolean(preset.inspectExif) || anyExif
  const hasPendingParams =
    images.length > 0 &&
    ((compressMode === 'target-kb' ? debouncedTargetKb !== targetKb : debouncedQualityPercent !== qualityPercent) ||
      (maxWidthKey === 'custom' && debouncedCustomMaxEdgePx !== customMaxEdgePx))
  const isBusy = (images.length > 0 && processing) || decodingHeic || hasPendingParams

  const handleFiles = useCallback(
    async (files: File[]) => {
      setError(null)
      const hasHeic = files.some((file) => isHeicFile(file))
      if (hasHeic) setDecodingHeic(true)
      try {
        const loaded = await Promise.all(files.map((file) => readFileAsImageInput(file)))
        setImages((prev) => [...prev, ...loaded])
        trackFunnelEvent('image_loaded', { tool: 'compress', count: loaded.length, hasHeic, hasExif: loaded.some((item) => Boolean(item.exif?.hasExif)) })
      } catch {
        setError(s.common.decodeError)
      } finally {
        if (hasHeic) setDecodingHeic(false)
      }
    },
    [s.common.decodeError],
  )

  const handleLoadDemo = async () => {
    setError(null)
    const [first, second] = await Promise.all([
      createRasterCompressDemoInput('saas', 'landing-hero.png'),
      createRasterCompressDemoInput('photo-1', 'feature-banner.png'),
    ])
    setImages([first, second])
  }

  const handleRemoveById = (id: string) => {
    const remaining = images.filter((item) => item.id !== id)
    setImages(remaining)
    setResults((prev) => prev.filter((item) => item.id !== id))
    if (remaining.length === 0) {
      setProcessing(false)
      setWebpProbe(null)
    }
    if (previewId === id) setPreviewId(null)
  }

  useEffect(() => {
    if (images.length === 0) return
    let cancelled = false
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const run = async () => {
      setProcessing(true)
      setError(null)
      const outcome = await runCancellableCompress(
        engines.compress,
        images,
        {
          format,
          quality: debouncedQualityPercent / 100,
          ...(effectiveMaxEdge ? { maxEdge: effectiveMaxEdge } : {}),
          trimMargins,
          forceReencode,
          ...(compressMode === 'target-kb' ? { targetBytes: debouncedTargetKb * 1024, preserveOriginalDimensions } : {}),
        },
        controller?.signal,
        s.compress.compressError,
      )
      if (cancelled || outcome.aborted) return
      if (outcome.errorMessage) {
        setError(outcome.errorMessage)
      } else if (outcome.items) {
        setResults(outcome.items)
      }
      setProcessing(false)
    }
    void run()
    return () => {
      cancelled = true
      controller?.abort()
    }
  }, [
    images,
    format,
    debouncedQualityPercent,
    effectiveMaxEdge,
    trimMargins,
    forceReencode,
    compressMode,
    debouncedTargetKb,
    preserveOriginalDimensions,
    engines,
    s.compress.compressError,
  ])

  const activeResults = images.length > 0 ? results : []
  const webpFallbackNote =
    format === 'image/webp' && activeResults.some((item) => item.mimeType === 'image/jpeg')
  const showPngTargetFallback =
    compressMode === 'target-kb' &&
    format === 'image/png' &&
    activeResults.some((item) => item.targetBytesMet === false)
  const previewItem = previewId ? activeResults.find((item) => item.id === previewId) ?? null : null
  const downscaledItem = compressMode === 'target-kb' ? activeResults.find((item) => item.autoDownscaled === true) : undefined
  const preservedUnmetItem = compressMode === 'target-kb' && preserveOriginalDimensions ? activeResults.find((item) => item.targetBytesMet === false) : undefined
  const singleImage = images.length === 1 ? images[0] : null
  const singleResult = activeResults.length === 1 ? activeResults[0] : null
  const singleOriginalSrc = singleResult?.originalDataUrl ?? images[0]?.dataUrl ?? singleResult?.dataUrl

  const shouldProbeWebp = shouldRunWebpEstimateProbe({
    format,
    isBusy,
    images,
    results: activeResults,
  })
  const webpProbeKey =
    shouldProbeWebp && singleImage && singleResult
      ? `${singleImage.id}|${singleResult.originalBytes}|${effectiveMaxEdge ?? 0}|${trimMargins ? 1 : 0}|${forceReencode ? 1 : 0}`
      : null

  useEffect(() => {
    if (!shouldProbeWebp || !singleImage || !webpProbeKey) return
    let cancelled = false
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const runProbe = async () => {
      try {
        const probed = await engines.compress([singleImage], {
          format: 'image/webp',
          quality: 0.82,
          ...(effectiveMaxEdge ? { maxEdge: effectiveMaxEdge } : {}),
          ...(trimMargins ? { trimMargins: true } : {}),
          ...(forceReencode ? { forceReencode: true } : {}),
          ...(controller ? { signal: controller.signal } : {}),
        })
        const first = probed[0]
        if (!cancelled && !controller?.signal.aborted && first && first.mimeType !== 'image/jpeg' && first.outputBytes > 0) {
          setWebpProbe({ key: webpProbeKey, bytes: first.outputBytes })
        }
      } catch {
        // Silent background probe: never disrupt UI or toggle processing state.
      }
    }
    void runProbe()
    return () => {
      cancelled = true
      controller?.abort()
    }
  }, [shouldProbeWebp, singleImage, webpProbeKey, engines, effectiveMaxEdge, trimMargins, forceReencode])

  const activeWebpProbeBytes =
    webpProbe && webpProbeKey && webpProbe.key === webpProbeKey ? webpProbe.bytes : null

  const compressComplianceProfile =
    preset.complianceProfile === 'target-50kb' || preset.complianceProfile === 'target-100kb'
      ? preset.complianceProfile
      : null
  const compressCompliance = compressComplianceProfile
    ? buildCompressComplianceBadges({
        profile: compressComplianceProfile,
        locale,
        compressMode,
        targetKb,
        format,
        results: activeResults,
      })
    : null

  const handleDownloadItem = (item: WorkspaceCompressItem) => {
    triggerBlobDownload(item.blob, item.filename)
    trackFunnelEvent('export_completed', { tool: 'compress', mime: item.mimeType, mode: compressMode, count: 1 })
  }

  const handleCopyItem = async (item: WorkspaceCompressItem) => {
    setError(null)
    try {
      await copyImageToClipboard(item.blob, item.dataUrl)
      setCopiedId(item.id)
      trackFunnelEvent('copy_completed', { tool: 'compress', mime: item.mimeType })
      if (copyTimerRef.current !== null && typeof window !== 'undefined') window.clearTimeout(copyTimerRef.current)
      if (typeof window !== 'undefined') {
        copyTimerRef.current = window.setTimeout(() => { setCopiedId(null); copyTimerRef.current = null }, 1500)
      }
    } catch {
      setError(s.common.copyError)
    }
  }

  const handleDownloadAllZip = async () => {
    if (activeResults.length === 0 || zipping) return
    setZipping(true)
    setError(null)
    try {
      const zipBlob = await engines.packZip(activeResults.map((item) => ({ filename: item.filename, blob: item.blob })))
      triggerBlobDownload(zipBlob, `moklu-compressed-${activeResults.length}.zip`)
      trackFunnelEvent('export_completed', { tool: 'compress', mime: 'application/zip', mode: compressMode, count: activeResults.length })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : s.common.zipError)
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: EXIF Inspector, Split Comparison & File List */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <div className={`rounded-2xl border p-3.5 sm:p-4 ${tokens.stage}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold uppercase tracking-wider ${tokens.textMuted}`}>{s.compress.beforeAfter}</span>
              <CompressHeaderStatusPill results={activeResults} locale={locale} theme={theme} />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleLoadDemo} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${tokens.buttonSecondary}`}>
                {s.common.tryDemo}
              </button>
              {images.length > 0 && (
                <button type="button" onClick={handleClearAll} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium ${tokens.focusRing} ${tokens.textMuted} hover:text-danger`}>
                  {s.common.clearAll}
                </button>
              )}
            </div>
          </div>

          {compressComplianceProfile && compressCompliance && (
            <ComplianceBadgeBar
              profile={compressComplianceProfile}
              title={compressCompliance.title}
              badges={compressCompliance.badges}
              locale={locale}
              theme={theme}
              className="mb-3"
            />
          )}

          <ExifPrivacyBanner items={images} locale={locale} theme={theme} defaultExpanded={Boolean(preset.inspectExif)} />

          {preset.inspectExif && images.length === 0 && (
            <div data-testid="compress-exif-intro" className={`mb-3 rounded-xl border px-3 py-2 text-xs ${tokens.privacyBanner}`}>
              {p1.compress.exifRouteIntro}
            </div>
          )}
          {preset.inspectExif && images.length > 0 && !anyExif && (
            <div data-testid="compress-exif-clean" className={`mb-3 rounded-xl border px-3 py-2 text-xs font-medium ${tokens.privacyBanner}`}>
              {p1.compress.exifCleanNotice}
            </div>
          )}

          {(downscaledItem || preservedUnmetItem) && (
            <div
              data-testid="compress-auto-downscale-banner"
              className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                theme === 'dark' ? 'border-warning/40 bg-warning/10 text-zinc-100' : 'border-warning/35 bg-warning/[0.08] text-zinc-900'
              }`}
            >
              <p className="min-w-0 flex-1 leading-snug text-warning">
                {downscaledItem ? p1.compress.autoDownscaleNotice(downscaledItem.width, targetKb) : p1.compress.preserveUnmetNotice(targetKb)}
              </p>
              <button
                type="button"
                data-testid="compress-preserve-dims-toggle"
                onClick={() => setPreserveOriginalDimensions((prev) => !prev)}
                className={`min-h-7 shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tokens.focusRing} ${tokens.buttonSecondary}`}
              >
                {preserveOriginalDimensions ? p1.compress.allowAutoScale : p1.compress.keepOriginalRetry}
              </button>
            </div>
          )}

          <CompressSuggestionBanners
            results={activeResults}
            format={format}
            trimMargins={trimMargins}
            webpProbeBytes={activeWebpProbeBytes}
            locale={locale}
            theme={theme}
            onSwitchToWebp={() => setFormat('image/webp')}
            onEnableTrimMargins={() => setTrimMargins(true)}
          />

          <div aria-busy={isBusy} className="relative">
            {isBusy && <PreviewBusyOverlay theme={theme} label={decodingHeic ? p1.compress.heicDecoding : s.compress.compressing} />}

            {singleResult && singleOriginalSrc && (
              <div className="mb-3">
                <BeforeAfterSlider
                  compact
                  originalSrc={singleOriginalSrc}
                  compressedSrc={singleResult.dataUrl}
                  originalBytes={singleResult.originalBytes}
                  outputBytes={singleResult.outputBytes}
                  filename={singleResult.filename}
                  width={singleResult.width}
                  height={singleResult.height}
                  originalWidth={singleResult.originalWidth}
                  originalHeight={singleResult.originalHeight}
                  keptOriginal={singleResult.keptOriginal}
                  trimmedOriginalSrc={singleResult.trimmedOriginalDataUrl}
                  isTrimmed={singleResult.trimmed}
                  locale={locale}
                  theme={theme}
                  copied={copiedId === singleResult.id}
                  onCopy={() => void handleCopyItem(singleResult)}
                  onDownload={() => handleDownloadItem(singleResult)}
                />
              </div>
            )}

            {activeResults.length > 0 ? (
              <CompressResultList
                results={activeResults}
                compressMode={compressMode}
                locale={locale}
                theme={theme}
                onPreview={setPreviewId}
                onDownload={handleDownloadItem}
                onRemove={handleRemoveById}
              />
            ) : (
              <div className={`flex min-h-[200px] items-center justify-center rounded-xl border p-4 ${tokens.cardMuted}`}>
                <p className={`text-xs ${tokens.textSubtle}`}>{s.common.emptyPreview}</p>
              </div>
            )}
          </div>

          <div className="mt-3">
            <DropZone
              theme={theme}
              compact
              multiple
              title={s.common.dropMultipleTitle}
              hint={s.common.dropHint}
              buttonLabel={s.compress.addImages}
              invalidFileMessage={s.common.invalidFileError}
              onFiles={handleFiles}
            />
            <p data-testid="compress-trust-microcopy" className={`mt-2 text-center text-[11px] ${tokens.textSubtle}`}>
              {s.common.localTrustMicrocopy}
            </p>
          </div>
          {hasDraft && (
            <DraftStatusBar theme={theme} toolId="compress" savedLabel={s.common.draftSaved} clearLabel={s.common.clearDraft} onClear={handleClearAll} />
          )}
        </div>
      </div>

      {/* Right: Compression Mode, Target-KB / Quality, Max Edge & Trim Controls */}
      <div className={`flex flex-col justify-between gap-5 rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${tokens.card}`}>
        <div className="space-y-4">
          <SegmentedControl
            theme={theme}
            label={p1.compress.modeLabel}
            value={compressMode}
            options={[{ value: 'quality', label: p1.compress.modeQuality }, { value: 'target-kb', label: p1.compress.modeTargetKb }]}
            onChange={setCompressMode}
          />
          <SegmentedControl
            theme={theme}
            label={s.common.format}
            value={format}
            options={[{ value: 'image/webp', label: 'WebP' }, { value: 'image/jpeg', label: 'JPEG' }, { value: 'image/png', label: 'PNG' }]}
            onChange={setFormat}
          />
          {webpFallbackNote && (
            <p data-testid="compress-webp-fallback-note" className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${tokens.cardMuted} ${tokens.textMuted}`}>
              {p1.compress.webpFallbackNote}
            </p>
          )}
          {compressMode === 'target-kb' ? (
            <div data-testid="compress-target-kb-controls" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={targetKbInputId} className={`text-xs font-semibold ${tokens.textMuted}`}>{p1.compress.targetKbLabel}</label>
                <span className={`text-xs font-semibold tabular-nums ${tokens.text}`}>{targetKb} KB</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_KB_PRESETS.map((opt) => {
                  const active = targetKb === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`compress-target-preset-${opt.value}`}
                      aria-pressed={active}
                      onClick={() => setTargetKb(opt.value)}
                      className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${tokens.focusRing} ${active ? tokens.pillActive : tokens.pillIdle}`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  id={targetKbInputId}
                  type="number"
                  data-testid="compress-target-kb-input"
                  aria-label={p1.compress.customKbLabel}
                  min={10}
                  max={10240}
                  step={10}
                  value={targetKb}
                  onChange={(e) => setTargetKb(clampTargetKb(Number(e.target.value)))}
                  className={`h-9 w-full rounded-lg border px-3 text-xs font-semibold tabular-nums ${tokens.input}`}
                />
                <span className={`shrink-0 text-xs font-semibold ${tokens.textMuted}`}>KB</span>
              </div>
              {showPngTargetFallback && (
                <CompressPngTargetFallbackNotice
                  locale={locale}
                  theme={theme}
                  onSwitchToWebp={() => setFormat('image/webp')}
                />
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <SliderField theme={theme} label={s.common.quality} value={qualityPercent} min={10} max={100} unit="%" onChange={setQualityPercent} />
              {format === 'image/png' && (
                <div className="flex items-center justify-end">
                  <span
                    data-testid="compress-png-mode-tag"
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      qualityPercent >= 100 ? tokens.privacyBadge : `${tokens.border} ${tokens.accentChip}`
                    }`}
                  >
                    {getPngQualityModeTag(qualityPercent, locale)}
                  </span>
                </div>
              )}
            </div>
          )}

          <CompressMaxEdgeControl
            maxWidthKey={maxWidthKey}
            customMaxEdgePx={customMaxEdgePx}
            primaryResult={activeResults[0] ?? null}
            locale={locale}
            theme={theme}
            onMaxWidthKeyChange={setMaxWidthKey}
            onCustomMaxEdgeChange={setCustomMaxEdgePx}
          />

          <div
            className={`rounded-xl border p-3 ${
              trimMargins ? `${tokens.cardMuted} border-accent/35` : tokens.cardMuted
            }`}
          >
            <label className={`flex cursor-pointer items-start gap-2.5 text-xs font-semibold ${tokens.text}`}>
              <input
                type="checkbox"
                data-testid="compress-trim-margins-toggle"
                checked={trimMargins}
                onChange={(e) => setTrimMargins(e.target.checked)}
                className={`mt-0.5 h-4 w-4 shrink-0 accent-accent ${tokens.focusRing}`}
              />
              <span className="flex flex-col gap-0.5">
                <span>{p1.compress.trimMarginsLabel}</span>
                <span className={`text-[11px] font-normal ${tokens.textSubtle}`}>
                  {p1.compress.trimMarginsHint}
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-2 border-t pt-4 border-current/10">
          {error && <p role="alert" className={`text-xs font-medium ${tokens.errorText}`}>{error}</p>}
          <button
            type="button"
            disabled={activeResults.length === 0 || isBusy || zipping}
            onClick={handleDownloadAllZip}
            className={`inline-flex min-h-9 w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${tokens.focusRing} ${tokens.buttonPrimary}`}
          >
            {zipping ? s.common.downloading : isBusy ? s.compress.compressing : s.common.downloadZip}
          </button>
        </div>
      </div>

      {previewItem && (
        <CompressPreviewModal
          item={previewItem}
          theme={theme}
          locale={locale}
          copied={copiedId === previewItem.id}
          onCopy={(item) => void handleCopyItem(item)}
          onClose={() => setPreviewId(null)}
          onDownload={handleDownloadItem}
        />
      )}
    </div>
  )
}
