/**
 * [INPUT]: depends on react, DEFAULT_BROWSER_CHROME and isBrowserModel from @/assets/mockups/browser, getMockupCategory/normalizeLegacyPlainModel/supportsCameraCutout/supportsDeviceOrientation/supportsFrameFinish from @/assets/mockups/registry, QuickDesignPreview from @/components/panels/QuickDesignPreview, isHeicFile from @/tools, BrowserChromeOptions/DeviceFrameFinish/DeviceFrameOptions/DeviceOrientation/PhoneModel from @/types, QUICK_MOCKUPS/QUICK_SIZES/QUICK_THEMES from @/utils/quickDesign, trackFunnelEvent from @/utils/telemetry, AnnotateModal from ../AnnotateModal, canvasUtils from ../canvasUtils, draftStorage from ../draftStorage, ExifPrivacyBanner from ../ExifPrivacyBanner, i18n from ../i18n, renderRedactedImageDataUrl from ../redact, RedactOverlay/RedactToolbar from ../RedactOverlay, themeTokens from ../themeTokens, UI primitives from ../uiPrimitives, useToolDraft from ../useToolDraft, workspace types from ../types, and MockupFrameControls from ./MockupFrameControls
 * [OUTPUT]: exports MockupQuickTool component with 6-category 23-device 2-level selector, parametric Orientation/Camera Cutout/Frame Finish controls, independent Browser Light/Dark chrome toggle, 3-second Blur/Pixelate/Spotlight redaction micro-toolbar, inline AnnotateModal trigger, EXIF privacy banner, HEIC decoding progress, clipboard Copy loop, and non-destructive Studio handoff
 * [POS]: primary mockup tool panel inside src/workspace/tools; delegates frame/parametric UI to MockupFrameControls and reuses QuickDesignPreview and quickDesign constants
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { DEFAULT_BROWSER_CHROME, isBrowserModel } from '@/assets/mockups/browser'
import {
  getMockupCategory,
  normalizeLegacyPlainModel,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
} from '@/assets/mockups/registry'
import { QuickDesignPreview } from '@/components/panels/QuickDesignPreview'
import { isHeicFile } from '@/tools'
import type {
  BrowserChromeOptions,
  DeviceFrameFinish,
  DeviceFrameOptions,
  DeviceOrientation,
  PhoneModel,
} from '@/types'
import {
  QUICK_MOCKUPS,
  QUICK_SIZES,
  QUICK_THEMES,
  type QuickMockup,
  type QuickScreenshotFit,
  type QuickSize,
  type QuickTheme,
} from '@/utils/quickDesign'
import { trackFunnelEvent } from '@/utils/telemetry'
import { AnnotateModal } from '../AnnotateModal'
import {
  createDemoImageInput,
  readFileAsImageInput,
  renderMockupCanvasToPng,
  triggerBlobDownload,
} from '../canvasUtils'
import { deserializeDraftImages, type WorkspaceToolDraft } from '../draftStorage'
import { ExifPrivacyBanner } from '../ExifPrivacyBanner'
import { getWorkspaceStrings } from '../i18n'
import { renderRedactedImageDataUrl } from '../redact'
import { RedactOverlay, RedactToolbar, type RedactToolMode } from '../RedactOverlay'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type {
  WorkspaceImageInput,
  WorkspaceRedactionRegion,
  WorkspaceToolPanelProps,
} from '../types'
import {
  CopyImageButton,
  DraftStatusBar,
  DropZone,
  PreviewBusyOverlay,
  SegmentedControl,
  SliderField,
  StudioHandoffButton,
} from '../uiPrimitives'
import { useToolDraft } from '../useToolDraft'
import { MockupFrameControls } from './MockupFrameControls'

interface MockupDraftSettings {
  mockup: QuickMockup
  deviceOrientation?: DeviceOrientation
  showCameraCutout?: boolean
  frameFinish?: DeviceFrameFinish
  sizeKey: QuickSize
  customWidth: number
  customHeight: number
  quickTheme: QuickTheme
  fit: QuickScreenshotFit
  scalePercent: number
  browserTitle: string
  browserAddress: string
  browserChromeMode: 'light' | 'dark'
}

const MIN_CANVAS_PX = 240
const MAX_CANVAS_PX = 4096

function resolveInitialMockup(model?: string): { model: QuickMockup; impliedHideCutout: boolean } {
  if (model) {
    const normalized = normalizeLegacyPlainModel(model as PhoneModel)
    const found = QUICK_MOCKUPS.find((item) => item.id === normalized.model)
    if (found) return { model: found.id, impliedHideCutout: normalized.impliedHideCutout }
  }
  return { model: 'browser-chrome', impliedHideCutout: false }
}

function resolveInitialSize(sizeKey?: string): QuickSize {
  if (sizeKey && sizeKey in QUICK_SIZES) {
    return sizeKey as QuickSize
  }
  return 'wide'
}

function demoVariantForMockup(model: QuickMockup): 'saas' | 'mobile' {
  const category = getMockupCategory(model)
  return category === 'browser' || category === 'desktop' ? 'saas' : 'mobile'
}

function clampCanvasPx(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.max(MIN_CANVAS_PX, Math.min(MAX_CANVAS_PX, Math.round(value)))
}

export function MockupQuickTool({
  preset,
  locale,
  theme,
  onOpenInStudio,
  onOpenProModal,
}: WorkspaceToolPanelProps) {
  const s = getWorkspaceStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)

  const widthInputId = useId()
  const heightInputId = useId()

  const initialResolved = resolveInitialMockup(preset.mockupModel)
  const initialMockup = initialResolved.model
  const initialSize = resolveInitialSize(preset.canvasSize)

  const [mockup, setMockup] = useState<QuickMockup>(initialMockup)
  const [deviceOrientation, setDeviceOrientation] = useState<DeviceOrientation>('portrait')
  const [showCameraCutout, setShowCameraCutout] = useState<boolean>(!initialResolved.impliedHideCutout)
  const [frameFinish, setFrameFinish] = useState<DeviceFrameFinish>('dark')
  const [sizeKey, setSizeKey] = useState<QuickSize>(initialSize)
  const [customWidth, setCustomWidth] = useState<number>(QUICK_SIZES[initialSize].width)
  const [customHeight, setCustomHeight] = useState<number>(QUICK_SIZES[initialSize].height)
  const [widthDraft, setWidthDraft] = useState<string>(String(QUICK_SIZES[initialSize].width))
  const [heightDraft, setHeightDraft] = useState<string>(String(QUICK_SIZES[initialSize].height))
  const [quickTheme, setQuickTheme] = useState<QuickTheme>('aurora')
  const [fit, setFit] = useState<QuickScreenshotFit>('cover')
  const [scalePercent, setScalePercent] = useState<number>(100)
  const [browserTitle, setBrowserTitle] = useState<string>(DEFAULT_BROWSER_CHROME.title)
  const [browserAddress, setBrowserAddress] = useState<string>('https://moklu.app')
  const [browserChromeMode, setBrowserChromeMode] = useState<'light' | 'dark'>('light')
  const [screenshot, setScreenshot] = useState<WorkspaceImageInput | null>(() =>
    createDemoImageInput(demoVariantForMockup(initialMockup), 'moklu-demo-screenshot.svg'),
  )
  const [heicDecoding, setHeicDecoding] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const [annotateOpen, setAnnotateOpen] = useState(false)
  const [annotateInitialTool, setAnnotateInitialTool] = useState<'rect' | 'erase'>('rect')
  const [exportError, setExportError] = useState<string | null>(null)

  // Redact & Spotlight state (kept separate from raw screenshot.dataUrl for non-destructive handoff).
  const [redactMode, setRedactMode] = useState<RedactToolMode>(preset.enableRedact ? 'blur' : null)
  const [redactIntensity, setRedactIntensity] = useState<number>(14)
  const [spotlightZoom, setSpotlightZoom] = useState<boolean>(true)
  const [redactions, setRedactions] = useState<WorkspaceRedactionRegion[]>([])
  const [selectedRedactId, setSelectedRedactId] = useState<string | null>(null)
  const [redactedPreview, setRedactedPreview] = useState<{ sourceUrl: string; url: string } | null>(null)

  // Render live redacted preview Data URL whenever regions or screenshot change.
  useEffect(() => {
    const sourceUrl = screenshot?.dataUrl
    if (!sourceUrl || redactions.length === 0) return
    let cancelled = false
    void renderRedactedImageDataUrl(sourceUrl, redactions)
      .then((url) => {
        if (!cancelled) setRedactedPreview({ sourceUrl, url })
      })
      .catch(() => {
        if (!cancelled) setRedactedPreview(null)
      })
    return () => {
      cancelled = true
    }
  }, [screenshot?.dataUrl, redactions])

  const effectivePreviewSrc =
    redactions.length > 0 && redactedPreview && redactedPreview.sourceUrl === screenshot?.dataUrl
      ? redactedPreview.url
      : screenshot?.dataUrl

  const draftImages = useMemo(() => (screenshot ? [screenshot] : []), [screenshot])
  const draftSettings = useMemo<MockupDraftSettings>(
    () => ({
      mockup,
      deviceOrientation,
      showCameraCutout,
      frameFinish,
      sizeKey,
      customWidth,
      customHeight,
      quickTheme,
      fit,
      scalePercent,
      browserTitle,
      browserAddress,
      browserChromeMode,
    }),
    [
      mockup,
      deviceOrientation,
      showCameraCutout,
      frameFinish,
      sizeKey,
      customWidth,
      customHeight,
      quickTheme,
      fit,
      scalePercent,
      browserTitle,
      browserAddress,
      browserChromeMode,
    ],
  )

  const handleRestoreDraft = useCallback((draft: WorkspaceToolDraft<MockupDraftSettings>) => {
    const restored = deserializeDraftImages(draft.images)
    if (restored[0]) setScreenshot(restored[0])
    const cfg = draft.settings
    if (cfg.mockup) {
      const normalized = normalizeLegacyPlainModel(cfg.mockup)
      if (QUICK_MOCKUPS.some((m) => m.id === normalized.model)) {
        setMockup(normalized.model)
        if (normalized.impliedHideCutout && cfg.showCameraCutout === undefined) {
          setShowCameraCutout(false)
        }
      }
    }
    if (cfg.deviceOrientation === 'portrait' || cfg.deviceOrientation === 'landscape') {
      setDeviceOrientation(cfg.deviceOrientation)
    }
    if (typeof cfg.showCameraCutout === 'boolean') {
      setShowCameraCutout(cfg.showCameraCutout)
    }
    if (cfg.frameFinish === 'dark' || cfg.frameFinish === 'silver' || cfg.frameFinish === 'gold') {
      setFrameFinish(cfg.frameFinish)
    }
    if (cfg.sizeKey && cfg.sizeKey in QUICK_SIZES) setSizeKey(cfg.sizeKey)
    if (typeof cfg.customWidth === 'number' && Number.isFinite(cfg.customWidth)) {
      const w = clampCanvasPx(cfg.customWidth, QUICK_SIZES[initialSize].width)
      setCustomWidth(w)
      setWidthDraft(String(w))
    }
    if (typeof cfg.customHeight === 'number' && Number.isFinite(cfg.customHeight)) {
      const h = clampCanvasPx(cfg.customHeight, QUICK_SIZES[initialSize].height)
      setCustomHeight(h)
      setHeightDraft(String(h))
    }
    if (cfg.quickTheme && cfg.quickTheme in QUICK_THEMES) setQuickTheme(cfg.quickTheme)
    if (cfg.fit === 'cover' || cfg.fit === 'contain' || cfg.fit === 'fill') setFit(cfg.fit)
    if (typeof cfg.scalePercent === 'number' && Number.isFinite(cfg.scalePercent)) {
      setScalePercent(Math.max(70, Math.min(115, Math.round(cfg.scalePercent))))
    }
    if (typeof cfg.browserTitle === 'string') setBrowserTitle(cfg.browserTitle)
    if (typeof cfg.browserAddress === 'string') setBrowserAddress(cfg.browserAddress)
    if (cfg.browserChromeMode === 'light' || cfg.browserChromeMode === 'dark') {
      setBrowserChromeMode(cfg.browserChromeMode)
    }
  }, [initialSize])

  const { hasDraft, clearDraft } = useToolDraft<MockupDraftSettings>({
    toolId: 'mockup',
    images: draftImages,
    settings: draftSettings,
    onRestore: handleRestoreDraft,
  })

  const handleClearDraft = () => {
    void clearDraft()
    setScreenshot(createDemoImageInput(demoVariantForMockup(initialMockup), 'moklu-demo-screenshot.svg'))
    setRedactions([])
    setSelectedRedactId(null)
  }

  const browserChrome = useMemo<BrowserChromeOptions | undefined>(() => {
    if (!isBrowserModel(mockup)) return undefined
    return {
      title: browserTitle || DEFAULT_BROWSER_CHROME.title,
      address: browserAddress || DEFAULT_BROWSER_CHROME.address,
      theme: browserChromeMode,
      showAddressBar: true,
    }
  }, [mockup, browserTitle, browserAddress, browserChromeMode])

  const frameOptions = useMemo<DeviceFrameOptions | undefined>(() => {
    const next: DeviceFrameOptions = {}
    if (supportsDeviceOrientation(mockup)) next.orientation = deviceOrientation
    if (supportsCameraCutout(mockup)) next.showCameraCutout = showCameraCutout
    if (supportsFrameFinish(mockup)) next.frameFinish = frameFinish
    if (browserChrome) next.browserChrome = browserChrome
    return Object.keys(next).length > 0 ? next : undefined
  }, [mockup, deviceOrientation, showCameraCutout, frameFinish, browserChrome])

  const handleSizeSelect = (next: QuickSize) => {
    const nextW = QUICK_SIZES[next].width
    const nextH = QUICK_SIZES[next].height
    setSizeKey(next)
    setCustomWidth(nextW)
    setCustomHeight(nextH)
    setWidthDraft(String(nextW))
    setHeightDraft(String(nextH))
  }

  const handleWidthInputChange = (raw: string) => {
    setWidthDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (Number.isFinite(parsed) && parsed >= MIN_CANVAS_PX && parsed <= MAX_CANVAS_PX) {
      setCustomWidth(Math.round(parsed))
    }
  }

  const handleWidthBlur = () => {
    const parsed = widthDraft.trim() === '' ? Number.NaN : Number(widthDraft)
    const committed = clampCanvasPx(parsed, customWidth)
    setCustomWidth(committed)
    setWidthDraft(String(committed))
  }

  const handleHeightInputChange = (raw: string) => {
    setHeightDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (Number.isFinite(parsed) && parsed >= MIN_CANVAS_PX && parsed <= MAX_CANVAS_PX) {
      setCustomHeight(Math.round(parsed))
    }
  }

  const handleHeightBlur = () => {
    const parsed = heightDraft.trim() === '' ? Number.NaN : Number(heightDraft)
    const committed = clampCanvasPx(parsed, customHeight)
    setCustomHeight(committed)
    setHeightDraft(String(committed))
  }

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setExportError(null)
    const heic = isHeicFile(file)
    if (heic) setHeicDecoding(true)
    try {
      const loaded = await readFileAsImageInput(file, 'screenshot.png', {
        onHeicStage: (stage) => {
          setHeicDecoding(stage !== 'done')
        },
      })
      setScreenshot(loaded)
      setRedactions([])
      setSelectedRedactId(null)
    } catch {
      setExportError(s.common.decodeError)
    } finally {
      setHeicDecoding(false)
    }
  }, [s.common.decodeError])

  const handleLoadDemo = () => {
    setExportError(null)
    const variant = demoVariantForMockup(mockup)
    setScreenshot(createDemoImageInput(variant, `moklu-demo-${variant}.svg`))
    setRedactions([])
    setSelectedRedactId(null)
  }

  const renderCurrentPng = useCallback(
    () =>
      renderMockupCanvasToPng({
        width: customWidth,
        height: customHeight,
        theme: quickTheme,
        mockup,
        screenshotSrc: screenshot?.dataUrl,
        screenshotFit: fit,
        scaleFactor: scalePercent / 100,
        browserChrome,
        frameOptions,
        redactions,
      }),
    [customWidth, customHeight, quickTheme, mockup, screenshot?.dataUrl, fit, scalePercent, browserChrome, frameOptions, redactions],
  )

  const handleDownloadPng = async () => {
    setIsExporting(true)
    setExportError(null)
    try {
      const output = await renderCurrentPng()
      triggerBlobDownload(output.blob, output.filename)
      trackFunnelEvent('export_completed', { tool: 'mockup', model: mockup, redacted: redactions.length > 0 })
    } catch (err) {
      setExportError(err instanceof Error && err.message ? err.message : s.common.exportError)
    } finally {
      setIsExporting(false)
    }
  }

  const getCopyTarget = useCallback(async () => {
    const output = await renderCurrentPng()
    return { blob: output.blob, previewDataUrl: output.dataUrl }
  }, [renderCurrentPng])

  const handleOpenInStudio = () => {
    const target = screenshot ?? createDemoImageInput('saas', 'moklu-demo.svg')
    onOpenInStudio({
      images: [
        {
          dataUrl: target.dataUrl,
          name: target.name,
          width: target.width,
          height: target.height,
        },
      ],
      mode: 'mockup',
      mockupModel: mockup,
      ...(supportsDeviceOrientation(mockup) ? { deviceOrientation } : {}),
      ...(supportsCameraCutout(mockup) ? { showCameraCutout } : {}),
      ...(supportsFrameFinish(mockup) ? { frameFinish } : {}),
      slideWidth: customWidth,
      slideHeight: customHeight,
      theme: quickTheme,
      screenshotFit: fit,
      scaleFactor: scalePercent / 100,
      browserChrome,
      ...(redactions.length > 0 ? { redactions } : {}),
    })
  }

  const handleIntensityChange = (next: number) => {
    setRedactIntensity(next)
    if (selectedRedactId) {
      setRedactions((prev) =>
        prev.map((r) => (r.id === selectedRedactId && r.kind !== 'spotlight' ? { ...r, intensity: next } : r)),
      )
    }
  }

  const handleSpotlightZoomChange = (zoomed: boolean) => {
    setSpotlightZoom(zoomed)
    if (selectedRedactId) {
      setRedactions((prev) =>
        prev.map((r) => (r.id === selectedRedactId && r.kind === 'spotlight' ? { ...r, intensity: zoomed ? 1.25 : 1 } : r)),
      )
    }
  }

  const handleDeleteSelectedRedact = () => {
    if (!selectedRedactId) return
    setRedactions((prev) => prev.filter((r) => r.id !== selectedRedactId))
    setSelectedRedactId(null)
  }

  const handleClearRedactions = () => {
    setRedactions([])
    setSelectedRedactId(null)
  }

  const isBusy = isExporting || isCopying

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Live Mockup Stage + Redact Micro-Toolbar */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <div className={`rounded-2xl border p-3.5 sm:p-4 ${tokens.stage}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold uppercase tracking-wider ${tokens.textMuted}`}>
                {s.common.preview}
              </span>
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${tokens.card} ${tokens.textSubtle}`}>
                {customWidth} × {customHeight}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {screenshot && (
                <button
                  type="button"
                  data-testid="mockup-annotate-btn"
                  onClick={() => {
                    setAnnotateInitialTool('rect')
                    setAnnotateOpen(true)
                  }}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${tokens.buttonSecondary}`}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M11 2.8a1.5 1.5 0 0 1 2.1 2.1l-6.2 6.2-2.7.7.7-2.7L11 2.8Z" strokeLinejoin="round" />
                  </svg>
                  <span>{s.annotate.inlineButton}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLoadDemo}
                className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${tokens.buttonSecondary}`}
              >
                {s.common.tryDemo}
              </button>
            </div>
          </div>

          {/* 3-Second Redact / Pixelate / Magic Erase / Spotlight Micro-Toolbar */}
          <RedactToolbar
            theme={theme}
            locale={locale}
            activeMode={redactMode}
            intensity={redactIntensity}
            spotlightZoom={spotlightZoom}
            regions={redactions}
            selectedId={selectedRedactId}
            onModeChange={setRedactMode}
            onOpenMagicErase={
              screenshot
                ? () => {
                    setAnnotateInitialTool('erase')
                    setAnnotateOpen(true)
                  }
                : undefined
            }
            onIntensityChange={handleIntensityChange}
            onSpotlightZoomChange={handleSpotlightZoomChange}
            onDeleteSelected={handleDeleteSelectedRedact}
            onClearAll={handleClearRedactions}
          />

          <div aria-busy={isBusy} className="relative rounded-xl bg-zinc-950 p-1">
            {isBusy && <PreviewBusyOverlay theme="dark" label={s.common.downloading} />}
            <QuickDesignPreview
              variant="workspace"
              width={customWidth}
              height={customHeight}
              theme={quickTheme}
              mockup={mockup}
              screenshotSrc={effectivePreviewSrc}
              screenshotFit={fit}
              scaleFactor={scalePercent / 100}
              browserChrome={browserChrome}
              frameOptions={frameOptions}
            />
            {screenshot && (
              <RedactOverlay
                canvasWidth={customWidth}
                canvasHeight={customHeight}
                mockup={mockup}
                scaleFactor={scalePercent / 100}
                screenshotWidth={screenshot.width}
                screenshotHeight={screenshot.height}
                screenshotFit={fit}
                activeMode={redactMode}
                intensity={redactIntensity}
                spotlightZoom={spotlightZoom}
                regions={redactions}
                selectedId={selectedRedactId}
                onSelect={setSelectedRedactId}
                onChangeRegions={setRedactions}
              />
            )}
          </div>

          <div className="mt-4">
            <DropZone
              theme={theme}
              compact
              title={s.common.dropTitle}
              hint={screenshot ? `${screenshot.name} (${screenshot.width}×${screenshot.height})` : s.common.dropHint}
              buttonLabel={s.mockup.replaceScreenshot}
              invalidFileMessage={s.common.invalidFileError}
              decodingLabel={heicDecoding ? s.common.heicDecoding : null}
              onFiles={handleFiles}
            />
          </div>

          <ExifPrivacyBanner theme={theme} locale={locale} images={draftImages} className="mt-3" />

          {hasDraft && (
            <DraftStatusBar
              theme={theme}
              toolId="mockup"
              savedLabel={s.common.draftSaved}
              clearLabel={s.common.clearDraft}
              onClear={handleClearDraft}
            />
          )}
        </div>
      </div>

      {/* Right: Controls & Instant Actions */}
      <div className={`@container flex flex-col justify-between gap-5 rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${tokens.card}`}>
        <div className="space-y-4">
          <MockupFrameControls
            theme={theme}
            locale={locale}
            mockup={mockup}
            deviceOrientation={deviceOrientation}
            showCameraCutout={showCameraCutout}
            frameFinish={frameFinish}
            browserTitle={browserTitle}
            browserAddress={browserAddress}
            browserChromeMode={browserChromeMode}
            onSelectMockup={setMockup}
            onChangeOrientation={setDeviceOrientation}
            onChangeCameraCutout={setShowCameraCutout}
            onChangeFinish={setFrameFinish}
            onChangeBrowserTitle={setBrowserTitle}
            onChangeBrowserAddress={setBrowserAddress}
            onChangeBrowserChromeMode={setBrowserChromeMode}
          />

          <SegmentedControl
            theme={theme}
            label={s.mockup.canvasLabel}
            value={sizeKey}
            options={(Object.keys(QUICK_SIZES) as QuickSize[]).map((key) => ({
              value: key,
              label: QUICK_SIZES[key].label,
            }))}
            onChange={handleSizeSelect}
          />

          <div>
            <span className={`mb-1.5 block text-xs font-semibold ${tokens.textMuted}`}>{s.mockup.customSize}</span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor={widthInputId} className="sr-only">{s.mockup.canvasWidthLabel}</label>
                <input
                  id={widthInputId}
                  type="number"
                  min={MIN_CANVAS_PX}
                  max={MAX_CANVAS_PX}
                  value={widthDraft}
                  onChange={(e) => handleWidthInputChange(e.target.value)}
                  onBlur={handleWidthBlur}
                  className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${tokens.input}`}
                />
              </div>
              <div>
                <label htmlFor={heightInputId} className="sr-only">{s.mockup.canvasHeightLabel}</label>
                <input
                  id={heightInputId}
                  type="number"
                  min={MIN_CANVAS_PX}
                  max={MAX_CANVAS_PX}
                  value={heightDraft}
                  onChange={(e) => handleHeightInputChange(e.target.value)}
                  onBlur={handleHeightBlur}
                  className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${tokens.input}`}
                />
              </div>
            </div>
          </div>

          <div>
            <span className={`mb-1.5 block text-xs font-semibold ${tokens.textMuted}`}>{s.mockup.themeLabel}</span>
            <div className="grid grid-cols-1 gap-2 @[290px]:grid-cols-3">
              {(Object.keys(QUICK_THEMES) as QuickTheme[]).map((key) => {
                const palette = QUICK_THEMES[key]
                const active = key === quickTheme
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setQuickTheme(key)}
                    className={`flex min-h-9 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors ${tokens.focusRing} ${
                      active ? tokens.pillActive : tokens.pillIdle
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ background: `linear-gradient(135deg, ${palette.top}, ${palette.bottom})` }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{s.mockup.themes[key]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <SegmentedControl
            theme={theme}
            label={s.mockup.fitLabel}
            value={fit}
            options={[
              { value: 'cover', label: s.mockup.fitCover },
              { value: 'contain', label: s.mockup.fitContain },
              { value: 'fill', label: s.mockup.fitFill },
            ]}
            onChange={setFit}
          />

          <SliderField
            theme={theme}
            label={s.mockup.paddingLabel}
            value={scalePercent}
            min={70}
            max={115}
            unit="%"
            onChange={setScalePercent}
          />
        </div>

        {/* Export Loop: Download + Copy Image + Trust Subtext + Studio + Ghost Pro */}
        <div className="space-y-2.5 border-t pt-4 border-current/10">
          {exportError && (
            <p role="alert" className={`text-xs font-medium ${tokens.errorText}`}>
              {exportError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleDownloadPng}
              className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${tokens.focusRing} ${tokens.buttonPrimary}`}
            >
              {isExporting ? s.common.downloading : s.common.downloadPng}
            </button>
            <CopyImageButton
              theme={theme}
              tool="mockup"
              testId="mockup-copy-image"
              label={s.common.copyImage}
              copiedLabel={s.common.copiedToChat}
              copyErrorMessage={s.common.copyError}
              disabled={isExporting}
              getImage={getCopyTarget}
              onError={setExportError}
              onBusyChange={setIsCopying}
            />
          </div>
          <p data-testid="mockup-export-trust" className={`text-center text-[11px] font-medium ${tokens.textSubtle}`}>
            {s.common.exportTrustNote}
          </p>
          <div className="grid grid-cols-1 gap-2">
            <StudioHandoffButton theme={theme} label={s.common.openInStudio} onClick={handleOpenInStudio} />
            {onOpenProModal && (
              <button
                type="button"
                data-testid="mockup-pro-cta"
                onClick={onOpenProModal}
                className={`flex min-h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-transparent px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface ${tokens.focusRing} ${tokens.textMuted}`}
              >
                <span aria-hidden="true">✦</span>
                <span>{s.common.proBatchCta}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {annotateOpen && screenshot && (
        <AnnotateModal
          image={screenshot}
          locale={locale}
          theme={theme}
          initialTool={annotateInitialTool}
          onClose={() => setAnnotateOpen(false)}
          onSave={(baked) => { setScreenshot(baked); setAnnotateOpen(false) }}
        />
      )}
    </div>
  )
}
