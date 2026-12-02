/**
 * [INPUT]: depends on react, isHeicFile from @/tools, trackFunnelEvent from @/utils/telemetry, AnnotateModal from ../AnnotateModal, batchHelpers from ../batchHelpers, canvasUtils from ../canvasUtils, ComplianceBadgeBar from ../ComplianceBadgeBar, buildDiscordEmojiComplianceBadges from ../complianceBadges, draftStorage from ../draftStorage, ExifPrivacyBanner from ../ExifPrivacyBanner, mergeResizeDraftWithPreset from ../presetDraftMerge, useToolDraft from ../useToolDraft, strings from ../i18n, themeTokens from ../themeTokens, UI primitives from ../uiPrimitives, useDebouncedValue from ../useDebouncedValue, ResizePreviewStage from ./ResizePreviewStage, and workspace types from ../types
 * [OUTPUT]: exports ResizePreviewStage (re-export) and ResizeQuickTool for multi-image Resize (preset-locked initial px or scale %), Crop, and non-crop Border & Pad workflows with optional 1-click solid-backdrop removal (transparent PNG), live Discord emoji compliance badges, preset-priority draft restoration, inline AnnotateModal trigger, HEIC decoding progress, EXIF privacy banner, clipboard Copy Image loop, debounced transforms, error-handled ZIP export, and full-batch Studio handoff
 * [POS]: resize, crop, and border-pad panel inside src/workspace/tools; delegates rendering to injected engines.transform
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { isHeicFile } from '@/tools'
import { trackFunnelEvent } from '@/utils/telemetry'
import { AnnotateModal } from '../AnnotateModal'
import { buildBatchStudioHandoff, clampBatchIndex, removeBatchEntry } from '../batchHelpers'
import { createDemoImageInput, readFileAsImageInput, triggerBlobDownload } from '../canvasUtils'
import { ComplianceBadgeBar } from '../ComplianceBadgeBar'
import { buildDiscordEmojiComplianceBadges } from '../complianceBadges'
import { deserializeDraftImages, type WorkspaceToolDraft } from '../draftStorage'
import { ExifPrivacyBanner } from '../ExifPrivacyBanner'
import { getWorkspaceStrings } from '../i18n'
import { mergeResizeDraftWithPreset } from '../presetDraftMerge'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type {
  WorkspaceAspectPreset,
  WorkspaceBlobOutput,
  WorkspaceImageInput,
  WorkspaceToolPanelProps,
  WorkspaceTransformOptions,
} from '../types'
import {
  ColorSwatchRow,
  CopyImageButton,
  DraftStatusBar,
  SegmentedControl,
  SliderField,
  StudioHandoffButton,
} from '../uiPrimitives'
import { useDebouncedValue } from '../useDebouncedValue'
import { useToolDraft } from '../useToolDraft'
import { ResizePreviewStage, type ResizePreviewStageProps } from './ResizePreviewStage'

export { ResizePreviewStage, type ResizePreviewStageProps }

interface ResizeDraftSettings {
  mode: WorkspaceTransformOptions['mode']
  resizeBy: 'pixels' | 'scale'
  scalePercent: number
  aspectRatio: WorkspaceAspectPreset
  widthPx: number
  heightPx: number
  lockAspect: boolean
  borderPx: number
  borderRadius: number
  background: string
  shadow: boolean
  removeSolidBackdrop: boolean
}

const MIN_RESIZE_PX = 16
const MAX_RESIZE_PX = 8192
const SCALE_PRESETS = [25, 50, 75, 150, 200] as const

function clampResizePx(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.max(MIN_RESIZE_PX, Math.min(MAX_RESIZE_PX, Math.round(value)))
}

export function ResizeQuickTool({
  preset,
  locale,
  theme,
  engines,
  onOpenInStudio,
}: WorkspaceToolPanelProps) {
  const s = getWorkspaceStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const widthInputId = useId()
  const heightInputId = useId()

  const hasPresetWidth =
    typeof preset.resizeWidth === 'number' && Number.isFinite(preset.resizeWidth) && preset.resizeWidth > 0
  const hasPresetHeight =
    typeof preset.resizeHeight === 'number' && Number.isFinite(preset.resizeHeight) && preset.resizeHeight > 0
  const initialWidthPx = hasPresetWidth ? clampResizePx(preset.resizeWidth!, 1200) : 1200
  const initialHeightPx = hasPresetHeight ? clampResizePx(preset.resizeHeight!, 1200) : 1200

  const padSwatches = useMemo(
    () => [
      { label: s.swatches.pureWhite, value: '#ffffff' },
      { label: s.swatches.warmCream, value: '#faf7f2' },
      { label: s.swatches.charcoal, value: '#111827' },
      { label: s.swatches.softAurora, value: 'linear-gradient(135deg, #b5b0f2, #e5efff)' },
      { label: s.swatches.peachGlow, value: 'linear-gradient(135deg, #fde68a, #f9a8d4)' },
    ],
    [s.swatches],
  )

  const [images, setImages] = useState<WorkspaceImageInput[]>([])
  const [selectedIndex, setSelectedIndex] = useState<number>(0)
  const [mode, setMode] = useState<WorkspaceTransformOptions['mode']>(preset.resizeMode ?? 'resize')
  const [resizeBy, setResizeBy] = useState<'pixels' | 'scale'>('pixels')
  const [scalePercent, setScalePercent] = useState<number>(50)
  const [aspectRatio, setAspectRatio] = useState<WorkspaceAspectPreset>('1:1')
  const [widthPx, setWidthPx] = useState<number>(initialWidthPx)
  const [heightPx, setHeightPx] = useState<number>(initialHeightPx)
  const [widthDraft, setWidthDraft] = useState<string>(String(initialWidthPx))
  const [heightDraft, setHeightDraft] = useState<string>(String(initialHeightPx))
  const [lockAspect, setLockAspect] = useState<boolean>(true)
  const [borderPx, setBorderPx] = useState<number>(48)
  const [borderRadius, setBorderRadius] = useState<number>(16)
  const [background, setBackground] = useState<string>('#ffffff')
  const [shadow, setShadow] = useState<boolean>(true)
  // Default false even when preset.enableSolidBgRemoval is true so already-transparent PNGs stay untouched.
  const [removeSolidBackdrop, setRemoveSolidBackdrop] = useState<boolean>(false)
  const [outputs, setOutputs] = useState<WorkspaceBlobOutput[]>([])
  const [heicDecoding, setHeicDecoding] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [zipping, setZipping] = useState(false)
  const [annotateOpen, setAnnotateOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const draftSettings = useMemo<ResizeDraftSettings>(
    () => ({
      mode,
      resizeBy,
      scalePercent,
      aspectRatio,
      widthPx,
      heightPx,
      lockAspect,
      borderPx,
      borderRadius,
      background,
      shadow,
      removeSolidBackdrop,
    }),
    [
      mode, resizeBy, scalePercent, aspectRatio, widthPx, heightPx,
      lockAspect, borderPx, borderRadius, background, shadow, removeSolidBackdrop,
    ],
  )

  const handleRestoreDraft = useCallback((draft: WorkspaceToolDraft<ResizeDraftSettings>) => {
    const restored = deserializeDraftImages(draft.images)
    if (restored.length > 0) {
      setImages(restored)
      setSelectedIndex(0)
    }
    const patch = mergeResizeDraftWithPreset(draft.settings, preset)
    if (patch.mode !== undefined) setMode(patch.mode)
    if (patch.resizeBy !== undefined) setResizeBy(patch.resizeBy)
    if (patch.scalePercent !== undefined) setScalePercent(patch.scalePercent)
    if (patch.aspectRatio !== undefined) setAspectRatio(patch.aspectRatio)
    if (patch.widthPx !== undefined) {
      setWidthPx(patch.widthPx)
      setWidthDraft(String(patch.widthPx))
    }
    if (patch.heightPx !== undefined) {
      setHeightPx(patch.heightPx)
      setHeightDraft(String(patch.heightPx))
    }
    if (patch.lockAspect !== undefined) setLockAspect(patch.lockAspect)
    if (patch.borderPx !== undefined) setBorderPx(patch.borderPx)
    if (patch.borderRadius !== undefined) setBorderRadius(patch.borderRadius)
    if (patch.background !== undefined) setBackground(patch.background)
    if (patch.shadow !== undefined) setShadow(patch.shadow)
    if (patch.removeSolidBackdrop !== undefined) setRemoveSolidBackdrop(patch.removeSolidBackdrop)
  }, [preset])

  const { hasDraft, clearDraft } = useToolDraft<ResizeDraftSettings>({
    toolId: 'resize',
    images,
    settings: draftSettings,
    onRestore: handleRestoreDraft,
  })

  const debouncedScalePercent = useDebouncedValue(scalePercent)
  const debouncedWidthPx = useDebouncedValue(widthPx)
  const debouncedHeightPx = useDebouncedValue(heightPx)
  const debouncedBorderPx = useDebouncedValue(borderPx)
  const debouncedBorderRadius = useDebouncedValue(borderRadius)

  const hasPendingParams =
    images.length > 0 &&
    (debouncedScalePercent !== scalePercent ||
      debouncedWidthPx !== widthPx ||
      debouncedHeightPx !== heightPx ||
      debouncedBorderPx !== borderPx ||
      debouncedBorderRadius !== borderRadius)
  const isBusy = processing || hasPendingParams
  const hasImages = images.length > 0

  const applyInitialDimensionsFromImage = useCallback((imgWidth: number, imgHeight: number) => {
    // Preserve explicit route preset dimensions (e.g. 128x128 for /discord-emoji-resizer/).
    if (hasPresetWidth && hasPresetHeight) return
    if (!hasPresetWidth && !hasPresetHeight) {
      setWidthPx(imgWidth)
      setHeightPx(imgHeight)
      setWidthDraft(String(imgWidth))
      setHeightDraft(String(imgHeight))
      return
    }
    if (hasPresetWidth && !hasPresetHeight && imgWidth > 0) {
      const nextH = clampResizePx((imgHeight / imgWidth) * initialWidthPx, initialHeightPx)
      setHeightPx(nextH)
      setHeightDraft(String(nextH))
      return
    }
    if (!hasPresetWidth && hasPresetHeight && imgHeight > 0) {
      const nextW = clampResizePx((imgWidth / imgHeight) * initialHeightPx, initialWidthPx)
      setWidthPx(nextW)
      setWidthDraft(String(nextW))
    }
  }, [hasPresetWidth, hasPresetHeight, initialWidthPx, initialHeightPx])

  const handleFiles = useCallback(async (files: File[]) => {
    setError(null)
    if (files.some((f) => isHeicFile(f))) setHeicDecoding(true)
    try {
      const loaded = await Promise.all(
        files.map((file) =>
          readFileAsImageInput(file, 'image.png', {
            onHeicStage: (stage) => {
              if (stage !== 'done') setHeicDecoding(true)
            },
          }),
        ),
      )
      setImages((prev) => [...prev, ...loaded])
      if (!hasImages && loaded[0]) {
        applyInitialDimensionsFromImage(loaded[0].width, loaded[0].height)
        setSelectedIndex(0)
      }
    } catch {
      setError(s.common.decodeError)
    } finally {
      setHeicDecoding(false)
    }
  }, [applyInitialDimensionsFromImage, hasImages, s.common.decodeError])

  const handleLoadDemo = () => {
    setError(null)
    const demo = createDemoImageInput('photo-2', 'social-photo.svg')
    setImages([demo])
    setSelectedIndex(0)
    applyInitialDimensionsFromImage(demo.width, demo.height)
  }

  const activeSource = images[clampBatchIndex(selectedIndex, images.length)] ?? images[0]

  const commitWidth = (safeW: number) => {
    setWidthPx(safeW)
    if (lockAspect && activeSource && activeSource.width > 0) {
      const nextH = clampResizePx((activeSource.height / activeSource.width) * safeW, heightPx)
      setHeightPx(nextH)
      setHeightDraft(String(nextH))
    }
  }

  const commitHeight = (safeH: number) => {
    setHeightPx(safeH)
    if (lockAspect && activeSource && activeSource.height > 0) {
      const nextW = clampResizePx((activeSource.width / activeSource.height) * safeH, widthPx)
      setWidthPx(nextW)
      setWidthDraft(String(nextW))
    }
  }

  const handleWidthDraftChange = (raw: string) => {
    setWidthDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (Number.isFinite(parsed) && parsed >= MIN_RESIZE_PX && parsed <= MAX_RESIZE_PX) commitWidth(Math.round(parsed))
  }

  const handleWidthBlur = () => {
    const parsed = widthDraft.trim() === '' ? Number.NaN : Number(widthDraft)
    const safeW = clampResizePx(parsed, widthPx)
    setWidthDraft(String(safeW))
    commitWidth(safeW)
  }

  const handleHeightDraftChange = (raw: string) => {
    setHeightDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (Number.isFinite(parsed) && parsed >= MIN_RESIZE_PX && parsed <= MAX_RESIZE_PX) commitHeight(Math.round(parsed))
  }

  const handleHeightBlur = () => {
    const parsed = heightDraft.trim() === '' ? Number.NaN : Number(heightDraft)
    const safeH = clampResizePx(parsed, heightPx)
    setHeightDraft(String(safeH))
    commitHeight(safeH)
  }

  const handleRemoveAt = (removeIndex: number) => {
    const { items: nextImages, nextIndex } = removeBatchEntry(images, removeIndex, selectedIndex)
    setImages(nextImages)
    setOutputs((prev) => prev.filter((_, idx) => idx !== removeIndex))
    setSelectedIndex(nextIndex)
  }

  const handleClearAll = () => {
    setImages([])
    setOutputs([])
    setSelectedIndex(0)
    void clearDraft()
  }

  useEffect(() => {
    if (images.length === 0) return
    let cancelled = false
    const run = async () => {
      setProcessing(true)
      setError(null)
      try {
        const transformed = await engines.transform(images, {
          mode,
          width: mode === 'resize' && resizeBy === 'pixels' ? debouncedWidthPx : undefined,
          height: mode === 'resize' && resizeBy === 'pixels' ? debouncedHeightPx : undefined,
          scale: mode === 'resize' && resizeBy === 'scale' ? debouncedScalePercent / 100 : undefined,
          lockAspect,
          aspectRatio,
          borderPx: debouncedBorderPx,
          background,
          borderRadius: debouncedBorderRadius,
          shadow,
          format: 'image/png',
          quality: 0.94,
          removeSolidBackdrop: mode !== 'pad' ? removeSolidBackdrop : false,
        })
        if (!cancelled) setOutputs(transformed)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error && err.message ? err.message : s.resize.transformError)
      } finally {
        if (!cancelled) setProcessing(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [
    images, mode, resizeBy, debouncedScalePercent, debouncedWidthPx, debouncedHeightPx,
    lockAspect, aspectRatio, debouncedBorderPx, background, debouncedBorderRadius, shadow,
    removeSolidBackdrop, engines, s.resize.transformError,
  ])

  const activeOutputs = images.length > 0 ? outputs : []
  const safeIndex = clampBatchIndex(selectedIndex, activeOutputs.length)
  const current = activeOutputs[safeIndex] ?? null

  const discordCompliance =
    preset.complianceProfile === 'discord-emoji'
      ? buildDiscordEmojiComplianceBadges({
          locale,
          mode,
          resizeBy,
          widthPx,
          heightPx,
          background,
          currentOutput: current,
        })
      : null

  const showSolidBgToggle = Boolean(preset.enableSolidBgRemoval) || mode !== 'pad'

  const getCopyTarget = useCallback(
    async () => (current ? { blob: current.blob, previewDataUrl: current.dataUrl } : null),
    [current],
  )

  const handleDownloadAt = (idx: number) => {
    const item = activeOutputs[idx]
    if (!item) return
    triggerBlobDownload(item.blob, item.filename)
    trackFunnelEvent('export_completed', { tool: 'resize', mode, count: 1 })
  }

  const handleDownloadPrimaryOrZip = async () => {
    if (activeOutputs.length === 0 || zipping) return
    if (activeOutputs.length === 1) {
      triggerBlobDownload(activeOutputs[0].blob, activeOutputs[0].filename)
      trackFunnelEvent('export_completed', { tool: 'resize', mode, count: 1 })
      return
    }
    setZipping(true)
    setError(null)
    try {
      const zipBlob = await engines.packZip(activeOutputs.map((out) => ({ filename: out.filename, blob: out.blob })))
      triggerBlobDownload(zipBlob, `moklu-${mode}-${activeOutputs.length}.zip`)
      trackFunnelEvent('export_completed', { tool: 'resize', mode, count: activeOutputs.length })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : s.common.zipError)
    } finally {
      setZipping(false)
    }
  }

  const handleOpenInStudio = () => {
    const payload = buildBatchStudioHandoff(activeOutputs, safeIndex)
    if (payload) onOpenInStudio(payload)
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Live Transform Preview & Multi-Image Filmstrip */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <ResizePreviewStage
          theme={theme}
          locale={locale}
          outputs={activeOutputs}
          selectedIndex={safeIndex}
          hasSourceImages={images.length > 0}
          busy={isBusy}
          decodingLabel={heicDecoding ? s.common.heicDecoding : null}
          complianceBar={
            discordCompliance ? (
              <ComplianceBadgeBar
                profile="discord-emoji"
                title={discordCompliance.title}
                badges={discordCompliance.badges}
                locale={locale}
                theme={theme}
              />
            ) : undefined
          }
          onSelectIndex={setSelectedIndex}
          onDownloadAt={handleDownloadAt}
          onRemoveAt={handleRemoveAt}
          onClearAll={handleClearAll}
          onLoadDemo={handleLoadDemo}
          onFiles={handleFiles}
          onAnnotateCurrent={() => setAnnotateOpen(true)}
        />
        <ExifPrivacyBanner theme={theme} locale={locale} images={images} />
        {hasDraft && (
          <DraftStatusBar
            theme={theme}
            toolId="resize"
            savedLabel={s.common.draftSaved}
            clearLabel={s.common.clearDraft}
            onClear={handleClearAll}
          />
        )}
      </div>

      {/* Right: Resize / Crop / Border Controls */}
      <div className={`flex flex-col justify-between gap-5 rounded-2xl border p-5 lg:col-span-5 ${tokens.card}`}>
        <div className="space-y-4">
          <SegmentedControl
            theme={theme}
            label={s.resize.modeLabel}
            value={mode}
            options={[
              { value: 'resize', label: s.resize.resizeMode },
              { value: 'crop', label: s.resize.cropMode },
              { value: 'pad', label: s.resize.padMode },
            ]}
            onChange={setMode}
          />

          {mode === 'resize' ? (
            <div className="space-y-3.5">
              <SegmentedControl
                theme={theme}
                label={s.resize.resizeByLabel}
                value={resizeBy}
                options={[
                  { value: 'pixels', label: s.resize.byPixels },
                  { value: 'scale', label: s.resize.byScale },
                ]}
                onChange={setResizeBy}
              />

              {resizeBy === 'scale' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {SCALE_PRESETS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={scalePercent === pct}
                        onClick={() => setScalePercent(pct)}
                        className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${tokens.focusRing} ${
                          scalePercent === pct ? tokens.pillActive : tokens.pillIdle
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                  <SliderField theme={theme} label={s.resize.scaleLabel} value={scalePercent} min={10} max={200} step={5} unit="%" onChange={setScalePercent} />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor={widthInputId} className={`mb-1 block text-xs font-semibold ${tokens.textMuted}`}>
                        {s.resize.widthLabel}
                      </label>
                      <input
                        id={widthInputId}
                        type="number"
                        data-testid="resize-width-input"
                        min={MIN_RESIZE_PX}
                        max={MAX_RESIZE_PX}
                        value={widthDraft}
                        onChange={(e) => handleWidthDraftChange(e.target.value)}
                        onBlur={handleWidthBlur}
                        className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${tokens.input}`}
                      />
                    </div>
                    <div>
                      <label htmlFor={heightInputId} className={`mb-1 block text-xs font-semibold ${tokens.textMuted}`}>
                        {s.resize.heightLabel}
                      </label>
                      <input
                        id={heightInputId}
                        type="number"
                        data-testid="resize-height-input"
                        min={MIN_RESIZE_PX}
                        max={MAX_RESIZE_PX}
                        value={heightDraft}
                        onChange={(e) => handleHeightDraftChange(e.target.value)}
                        onBlur={handleHeightBlur}
                        className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${tokens.input}`}
                      />
                    </div>
                  </div>
                  <label className={`flex cursor-pointer items-center gap-2 text-xs font-medium ${tokens.textMuted}`}>
                    <input
                      type="checkbox"
                      checked={lockAspect}
                      onChange={(e) => setLockAspect(e.target.checked)}
                      className={`h-4 w-4 accent-accent ${tokens.focusRing}`}
                    />
                    {s.resize.lockAspect}
                  </label>
                </div>
              )}
            </div>
          ) : (
            <SegmentedControl
              theme={theme}
              label={s.resize.aspectLabel}
              value={aspectRatio}
              options={[
                { value: '1:1', label: '1:1' },
                { value: '4:5', label: '4:5' },
                { value: '3:4', label: '3:4' },
                { value: '16:9', label: '16:9' },
                { value: '9:16', label: '9:16' },
                { value: '3:2', label: '3:2' },
                { value: 'free', label: s.resize.freeAspect },
              ]}
              onChange={setAspectRatio}
            />
          )}

          {showSolidBgToggle && (
            <div
              className={`rounded-xl border p-3 ${
                preset.enableSolidBgRemoval ? `${tokens.cardMuted} border-accent/30` : tokens.cardMuted
              }`}
            >
              <label className={`flex cursor-pointer items-start gap-2.5 text-xs font-semibold ${tokens.text}`}>
                <input
                  type="checkbox"
                  data-testid="resize-remove-solid-bg-toggle"
                  checked={removeSolidBackdrop}
                  onChange={(e) => setRemoveSolidBackdrop(e.target.checked)}
                  className={`mt-0.5 h-4 w-4 shrink-0 accent-accent ${tokens.focusRing}`}
                />
                <span className="flex flex-col gap-0.5">
                  <span>{s.resize.removeSolidBackdropLabel}</span>
                  <span className={`text-[11px] font-normal ${tokens.textSubtle}`}>
                    {s.resize.removeSolidBackdropHint}
                  </span>
                </span>
              </label>
            </div>
          )}

          {mode === 'pad' && (
            <div className="space-y-3.5">
              <SliderField theme={theme} label={s.resize.borderLabel} value={borderPx} min={0} max={160} unit="px" onChange={setBorderPx} />
              <SliderField theme={theme} label={s.common.radius} value={borderRadius} min={0} max={64} unit="px" onChange={setBorderRadius} />
              <ColorSwatchRow theme={theme} label={s.common.background} value={background} options={padSwatches} onChange={setBackground} />
              <label className={`flex cursor-pointer items-center gap-2 text-xs font-medium ${tokens.textMuted}`}>
                <input
                  type="checkbox"
                  checked={shadow}
                  onChange={(e) => setShadow(e.target.checked)}
                  className={`h-4 w-4 accent-accent ${tokens.focusRing}`}
                />
                {s.resize.shadowLabel}
              </label>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t pt-4 border-current/10">
          {error && (
            <p role="alert" className={`text-xs font-medium ${tokens.errorText}`}>
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={!current || isBusy || zipping}
              onClick={handleDownloadPrimaryOrZip}
              className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${tokens.focusRing} ${tokens.buttonPrimary}`}
            >
              {zipping
                ? s.common.downloading
                : isBusy
                  ? s.common.processing
                  : activeOutputs.length > 1
                    ? s.common.downloadZip
                    : s.common.downloadImage}
            </button>
            <CopyImageButton
              theme={theme}
              tool="resize"
              testId="resize-copy-image"
              label={s.common.copyImage}
              copiedLabel={s.common.copiedToChat}
              copyErrorMessage={s.common.copyError}
              disabled={!current || isBusy}
              getImage={getCopyTarget}
              onError={setError}
            />
          </div>
          <div className="grid grid-cols-1">
            <StudioHandoffButton theme={theme} label={s.common.openInStudio} disabled={!current} onClick={handleOpenInStudio} />
          </div>
        </div>
      </div>
      {annotateOpen && activeSource && (
        <AnnotateModal
          image={activeSource}
          locale={locale}
          theme={theme}
          onClose={() => setAnnotateOpen(false)}
          onSave={(baked) => {
            const targetIdx = clampBatchIndex(selectedIndex, images.length)
            setImages((prev) => prev.map((img, i) => (i === targetIdx ? baked : img)))
            setAnnotateOpen(false)
          }}
        />
      )}
    </div>
  )
}
