/**
 * [INPUT]: depends on react, formatBytes from ../canvasUtils, getP1ToolsStrings from ../locales/p1ToolsLocale, getWorkspaceThemeTokens from ../themeTokens, and workspace types from ../types
 * [OUTPUT]: exports BeforeAfterSliderProps, BeforeAfterSlider, zoom/pan/pill/downscale calculation helpers, draggable/keyboard vertical split divider, Fit/1:1/200% zoom with drag-to-pan, trimmed aligned vs side-by-side view toggle, and Copy/Download actions
 * [POS]: interactive before/after compression quality comparison widget inside src/workspace/tools; rendered inside CompressPreviewModal and inline in CompressQuickTool
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from 'react'
import { formatBytes } from '../canvasUtils'
import { getP1ToolsStrings, type P1ToolsLocaleStrings } from '../locales/p1ToolsLocale'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { WorkspaceLocale, WorkspaceTheme } from '../types'

export type BeforeAfterZoomMode = 'fit' | '1:1' | 'custom'
export type BeforeAfterViewMode = 'aligned' | 'side-by-side'
export type BeforeAfterDragMode = 'split' | 'pan'

export interface PanOffset {
  x: number
  y: number
}

export const MIN_CUSTOM_ZOOM_PERCENT = 100
export const MAX_CUSTOM_ZOOM_PERCENT = 400
export const MAX_ACTUAL_ZOOM_SCALE = 8
const ZOOMED_EPSILON = 1.01
const FALLBACK_VIEWPORT_WIDTH = 640
const FALLBACK_VIEWPORT_HEIGHT = 400

// eslint-disable-next-line react-refresh/only-export-components
export function clampSplitPercent(value: number): number {
  if (!Number.isFinite(value)) return 50
  return Math.max(0, Math.min(100, value))
}

// eslint-disable-next-line react-refresh/only-export-components
export function stepSplitByKey(current: number, key: string, shiftKey: boolean): number | null {
  const delta = shiftKey ? 10 : 2
  if (key === 'ArrowLeft') return clampSplitPercent(current - delta)
  if (key === 'ArrowRight') return clampSplitPercent(current + delta)
  if (key === 'Home') return 0
  if (key === 'End') return 100
  return null
}

// eslint-disable-next-line react-refresh/only-export-components
export function clampZoomPercent(value: number): number {
  if (!Number.isFinite(value)) return MIN_CUSTOM_ZOOM_PERCENT
  return Math.max(MIN_CUSTOM_ZOOM_PERCENT, Math.min(MAX_CUSTOM_ZOOM_PERCENT, Math.round(value)))
}

// eslint-disable-next-line react-refresh/only-export-components
export function stepZoomFromWheel(currentZoom: number, deltaY: number): number {
  const step = deltaY < 0 ? 25 : -25
  return clampZoomPercent(currentZoom + step)
}

// eslint-disable-next-line react-refresh/only-export-components
export function computeRetainedPixelPercent(
  originalWidth: number,
  originalHeight: number,
  outputWidth: number,
  outputHeight: number,
): number {
  const safeOrigW = Number.isFinite(originalWidth) && originalWidth > 0 ? originalWidth : 1
  const safeOrigH = Number.isFinite(originalHeight) && originalHeight > 0 ? originalHeight : 1
  const safeOutW = Number.isFinite(outputWidth) && outputWidth > 0 ? outputWidth : 0
  const safeOutH = Number.isFinite(outputHeight) && outputHeight > 0 ? outputHeight : 0
  return Math.round(((safeOutW * safeOutH) / Math.max(1, safeOrigW * safeOrigH)) * 100)
}

// eslint-disable-next-line react-refresh/only-export-components
export function computeFittedImageBox(
  viewportWidth: number,
  viewportHeight: number,
  imageWidth: number,
  imageHeight: number,
): { width: number; height: number } {
  const vpW = viewportWidth > 0 ? viewportWidth : FALLBACK_VIEWPORT_WIDTH
  const vpH = viewportHeight > 0 ? viewportHeight : FALLBACK_VIEWPORT_HEIGHT
  if (!Number.isFinite(imageWidth) || !Number.isFinite(imageHeight) || imageWidth <= 0 || imageHeight <= 0) {
    return { width: vpW, height: vpH }
  }
  const fitScale = Math.min(1, vpW / imageWidth, vpH / imageHeight)
  return {
    width: Math.max(1, imageWidth * fitScale),
    height: Math.max(1, imageHeight * fitScale),
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function computeActualScale(
  imageWidth: number,
  imageHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): number {
  if (!Number.isFinite(imageWidth) || !Number.isFinite(imageHeight) || imageWidth <= 0 || imageHeight <= 0) {
    return 1
  }
  const fitted = computeFittedImageBox(viewportWidth, viewportHeight, imageWidth, imageHeight)
  const rawScale = imageWidth / Math.max(1, fitted.width)
  return Math.max(1, Math.min(MAX_ACTUAL_ZOOM_SCALE, rawScale))
}

// eslint-disable-next-line react-refresh/only-export-components
export function resolveZoomScale(
  mode: BeforeAfterZoomMode,
  customZoomPercent: number,
  imageWidth: number,
  imageHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): number {
  if (mode === 'fit') return 1
  if (mode === '1:1') {
    return computeActualScale(imageWidth, imageHeight, viewportWidth, viewportHeight)
  }
  return clampZoomPercent(customZoomPercent) / 100
}

// eslint-disable-next-line react-refresh/only-export-components
export function clampPanOffset(
  panX: number,
  panY: number,
  zoomScale: number,
  viewportWidth: number,
  viewportHeight: number,
  imageWidth: number,
  imageHeight: number,
): PanOffset {
  if (!Number.isFinite(zoomScale) || zoomScale <= ZOOMED_EPSILON) {
    return { x: 0, y: 0 }
  }
  const vpW = viewportWidth > 0 ? viewportWidth : FALLBACK_VIEWPORT_WIDTH
  const vpH = viewportHeight > 0 ? viewportHeight : FALLBACK_VIEWPORT_HEIGHT
  const fitted = computeFittedImageBox(vpW, vpH, imageWidth, imageHeight)
  const maxPanX = Math.max(0, (fitted.width * zoomScale - vpW) / 2)
  const maxPanY = Math.max(0, (fitted.height * zoomScale - vpH) / 2)
  const safeX = Number.isFinite(panX) ? panX : 0
  const safeY = Number.isFinite(panY) ? panY : 0
  return {
    x: Math.max(-maxPanX, Math.min(maxPanX, safeX)) || 0,
    y: Math.max(-maxPanY, Math.min(maxPanY, safeY)) || 0,
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function resolvePointerDragMode(isZoomed: boolean, startedOnDividerHandle: boolean): BeforeAfterDragMode {
  if (!isZoomed) return 'split'
  return startedOnDividerHandle ? 'split' : 'pan'
}

function formatSavingsPercent(originalBytes: number, outputBytes: number): { isSaved: boolean; text: string } {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) {
    return { isSaved: true, text: '0.0%' }
  }
  const ratio = ((originalBytes - outputBytes) / originalBytes) * 100
  if (ratio >= 0) {
    return { isSaved: true, text: `${ratio.toFixed(1)}%` }
  }
  return { isSaved: false, text: `${Math.abs(ratio).toFixed(1)}%` }
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildComparisonPillLabels(params: {
  sliderStrings: P1ToolsLocaleStrings['slider']
  originalBytes: number
  outputBytes: number
  width: number
  height: number
  originalWidth?: number
  originalHeight?: number
  keptOriginal?: boolean
}): {
  effOrigW: number
  effOrigH: number
  dimensionsChanged: boolean
  retainedPct: number
  leftPillText: string
  rightPillText: string
} {
  const {
    sliderStrings,
    originalBytes,
    outputBytes,
    width,
    height,
    originalWidth,
    originalHeight,
    keptOriginal = false,
  } = params
  const effOrigW = originalWidth ?? width
  const effOrigH = originalHeight ?? height
  const dimensionsChanged = effOrigW !== width || effOrigH !== height
  const retainedPct = computeRetainedPixelPercent(effOrigW, effOrigH, width, height)
  const savings = formatSavingsPercent(originalBytes, outputBytes)

  const rightDeltaText = keptOriginal
    ? sliderStrings.keptOriginalLabel
    : savings.isSaved
      ? `${sliderStrings.saved} ${savings.text}`
      : `${sliderStrings.larger} +${savings.text}`

  const leftPillText = dimensionsChanged
    ? `${sliderStrings.original} (${effOrigW}×${effOrigH} · ${formatBytes(originalBytes)})`
    : `${sliderStrings.original} (${formatBytes(originalBytes)})`

  const rightPillText = dimensionsChanged
    ? `${sliderStrings.compressed} (${width}×${height} · ${formatBytes(outputBytes)} · ${rightDeltaText})`
    : `${sliderStrings.compressed} (${formatBytes(outputBytes)} · ${rightDeltaText})`

  return {
    effOrigW,
    effOrigH,
    dimensionsChanged,
    retainedPct,
    leftPillText,
    rightPillText,
  }
}

export interface BeforeAfterSliderProps {
  originalSrc: string
  compressedSrc: string
  originalBytes: number
  outputBytes: number
  filename: string
  width: number
  height: number
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  compact?: boolean
  copied?: boolean
  onCopy?: () => void
  onDownload?: () => void
  originalWidth?: number
  originalHeight?: number
  keptOriginal?: boolean
  trimmedOriginalSrc?: string
  isTrimmed?: boolean
  initialZoomMode?: BeforeAfterZoomMode
  initialZoomPercent?: number
  initialViewMode?: BeforeAfterViewMode
}

interface ActiveDragState {
  pointerId: number
  mode: BeforeAfterDragMode
  startClientX: number
  startClientY: number
  startPanX: number
  startPanY: number
}

export function BeforeAfterSlider({
  originalSrc,
  compressedSrc,
  originalBytes,
  outputBytes,
  filename,
  width,
  height,
  locale,
  theme,
  compact = false,
  copied = false,
  onCopy,
  onDownload,
  originalWidth,
  originalHeight,
  keptOriginal = false,
  trimmedOriginalSrc,
  isTrimmed = false,
  initialZoomMode = 'fit',
  initialZoomPercent = 100,
  initialViewMode = 'aligned',
}: BeforeAfterSliderProps) {
  const p1 = getP1ToolsStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<ActiveDragState | null>(null)
  const [splitPercent, setSplitPercent] = useState<number>(50)
  const [zoomMode, setZoomMode] = useState<BeforeAfterZoomMode>(initialZoomMode)
  const [zoomPercent, setZoomPercent] = useState<number>(() => clampZoomPercent(initialZoomPercent))
  const [pan, setPan] = useState<PanOffset>({ x: 0, y: 0 })
  const [dragMode, setDragMode] = useState<BeforeAfterDragMode | null>(null)
  const [viewMode, setViewMode] = useState<BeforeAfterViewMode>(initialViewMode)
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 })

  const canToggleTrimmedView = Boolean(isTrimmed && trimmedOriginalSrc)
  const effectiveViewMode: BeforeAfterViewMode = canToggleTrimmedView ? viewMode : 'aligned'

  const { effOrigW, effOrigH, dimensionsChanged, retainedPct, leftPillText, rightPillText } = buildComparisonPillLabels({
    sliderStrings: p1.slider,
    originalBytes,
    outputBytes,
    width,
    height,
    originalWidth,
    originalHeight,
    keptOriginal,
  })

  const showHeavyDownscaleNote = !isTrimmed && dimensionsChanged && retainedPct < 25
  const showTrimmedCompareNote = canToggleTrimmedView && effectiveViewMode === 'aligned'

  const syncViewportSize = useCallback(() => {
    const el = viewportRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    setViewportSize((prev) =>
      Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
        ? prev
        : { width: rect.width, height: rect.height },
    )
  }, [])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    syncViewportSize()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width: nextW, height: nextH } = entry.contentRect
      if (nextW <= 0 || nextH <= 0) return
      setViewportSize((prev) =>
        Math.abs(prev.width - nextW) < 1 && Math.abs(prev.height - nextH) < 1
          ? prev
          : { width: nextW, height: nextH },
      )
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [effectiveViewMode, syncViewportSize])

  const zoomScale = resolveZoomScale(
    zoomMode,
    zoomPercent,
    width,
    height,
    viewportSize.width,
    viewportSize.height,
  )
  const isZoomed = zoomScale > ZOOMED_EPSILON

  const clampedPan = useMemo(
    () => clampPanOffset(pan.x, pan.y, zoomScale, viewportSize.width, viewportSize.height, width, height),
    [pan.x, pan.y, zoomScale, viewportSize.width, viewportSize.height, width, height],
  )

  const resetToFit = useCallback(() => {
    setZoomMode('fit')
    setZoomPercent(100)
    setPan({ x: 0, y: 0 })
  }, [])

  const selectActualZoom = useCallback(() => {
    syncViewportSize()
    setZoomMode('1:1')
  }, [syncViewportSize])

  const select200Zoom = useCallback(() => {
    syncViewportSize()
    setZoomMode('custom')
    setZoomPercent(200)
  }, [syncViewportSize])

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = viewportRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setSplitPercent(clampSplitPercent(next))
  }, [])

  const clearDragState = useCallback((target: HTMLDivElement | null, pointerId?: number) => {
    if (pointerId !== undefined && target?.hasPointerCapture?.(pointerId)) {
      target.releasePointerCapture?.(pointerId)
    }
    dragStateRef.current = null
    setDragMode(null)
  }, [])

  const handleDividerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    viewportRef.current?.setPointerCapture?.(event.pointerId)
    dragStateRef.current = {
      pointerId: event.pointerId,
      mode: 'split',
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPanX: clampedPan.x,
      startPanY: clampedPan.y,
    }
    setDragMode('split')
    updateSplitFromClientX(event.clientX)
  }

  const handleViewportPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    const nextMode = resolvePointerDragMode(isZoomed, false)
    event.currentTarget.setPointerCapture?.(event.pointerId)
    dragStateRef.current = {
      pointerId: event.pointerId,
      mode: nextMode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPanX: clampedPan.x,
      startPanY: clampedPan.y,
    }
    setDragMode(nextMode)
    if (nextMode === 'split') {
      updateSplitFromClientX(event.clientX)
    }
  }

  const handleSideBySidePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !isZoomed) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    dragStateRef.current = {
      pointerId: event.pointerId,
      mode: 'pan',
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPanX: clampedPan.x,
      startPanY: clampedPan.y,
    }
    setDragMode('pan')
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = dragStateRef.current
    if (!active || active.pointerId !== event.pointerId) return
    if (active.mode === 'split') {
      updateSplitFromClientX(event.clientX)
      return
    }
    const dx = event.clientX - active.startClientX
    const dy = event.clientY - active.startClientY
    setPan(
      clampPanOffset(
        active.startPanX + dx,
        active.startPanY + dy,
        zoomScale,
        viewportSize.width,
        viewportSize.height,
        width,
        height,
      ),
    )
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const active = dragStateRef.current
    if (!active || active.pointerId !== event.pointerId) return
    clearDragState(event.currentTarget, event.pointerId)
  }

  const handleLostPointerCapture = () => {
    dragStateRef.current = null
    setDragMode(null)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = stepSplitByKey(splitPercent, event.key, event.shiftKey)
    if (next === null) return
    event.preventDefault()
    setSplitPercent(next)
  }

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (event.deltaY === 0) return
    event.preventDefault()
    syncViewportSize()
    const currentPct = zoomMode === 'fit' ? 100 : zoomMode === '1:1' ? Math.round(zoomScale * 100) : zoomPercent
    const nextPct = stepZoomFromWheel(currentPct, event.deltaY)
    if (nextPct <= 100) {
      resetToFit()
      return
    }
    setZoomMode('custom')
    setZoomPercent(nextPct)
  }

  const viewportHeightClass = compact ? 'h-[240px]' : 'h-[52vh] min-h-[280px] max-h-[540px]'
  const splitLeftSrc = canToggleTrimmedView && trimmedOriginalSrc ? trimmedOriginalSrc : originalSrc
  const imageTransformStyle = {
    transform: `translate3d(${clampedPan.x}px, ${clampedPan.y}px, 0) scale(${zoomScale})`,
    transformOrigin: 'center center',
  }
  const imageTransitionClass = dragMode === 'pan' ? 'transition-none' : 'transition-transform duration-75'

  const splitViewportCursorClass =
    dragMode === 'pan'
      ? 'cursor-grabbing ring-2 ring-accent'
      : dragMode === 'split'
        ? 'cursor-ew-resize ring-2 ring-accent'
        : isZoomed
          ? 'cursor-grab'
          : 'cursor-ew-resize'

  const sideBySideCursorClass =
    dragMode === 'pan'
      ? 'cursor-grabbing ring-2 ring-accent'
      : isZoomed
        ? 'cursor-grab'
        : 'cursor-default'

  const zoomPercentBadge =
    zoomMode === 'custom' && zoomPercent !== 200
      ? `${zoomPercent}%`
      : zoomMode === '1:1' && Math.round(zoomScale * 100) !== 100
        ? `${Math.round(zoomScale * 100)}%`
        : null

  return (
    <div data-testid="before-after-slider" className="flex w-full flex-col gap-2.5">
      {/* Toolbar: Zoom pills, optional Trimmed View Mode toggle, and Copy / Download actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-semibold ${tokens.textMuted}`}>{p1.slider.zoomLabel}</span>
            <div role="group" aria-label={p1.slider.zoomLabel} className="inline-flex items-center gap-1">
              <button
                type="button"
                data-testid="ba-zoom-100"
                aria-pressed={zoomMode === 'fit'}
                onClick={resetToFit}
                className={`min-h-7 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${tokens.focusRing} ${
                  zoomMode === 'fit' ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                {p1.slider.zoomFit}
              </button>
              <button
                type="button"
                data-testid="ba-zoom-1to1"
                aria-pressed={zoomMode === '1:1'}
                onClick={selectActualZoom}
                className={`min-h-7 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${tokens.focusRing} ${
                  zoomMode === '1:1' ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                {p1.slider.zoomActual}
              </button>
              <button
                type="button"
                data-testid="ba-zoom-200"
                aria-pressed={zoomMode === 'custom' && zoomPercent === 200}
                onClick={select200Zoom}
                className={`min-h-7 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${tokens.focusRing} ${
                  zoomMode === 'custom' && zoomPercent === 200 ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                200%
              </button>
              {zoomPercentBadge && (
                <span
                  data-testid="ba-zoom-indicator"
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${tokens.accentChip}`}
                >
                  {zoomPercentBadge}
                </span>
              )}
            </div>
          </div>

          {canToggleTrimmedView && (
            <div
              role="group"
              aria-label={`${p1.slider.viewModeAligned} / ${p1.slider.viewModeSideBySide}`}
              className={`inline-flex items-center rounded-lg border p-0.5 ${tokens.tabBar}`}
            >
              <button
                type="button"
                data-testid="ba-view-aligned"
                aria-pressed={effectiveViewMode === 'aligned'}
                onClick={() => setViewMode('aligned')}
                className={`min-h-6 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
                  effectiveViewMode === 'aligned' ? tokens.tabActive : tokens.tabIdle
                }`}
              >
                {p1.slider.viewModeAligned}
              </button>
              <button
                type="button"
                data-testid="ba-view-side-by-side"
                aria-pressed={effectiveViewMode === 'side-by-side'}
                onClick={() => setViewMode('side-by-side')}
                className={`min-h-6 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
                  effectiveViewMode === 'side-by-side' ? tokens.tabActive : tokens.tabIdle
                }`}
              >
                {p1.slider.viewModeSideBySide}
              </button>
            </div>
          )}
        </div>

        {(onCopy || onDownload) && (
          <div className="flex items-center gap-1.5">
            {onCopy && (
              <button
                type="button"
                data-testid="ba-copy-image"
                onClick={onCopy}
                className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                  copied ? tokens.privacyBadge : tokens.buttonSecondary
                }`}
              >
                {copied ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-success" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <rect x="5" y="5" width="8" height="8" rx="1.5" />
                    <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" />
                  </svg>
                )}
                <span>{copied ? p1.slider.copied : p1.slider.copyImage}</span>
              </button>
            )}
            {onDownload && (
              <button
                type="button"
                data-testid="ba-download-image"
                onClick={onDownload}
                className={`min-h-8 rounded-lg px-3 py-1 text-xs font-semibold ${tokens.focusRing} ${tokens.buttonPrimary}`}
              >
                {p1.slider.download}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stage: Side-by-Side Full Composition OR Interactive Split Comparison */}
      {effectiveViewMode === 'side-by-side' && canToggleTrimmedView ? (
        <div
          data-testid="ba-side-by-side"
          onPointerDown={handleSideBySidePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onLostPointerCapture={handleLostPointerCapture}
          onDoubleClick={resetToFit}
          onWheel={handleWheel}
          style={{ WebkitUserSelect: 'none' }}
          className={`grid w-full touch-none select-none grid-cols-1 gap-2 rounded-xl sm:grid-cols-2 ${sideBySideCursorClass}`}
        >
          {/* Left Pane: Full Uncropped Original */}
          <div className={`relative w-full overflow-hidden rounded-xl border bg-zinc-950/90 ${viewportHeightClass} ${tokens.border}`}>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
              <img
                src={originalSrc}
                alt={`${p1.slider.original}: ${filename}`}
                data-testid="ba-original-img"
                width={effOrigW}
                height={effOrigH}
                draggable={false}
                style={imageTransformStyle}
                className={`max-h-full max-w-full object-contain ${imageTransitionClass}`}
              />
            </div>
            <span
              data-testid="ba-left-label"
              title={leftPillText}
              className="pointer-events-none absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] truncate rounded-md bg-zinc-950/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-100 backdrop-blur-xs"
            >
              {leftPillText}
            </span>
          </div>

          {/* Right Pane: Trimmed / Compressed Output */}
          <div
            ref={viewportRef}
            className={`relative w-full overflow-hidden rounded-xl border bg-zinc-950/90 ${viewportHeightClass} ${tokens.border}`}
          >
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
              <img
                src={compressedSrc}
                alt={`${p1.slider.compressed}: ${filename}`}
                data-testid="ba-compressed-img"
                width={width}
                height={height}
                draggable={false}
                style={imageTransformStyle}
                className={`max-h-full max-w-full object-contain ${imageTransitionClass}`}
              />
            </div>
            <span
              data-testid="ba-right-label"
              title={rightPillText}
              className="pointer-events-none absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] truncate rounded-md bg-zinc-950/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-100 backdrop-blur-xs"
            >
              {rightPillText}
            </span>
          </div>
        </div>
      ) : (
        <div
          ref={viewportRef}
          role="slider"
          tabIndex={0}
          data-testid="ba-split-viewport"
          aria-label={p1.slider.dividerAriaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(splitPercent)}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onLostPointerCapture={handleLostPointerCapture}
          onDoubleClick={resetToFit}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          style={{ WebkitUserSelect: 'none' }}
          className={`@container relative w-full touch-none select-none overflow-hidden rounded-xl border bg-zinc-950/90 ${viewportHeightClass} ${splitViewportCursorClass} ${tokens.focusRing} ${tokens.border}`}
        >
          {/* Right / Base Layer: Compressed */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <img
              src={compressedSrc}
              alt={`${p1.slider.compressed}: ${filename}`}
              data-testid="ba-compressed-img"
              width={width}
              height={height}
              draggable={false}
              style={imageTransformStyle}
              className={`max-h-full max-w-full object-contain ${imageTransitionClass}`}
            />
          </div>

          {/* Left / Clipped Layer: Original (or Trimmed Original when aligned) */}
          <div
            data-testid="ba-original-layer"
            style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <img
              src={splitLeftSrc}
              alt={`${p1.slider.original}: ${filename}`}
              data-testid="ba-original-img"
              width={width}
              height={height}
              draggable={false}
              style={imageTransformStyle}
              className={`max-h-full max-w-full object-contain ${imageTransitionClass}`}
            />
          </div>

          {/* Vertical Split Line & 36px Interactive Handle */}
          <div
            data-testid="ba-divider-line"
            style={{ left: `${splitPercent}%` }}
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)]"
          >
            <div
              data-testid="ba-divider-handle"
              aria-hidden="true"
              onPointerDown={handleDividerPointerDown}
              onDoubleClick={(event) => event.stopPropagation()}
              style={{ WebkitUserSelect: 'none' }}
              className="pointer-events-auto absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 cursor-ew-resize touch-none select-none"
            >
              <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent-strong text-accent-fg shadow-md">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 pointer-coarse:h-4 pointer-coarse:w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5.5 4.5 2.5 8l3 3.5M10.5 4.5 13.5 8l-3 3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>

          {/* Floating Left & Right Metadata Labels (opposite corners on narrow mobile containers to prevent overlap) */}
          <span
            data-testid="ba-left-label"
            title={leftPillText}
            className="pointer-events-none absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] truncate rounded-md bg-zinc-950/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-100 backdrop-blur-xs @sm:left-2.5 @sm:top-2.5 @sm:max-w-[46%]"
          >
            {leftPillText}
          </span>
          <span
            data-testid="ba-right-label"
            title={rightPillText}
            className="pointer-events-none absolute bottom-2 right-2 z-20 max-w-[calc(100%-1rem)] truncate rounded-md bg-zinc-950/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-100 backdrop-blur-xs @sm:bottom-auto @sm:right-2.5 @sm:top-2.5 @sm:max-w-[50%]"
          >
            {rightPillText}
          </span>
        </div>
      )}

      {showHeavyDownscaleNote && (
        <p
          data-testid="ba-downscale-note"
          role="note"
          className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${tokens.cardMuted} ${tokens.textMuted}`}
        >
          {p1.slider.heavyDownscaleNote(effOrigW, effOrigH, width, height, retainedPct)}
        </p>
      )}

      {showTrimmedCompareNote && (
        <p
          data-testid="ba-trimmed-note"
          role="note"
          className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${tokens.cardMuted} ${tokens.textMuted}`}
        >
          {p1.slider.trimmedCompareNote}
        </p>
      )}

      <p className={`text-[11px] ${tokens.textSubtle}`}>
        <span className="pointer-coarse:hidden">
          {p1.slider.panHint} · {p1.slider.keyboardHint}
        </span>
        <span className="hidden pointer-coarse:inline">{p1.slider.touchHint}</span>
      </p>
    </div>
  )
}
