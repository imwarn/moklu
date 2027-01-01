/**
 * [INPUT]: depends on react, readExifSummary from @/tools/exifReader, DEFAULT_FILM_DARKROOM_PARAMS/FILM_STOCK_PRESETS/BokehMode/FilmDarkroomParams/FilmFramePaper/FilmFrameStyle/FilmStockId/GalleryFrameLayout/computeGalleryFrameLayout/estimateMonocularDepthMap/formatExifCameraCaption/renderDepthColormapRgba/renderFilmDarkroomRgba from @/tools/filmDarkroomEngine, isHeicFile from @/tools/heicDecoder, BUILTIN_LOCAL_MODELS/LocalModelProgressEvent/deleteCachedLocalModel/inspectLocalModelStatus/loadLocalOnnxSession from @/tools/localModelManager, makeSvgImageDataUrl from @/utils/quickPreview, trackFunnelEvent from @/utils/telemetry, canvasUtils, ExifPrivacyBanner, themeTokens, uiPrimitives, useDebouncedValue, types, and ./locales/filmDarkroom
 * [OUTPUT]: exports FilmDarkroomToolProps and FilmDarkroomTool implementing the standalone 100% browser-local Film Color, Halation, Dual-Tier Optical Bokeh (0MB Radial/Tilt-Shift + opt-in ~27MB Depth Anything V2 Small AI), and EXIF Gallery Frame workspace
 * [POS]: standalone extended tool component mounted by ExtendedToolShell inside src/workspace/extended for /film-photo-editor/ routes; zero auto-download, GPS-safe, SSR-safe, light + dark mode
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from 'react'
import { readExifSummary } from '@/tools/exifReader'
import {
  DEFAULT_FILM_DARKROOM_PARAMS,
  FILM_STOCK_PRESETS,
  computeGalleryFrameLayout,
  estimateMonocularDepthMap,
  formatExifCameraCaption,
  renderDepthColormapRgba,
  renderFilmDarkroomRgba,
  type BokehMode,
  type FilmDarkroomParams,
  type FilmFramePaper,
  type FilmFrameStyle,
  type FilmStockId,
  type GalleryFrameLayout,
} from '@/tools/filmDarkroomEngine'
import { isHeicFile } from '@/tools/heicDecoder'
import {
  BUILTIN_LOCAL_MODELS,
  deleteCachedLocalModel,
  inspectLocalModelStatus,
  loadLocalOnnxSession,
  type LocalModelProgressEvent,
} from '@/tools/localModelManager'
import { makeSvgImageDataUrl } from '@/utils/quickPreview'
import { trackFunnelEvent } from '@/utils/telemetry'
import {
  extensionForMime,
  isSupportedImageFile,
  loadHtmlImage,
  readFileAsImageInput,
  stripExtension,
  triggerBlobDownload,
} from '../canvasUtils'
import { ExifPrivacyBanner } from '../ExifPrivacyBanner'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type {
  StudioHandoffPayload,
  WorkspaceImageFormat,
  WorkspaceImageInput,
  WorkspaceLocale,
  WorkspaceTheme,
} from '../types'
import {
  CopyImageButton,
  PreviewBusyOverlay,
  PrivacyBadge,
  SegmentedControl,
  SliderField,
  StudioHandoffButton,
} from '../uiPrimitives'
import { useDebouncedValue } from '../useDebouncedValue'
import {
  getFilmDarkroomStrings,
  hasFilmDarkroomLocale,
  preloadFilmDarkroomLocale,
  type FilmDarkroomStrings,
} from './locales/filmDarkroom'

export interface FilmDarkroomToolProps {
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onOpenInStudio?: (payload: StudioHandoffPayload) => void
}

type DarkroomInspectorTab = 'film' | 'bokeh' | 'frame'

interface CachedRaster {
  readonly sourceUrl: string
  readonly width: number
  readonly height: number
  readonly rgba: Uint8ClampedArray
}

interface CachedDepthState {
  readonly sourceUrl: string
  readonly width: number
  readonly height: number
  readonly depthMap: Float32Array
  readonly heatmapUrl: string
}

interface FrameCaptionState {
  readonly frameStyle: FilmFrameStyle
  readonly paper: FilmFramePaper
  readonly cameraTitle: string
  readonly specsLine: string
  readonly dateStamp: string
  readonly showDate: boolean
  readonly fromExif: boolean
}

const DEPTH_MODEL_SPEC = BUILTIN_LOCAL_MODELS['depth-anything-v2-small']
const MAX_PREVIEW_EDGE = 1120
const MAX_EXPORT_EDGE = 8192
const MAX_EXPORT_PIXELS = 64_000_000

const FILM_STOCK_ORDER: readonly FilmStockId[] = [
  'kodak-gold',
  'portra-soft',
  'fuji-classic',
  'cine-800t',
  'tri-x-mono',
  'none',
]

const FILM_SWATCH_GRADIENTS: Readonly<Record<FilmStockId, string>> = {
  'kodak-gold': 'from-amber-400 via-orange-500 to-rose-700',
  'portra-soft': 'from-rose-200 via-amber-200 to-teal-700',
  'fuji-classic': 'from-emerald-400 via-teal-600 to-slate-800',
  'cine-800t': 'from-red-500 via-amber-400 to-cyan-900',
  'tri-x-mono': 'from-zinc-100 via-zinc-500 to-zinc-950',
  none: 'from-sky-400 via-indigo-400 to-zinc-600',
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5
  return Math.max(0, Math.min(1, v))
}

function createFilmDarkroomSampleInput(): WorkspaceImageInput {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="860" viewBox="0 0 1280 860">
    <defs>
      <linearGradient id="duskSky" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0%" stop-color="#0b132b"/>
        <stop offset="46%" stop-color="#1d2d50"/>
        <stop offset="78%" stop-color="#5c3d58"/>
        <stop offset="100%" stop-color="#c97b63"/>
      </linearGradient>
      <radialGradient id="lampGlowA" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fffdf5" stop-opacity="1"/>
        <stop offset="28%" stop-color="#fde68a" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="#f97316" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="neonSignGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff1f2" stop-opacity="1"/>
        <stop offset="40%" stop-color="#fb7185" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#e11d48" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="wetStreet" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#181824"/>
        <stop offset="100%" stop-color="#090a10"/>
      </linearGradient>
    </defs>

    <!-- Dusk Twilight Sky & Distant Skyline -->
    <rect width="1280" height="620" fill="url(#duskSky)"/>
    <rect x="70" y="250" width="140" height="370" fill="#131b2e"/>
    <rect x="230" y="200" width="175" height="420" fill="#162038"/>
    <rect x="860" y="190" width="190" height="430" fill="#151d33"/>
    <rect x="1070" y="235" width="160" height="385" fill="#11182b"/>

    <!-- Distant Bokeh City Lights (great for testing Optical Bokeh & Halation) -->
    <circle cx="480" cy="390" r="11" fill="#fef08a" opacity="0.88"/>
    <circle cx="534" cy="408" r="8" fill="#fdba74" opacity="0.85"/>
    <circle cx="612" cy="396" r="12" fill="#bae6fd" opacity="0.85"/>
    <circle cx="718" cy="382" r="10" fill="#fda4af" opacity="0.88"/>
    <circle cx="786" cy="412" r="9" fill="#fde047" opacity="0.9"/>
    <circle cx="940" cy="330" r="7" fill="#fef3c7" opacity="0.85"/>
    <circle cx="318" cy="312" r="7" fill="#fed7aa" opacity="0.82"/>

    <!-- Streetlamp Specular Highlights -->
    <line x1="988" y1="260" x2="988" y2="620" stroke="#27272a" stroke-width="10"/>
    <circle cx="988" cy="252" r="62" fill="url(#lampGlowA)"/>
    <circle cx="988" cy="252" r="16" fill="#ffffff"/>

    <line x1="210" y1="305" x2="210" y2="620" stroke="#27272a" stroke-width="8"/>
    <circle cx="210" cy="298" r="48" fill="url(#lampGlowA)"/>
    <circle cx="210" cy="298" r="12" fill="#ffffff"/>

    <!-- Warm Corner Cafe Facade & Neon Sign -->
    <rect x="72" y="395" width="320" height="225" rx="8" fill="#1f2433" stroke="#334155" stroke-width="2"/>
    <rect x="104" y="458" width="168" height="118" rx="4" fill="#fbbf24" opacity="0.86"/>
    <rect x="294" y="458" width="68" height="162" rx="4" fill="#f59e0b" opacity="0.72"/>
    <ellipse cx="226" cy="366" rx="115" ry="42" fill="url(#neonSignGlow)"/>
    <rect x="138" y="344" width="176" height="42" rx="10" fill="#2e101d" stroke="#fda4af" stroke-width="3"/>
    <text x="226" y="372" text-anchor="middle" fill="#fff1f2" font-family="monospace" font-size="22" font-weight="700" letter-spacing="3">KISSA 35</text>

    <!-- Wet Evening Street & Reflections -->
    <rect y="618" width="1280" height="242" fill="url(#wetStreet)"/>
    <ellipse cx="988" cy="716" rx="92" ry="20" fill="#fb923c" opacity="0.32"/>
    <ellipse cx="216" cy="702" rx="130" ry="24" fill="#f59e0b" opacity="0.28"/>
    <ellipse cx="640" cy="686" rx="220" ry="16" fill="#f43f5e" opacity="0.18"/>

    <!-- Foreground Subject (Vintage Camera Photographer Silhouette + Warm Coat Rim Light) -->
    <g>
      <path d="M518 860 C526 655 566 576 638 576 C710 576 752 655 760 860 Z" fill="#292524" stroke="#fdba74" stroke-width="3"/>
      <circle cx="638" cy="494" r="62" fill="#1c1917" stroke="#fed7aa" stroke-width="3"/>
      <rect x="614" y="534" width="84" height="54" rx="10" fill="#3f3f46" stroke="#e4e4e7" stroke-width="2.5"/>
      <circle cx="662" cy="561" r="18" fill="#18181b" stroke="#fbbf24" stroke-width="3"/>
      <circle cx="667" cy="556" r="5" fill="#ffffff"/>
    </g>
  </svg>`
  const dataUrl = makeSvgImageDataUrl(svg)
  return {
    id: 'film-darkroom-sample',
    name: 'moklu-street-night-35mm.svg',
    width: 1280,
    height: 860,
    dataUrl,
    sizeBytes: dataUrl.length,
    mimeType: 'image/svg+xml',
    isDemo: true,
  }
}

const SAMPLE_DEFAULT_CAPTION: FrameCaptionState = {
  frameStyle: 'gallery-bottom',
  paper: 'paper-cream',
  cameraTitle: 'FUJIFILM X100VI',
  specsLine: '23mm f/2.0 · 1/250s · ISO 400',
  dateStamp: '2026.12.31',
  showDate: true,
  fromExif: false,
}

async function decodeImageToRaster(
  dataUrl: string,
  fallbackW: number,
  fallbackH: number,
  maxEdge: number,
  maxPixels = Number.POSITIVE_INFINITY,
): Promise<CachedRaster> {
  const img = await loadHtmlImage(dataUrl)
  const natW = Math.max(1, img.naturalWidth || fallbackW)
  const natH = Math.max(1, img.naturalHeight || fallbackH)
  const edgeScale = Math.min(1, maxEdge / Math.max(natW, natH))
  const pixelScale =
    natW * natH > maxPixels ? Math.sqrt(maxPixels / Math.max(1, natW * natH)) : 1
  const scale = Math.min(edgeScale, pixelScale)
  const width = Math.max(1, Math.round(natW * scale))
  const height = Math.max(1, Math.round(natH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for film darkroom.')
  }
  ctx.drawImage(img, 0, 0, width, height)
  const imgData = ctx.getImageData(0, 0, width, height)
  return {
    sourceUrl: dataUrl,
    width,
    height,
    rgba: new Uint8ClampedArray(imgData.data),
  }
}

function drawFramedDarkroomCanvas(params: {
  photoRgba: Uint8ClampedArray
  photoWidth: number
  photoHeight: number
  caption: FrameCaptionState
  filmCodeBadge: string
  maxEdge?: number
  maxPixels?: number
}): { canvas: HTMLCanvasElement; layout: GalleryFrameLayout } {
  const {
    photoRgba,
    photoWidth,
    photoHeight,
    caption,
    filmCodeBadge,
    maxEdge = MAX_EXPORT_EDGE,
    maxPixels = MAX_EXPORT_PIXELS,
  } = params

  const rawLayout = computeGalleryFrameLayout(
    photoWidth,
    photoHeight,
    caption.frameStyle,
    caption.paper,
  )

  // Put graded photo onto a temporary full-size canvas first
  const photoCanvas = document.createElement('canvas')
  photoCanvas.width = photoWidth
  photoCanvas.height = photoHeight
  const photoCtx = photoCanvas.getContext('2d')
  if (!photoCtx) {
    throw new Error('2D canvas context unavailable for photo layer.')
  }
  const imgData = photoCtx.createImageData(photoWidth, photoHeight)
  imgData.data.set(photoRgba)
  photoCtx.putImageData(imgData, 0, 0)

  const edgeScale = Math.min(1, maxEdge / Math.max(rawLayout.canvasWidth, rawLayout.canvasHeight))
  const area = rawLayout.canvasWidth * rawLayout.canvasHeight
  const pixelScale = area > maxPixels ? Math.sqrt(maxPixels / Math.max(1, area)) : 1
  const outScale = Math.min(edgeScale, pixelScale)

  const layout: GalleryFrameLayout =
    outScale === 1
      ? rawLayout
      : {
          ...rawLayout,
          canvasWidth: Math.max(1, Math.round(rawLayout.canvasWidth * outScale)),
          canvasHeight: Math.max(1, Math.round(rawLayout.canvasHeight * outScale)),
          photoX: Math.round(rawLayout.photoX * outScale),
          photoY: Math.round(rawLayout.photoY * outScale),
          photoWidth: Math.max(1, Math.round(rawLayout.photoWidth * outScale)),
          photoHeight: Math.max(1, Math.round(rawLayout.photoHeight * outScale)),
          captionBarTop: Math.round(rawLayout.captionBarTop * outScale),
          captionBarHeight: Math.round(rawLayout.captionBarHeight * outScale),
        }

  const outCanvas = document.createElement('canvas')
  outCanvas.width = layout.canvasWidth
  outCanvas.height = layout.canvasHeight
  const ctx = outCanvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for framed output.')
  }

  if (layout.frameStyle !== 'none') {
    ctx.fillStyle = layout.backgroundHex
    ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight)
  }

  ctx.drawImage(
    photoCanvas,
    0,
    0,
    photoWidth,
    photoHeight,
    layout.photoX,
    layout.photoY,
    layout.photoWidth,
    layout.photoHeight,
  )

  if (layout.frameStyle === 'polaroid' || layout.frameStyle === 'cinema-matte') {
    ctx.strokeStyle = layout.accentRuleHex
    ctx.lineWidth = Math.max(1, Math.round(Math.min(layout.photoWidth, layout.photoHeight) * 0.0018))
    ctx.strokeRect(layout.photoX, layout.photoY, layout.photoWidth, layout.photoHeight)
  }

  if (layout.frameStyle !== 'none' && layout.captionBarHeight > 0) {
    const barCenterY = layout.captionBarTop + layout.captionBarHeight * 0.52
    const padX =
      layout.frameStyle === 'gallery-bottom'
        ? Math.max(20, Math.round(layout.canvasWidth * 0.036))
        : layout.photoX
    const innerRight = layout.canvasWidth - padX
    const titleSize = Math.max(13, Math.round(layout.captionBarHeight * 0.255))
    const metaSize = Math.max(11, Math.round(layout.captionBarHeight * 0.195))

    const titleText = caption.cameraTitle.trim()
    const specsParts = [caption.specsLine.trim()]
    if (caption.showDate && caption.dateStamp.trim()) {
      specsParts.push(caption.dateStamp.trim())
    }
    const rightMetaText = specsParts.filter(Boolean).join('   |   ')

    if (layout.frameStyle === 'polaroid') {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = layout.primaryTextHex
      ctx.font = `700 ${titleSize}px ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
      if (titleText) {
        ctx.fillText(
          titleText,
          layout.canvasWidth / 2,
          layout.captionBarTop + layout.captionBarHeight * 0.42,
        )
      }
      if (rightMetaText) {
        ctx.fillStyle = layout.secondaryTextHex
        ctx.font = `500 ${metaSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
        ctx.fillText(
          rightMetaText,
          layout.canvasWidth / 2,
          layout.captionBarTop + layout.captionBarHeight * 0.7,
        )
      }
    } else {
      // Gallery bottom bar & 4-side exhibition mat: Left Camera Brand + Accent Film Tag, Right EXIF Exposure Specs
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = layout.primaryTextHex
      ctx.font = `700 ${titleSize}px ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
      let leftCursor = padX
      if (titleText) {
        ctx.fillText(titleText, leftCursor, barCenterY)
        leftCursor += ctx.measureText(titleText).width + Math.round(titleSize * 0.65)
      }

      if (filmCodeBadge && filmCodeBadge !== 'STD') {
        // Subtle vertical accent rule + film code
        ctx.fillStyle = '#E11D48'
        const ruleH = Math.max(10, Math.round(titleSize * 0.85))
        ctx.fillRect(leftCursor, Math.round(barCenterY - ruleH / 2), Math.max(2, Math.round(titleSize * 0.12)), ruleH)
        leftCursor += Math.round(titleSize * 0.48)
        ctx.fillStyle = layout.secondaryTextHex
        ctx.font = `600 ${metaSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
        ctx.fillText(filmCodeBadge, leftCursor, barCenterY)
      }

      if (rightMetaText) {
        ctx.textAlign = 'right'
        ctx.fillStyle = layout.secondaryTextHex
        ctx.font = `500 ${metaSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
        ctx.fillText(rightMetaText, innerRight, barCenterY)
      }
    }
  }

  return { canvas: outCanvas, layout }
}

async function canvasToPreviewUrl(
  canvas: HTMLCanvasElement,
): Promise<{ url: string; revoke: boolean }> {
  if (
    typeof canvas.toBlob === 'function' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png')
    })
    if (blob) {
      return { url: URL.createObjectURL(blob), revoke: true }
    }
  }
  return { url: canvas.toDataURL('image/png'), revoke: false }
}

async function canvasToExportPayload(
  canvas: HTMLCanvasElement,
  format: WorkspaceImageFormat,
  quality: number,
): Promise<{ blob: Blob; dataUrl: string; mimeType: WorkspaceImageFormat }> {
  const qualityArg = format === 'image/png' ? undefined : quality
  const dataUrl = canvas.toDataURL(format, qualityArg)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b)
        else reject(new Error('Canvas encoding returned empty blob.'))
      },
      format,
      qualityArg,
    )
  })
  const actualMime: WorkspaceImageFormat =
    blob.type === 'image/jpeg' || blob.type === 'image/webp' ? blob.type : 'image/png'
  return { blob, dataUrl, mimeType: actualMime }
}

function formatByteProgress(ev: LocalModelProgressEvent | null): string {
  if (!ev) return ''
  const mb = (ev.receivedBytes / (1024 * 1024)).toFixed(1)
  const totalMb = (Math.max(1, ev.totalBytes) / (1024 * 1024)).toFixed(1)
  const pct = Math.round(ev.progress * 100)
  return `${pct}% (${mb} / ${totalMb} MB)`
}

export function FilmDarkroomTool({
  locale,
  theme,
  onOpenInStudio,
}: FilmDarkroomToolProps): ReactElement {
  const tokens = getWorkspaceThemeTokens(theme)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const dragDepthRef = useRef(0)
  const previewRasterRef = useRef<CachedRaster | null>(null)
  const activePreviewUrlRef = useRef<string | null>(null)
  const downloadAbortRef = useRef<AbortController | null>(null)

  const [loadedStrings, setLoadedStrings] = useState<FilmDarkroomStrings | null>(() =>
    getFilmDarkroomStrings(locale),
  )

  useEffect(() => {
    let cancelled = false
    if (hasFilmDarkroomLocale(locale)) {
      const cached = getFilmDarkroomStrings(locale)
      if (cached) {
        Promise.resolve().then(() => {
          if (!cancelled) setLoadedStrings(cached)
        })
      }
      return () => {
        cancelled = true
      }
    }
    void preloadFilmDarkroomLocale(locale).then((dict) => {
      if (!cancelled) setLoadedStrings(dict)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const s =
    (hasFilmDarkroomLocale(locale) ? getFilmDarkroomStrings(locale) : null) ?? loadedStrings

  const [image, setImage] = useState<WorkspaceImageInput>(() => createFilmDarkroomSampleInput())
  const [activeTab, setActiveTab] = useState<DarkroomInspectorTab>('film')
  const [params, setParams] = useState<FilmDarkroomParams>(() => ({
    ...DEFAULT_FILM_DARKROOM_PARAMS,
  }))
  const [caption, setCaption] = useState<FrameCaptionState>(() => ({
    ...SAMPLE_DEFAULT_CAPTION,
  }))
  const [comparingOriginal, setComparingOriginal] = useState(false)
  const [showDepthOverlay, setShowDepthOverlay] = useState(false)

  // Local AI Depth Anything V2 Small state (consent-gated, never auto-downloaded!)
  const [aiDepthCached, setAiDepthCached] = useState(false)
  const [downloadingAi, setDownloadingAi] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState<LocalModelProgressEvent | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [cachedDepth, setCachedDepth] = useState<CachedDepthState | null>(null)

  // Rendered preview state
  const [renderedState, setRenderedState] = useState<{
    signature: string
    sourceUrl: string
    previewUrl: string
    layout: GalleryFrameLayout
  } | null>(null)

  // Export & file ingestion state
  const [format, setFormat] = useState<WorkspaceImageFormat>('image/jpeg')
  const [qualityPercent, setQualityPercent] = useState<number>(94)
  const [draggingOver, setDraggingOver] = useState(false)
  const [heicDecoding, setHeicDecoding] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const debouncedParams = useDebouncedValue(params, 55)
  const debouncedCaption = useDebouncedValue(caption, 70)
  const imageList = useMemo(() => [image], [image])

  const effectiveBokehMode: BokehMode =
    debouncedParams.bokehMode === 'ai-depth' && !aiDepthCached && cachedDepth?.sourceUrl !== image.dataUrl
      ? 'radial'
      : debouncedParams.bokehMode

  const renderSignature = useMemo(() => {
    const p = debouncedParams
    const c = debouncedCaption
    const hasDepth = cachedDepth?.sourceUrl === image.dataUrl ? 'd1' : 'd0'
    return [
      image.dataUrl,
      p.filmStock,
      p.filmStrength.toFixed(2),
      p.exposureEv.toFixed(2),
      p.warmth.toFixed(2),
      p.halationAmount.toFixed(2),
      p.grainAmount.toFixed(2),
      p.vignetteAmount.toFixed(2),
      effectiveBokehMode,
      p.bokehAmount.toFixed(2),
      p.focusX.toFixed(3),
      p.focusY.toFixed(3),
      p.focusRange.toFixed(2),
      (p.tiltAngleDeg ?? 0).toFixed(0),
      hasDepth,
      c.frameStyle,
      c.paper,
      c.cameraTitle,
      c.specsLine,
      c.showDate ? c.dateStamp : '',
    ].join('|')
  }, [cachedDepth?.sourceUrl, debouncedCaption, debouncedParams, effectiveBokehMode, image.dataUrl])

  // Zero-network Cache API status check on mount
  useEffect(() => {
    let cancelled = false
    void inspectLocalModelStatus(DEPTH_MODEL_SPEC)
      .then((status) => {
        if (cancelled) return
        setAiDepthCached(status.cached || status.sessionWarm)
      })
      .catch(() => {
        // Ignore restricted storage environments
      })
    return () => {
      cancelled = true
      downloadAbortRef.current?.abort()
    }
  }, [])

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (activePreviewUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activePreviewUrlRef.current)
        activePreviewUrlRef.current = null
      }
    }
  }, [])

  // Compute cached AI depth map automatically ONLY when aiDepthCached is already true and user selected 'ai-depth'
  useEffect(() => {
    if (
      params.bokehMode !== 'ai-depth' ||
      !aiDepthCached ||
      cachedDepth?.sourceUrl === image.dataUrl ||
      typeof document === 'undefined' ||
      typeof Image === 'undefined'
    ) {
      return
    }

    let cancelled = false
    const run = async () => {
      let base = previewRasterRef.current
      if (!base || base.sourceUrl !== image.dataUrl) {
        base = await decodeImageToRaster(image.dataUrl, image.width, image.height, MAX_PREVIEW_EDGE)
        if (cancelled) return
        previewRasterRef.current = base
      }
      const est = await estimateMonocularDepthMap(base.rgba, base.width, base.height, {
        userInitiated: false,
      })
      if (cancelled) return

      const heatRgba = renderDepthColormapRgba(est.depthMap, est.width, est.height)
      const heatCanvas = document.createElement('canvas')
      heatCanvas.width = est.width
      heatCanvas.height = est.height
      const heatCtx = heatCanvas.getContext('2d')
      let heatmapUrl = ''
      if (heatCtx) {
        const hd = heatCtx.createImageData(est.width, est.height)
        hd.data.set(heatRgba)
        heatCtx.putImageData(hd, 0, 0)
        heatmapUrl = heatCanvas.toDataURL('image/png')
      }
      setCachedDepth({
        sourceUrl: image.dataUrl,
        width: est.width,
        height: est.height,
        depthMap: est.depthMap,
        heatmapUrl,
      })
    }

    void run().catch(() => {
      if (!cancelled) {
        setParams((prev) => ({ ...prev, bokehMode: 'radial' }))
      }
    })
    return () => {
      cancelled = true
    }
  }, [aiDepthCached, cachedDepth?.sourceUrl, image.dataUrl, image.height, image.width, params.bokehMode])

  // Asynchronous live darkroom + frame preview pass
  useEffect(() => {
    if (
      typeof document === 'undefined' ||
      typeof Image === 'undefined' ||
      renderedState?.signature === renderSignature
    ) {
      return
    }

    let cancelled = false
    const run = async () => {
      if (typeof requestAnimationFrame === 'function') {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve())
        })
      }
      if (cancelled) return

      let base = previewRasterRef.current
      if (!base || base.sourceUrl !== image.dataUrl) {
        base = await decodeImageToRaster(image.dataUrl, image.width, image.height, MAX_PREVIEW_EDGE)
        if (cancelled) return
        previewRasterRef.current = base
      }

      const preDepth =
        cachedDepth && cachedDepth.sourceUrl === image.dataUrl ? cachedDepth : null

      const darkroom = await renderFilmDarkroomRgba(
        base.rgba,
        base.width,
        base.height,
        {
          ...debouncedParams,
          bokehMode: effectiveBokehMode,
        },
        {
          userInitiated: false,
          precomputedDepthMap: preDepth?.depthMap ?? null,
          precomputedDepthWidth: preDepth?.width,
          precomputedDepthHeight: preDepth?.height,
        },
      )
      if (cancelled) return

      const stockMeta = FILM_STOCK_PRESETS[debouncedParams.filmStock] ?? FILM_STOCK_PRESETS['kodak-gold']
      const { canvas, layout } = drawFramedDarkroomCanvas({
        photoRgba: darkroom.rgba,
        photoWidth: darkroom.width,
        photoHeight: darkroom.height,
        caption: debouncedCaption,
        filmCodeBadge: stockMeta.code,
        maxEdge: MAX_PREVIEW_EDGE + 320,
      })

      const encoded = await canvasToPreviewUrl(canvas)
      if (cancelled) {
        if (encoded.revoke && typeof URL !== 'undefined') {
          URL.revokeObjectURL(encoded.url)
        }
        return
      }

      if (activePreviewUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activePreviewUrlRef.current)
      }
      activePreviewUrlRef.current = encoded.revoke ? encoded.url : null

      setRenderedState({
        signature: renderSignature,
        sourceUrl: image.dataUrl,
        previewUrl: encoded.url,
        layout,
      })
    }

    void run().catch(() => {
      // Keep previous frame on transient cancel/error
    })

    return () => {
      cancelled = true
    }
  }, [
    cachedDepth,
    debouncedCaption,
    debouncedParams,
    effectiveBokehMode,
    image.dataUrl,
    image.height,
    image.width,
    renderSignature,
    renderedState?.signature,
  ])

  const handleSelectStock = useCallback((stockId: FilmStockId) => {
    const preset = FILM_STOCK_PRESETS[stockId]
    setParams((prev) => ({
      ...prev,
      filmStock: stockId,
      halationAmount: preset.defaultHalation,
      grainAmount: preset.defaultGrain,
    }))
  }, [])

  const handleResetLook = useCallback(() => {
    setParams({ ...DEFAULT_FILM_DARKROOM_PARAMS })
    setShowDepthOverlay(false)
    setComparingOriginal(false)
  }, [])

  const handleRestoreSample = useCallback(() => {
    setErrorMsg(null)
    previewRasterRef.current = null
    setCachedDepth(null)
    setShowDepthOverlay(false)
    setComparingOriginal(false)
    setImage(createFilmDarkroomSampleInput())
    setCaption({ ...SAMPLE_DEFAULT_CAPTION })
  }, [])

  const ingestFile = useCallback(
    async (file: File) => {
      if (!s) return
      if (!isSupportedImageFile(file)) {
        setErrorMsg(s.invalidFileError)
        trackFunnelEvent('format_rejected', { tool: 'film-darkroom', mime: file.type || 'unknown' })
        return
      }
      setErrorMsg(null)
      const heic = isHeicFile(file)
      if (heic) setHeicDecoding(true)
      try {
        const [loaded, exif] = await Promise.all([
          readFileAsImageInput(file, 'film-photo.jpg', {
            onHeicStage: (stage) => {
              setHeicDecoding(stage !== 'done')
            },
          }),
          readExifSummary(file),
        ])
        previewRasterRef.current = null
        setCachedDepth(null)
        setShowDepthOverlay(false)
        setComparingOriginal(false)
        setImage(loaded)

        const formatted = formatExifCameraCaption(exif, {
          cameraTitle: '35mm Film Camera',
          specsLine: 'f/2.0 · 1/250s · ISO 200',
          dateStamp: '',
        })
        setCaption((prev) => ({
          ...prev,
          cameraTitle: formatted.cameraTitle,
          specsLine: formatted.specsLine,
          dateStamp: formatted.dateStamp,
          fromExif: formatted.fromExif,
        }))

        const dotIdx = file.name.lastIndexOf('.')
        const ext = dotIdx > 0 ? file.name.slice(dotIdx + 1).toLowerCase() : 'image'
        trackFunnelEvent('image_loaded', { tool: 'film-darkroom', ext })
      } catch {
        setErrorMsg(s.decodeError)
      } finally {
        setHeicDecoding(false)
      }
    },
    [s],
  )

  // Global clipboard paste (Cmd/Ctrl+V) & Space Hold-to-Compare
  useEffect(() => {
    if (typeof window === 'undefined') return
    const isEditable = (target: EventTarget | null) => {
      const el = target as HTMLElement | null
      return Boolean(
        el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable),
      )
    }

    const onPaste = (event: ClipboardEvent) => {
      if (isEditable(event.target)) return
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.kind !== 'file') continue
        const file = item.getAsFile()
        if (file) {
          event.preventDefault()
          void ingestFile(file)
          return
        }
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditable(event.target)) return
      if (event.code === 'Space') {
        event.preventDefault()
        setComparingOriginal(true)
      }
    }

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setComparingOriginal(false)
      }
    }

    window.addEventListener('paste', onPaste)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [ingestFile])

  // Consent-gated AI Depth download & execution
  const handleEnableOrDownloadAiDepth = useCallback(async () => {
    if (!s || downloadingAi) return
    setAiNotice(null)

    if (aiDepthCached) {
      setParams((prev) => ({
        ...prev,
        bokehMode: 'ai-depth',
        bokehAmount: Math.max(0.35, prev.bokehAmount),
      }))
      return
    }

    const controller = new AbortController()
    downloadAbortRef.current = controller
    setDownloadingAi(true)
    setDownloadProgress({
      stage: 'checking-cache',
      progress: 0,
      receivedBytes: 0,
      totalBytes: DEPTH_MODEL_SPEC.estimatedBytes,
    })

    try {
      await loadLocalOnnxSession(DEPTH_MODEL_SPEC, {
        userInitiated: true,
        signal: controller.signal,
        onProgress: (ev) => {
          setDownloadProgress(ev)
        },
      })
      setAiDepthCached(true)
      setParams((prev) => ({
        ...prev,
        bokehMode: 'ai-depth',
        bokehAmount: Math.max(0.45, prev.bokehAmount),
      }))
    } catch (err) {
      const isAbort =
        (err instanceof Error && err.name === 'AbortError') || controller.signal.aborted
      if (!isAbort) {
        setAiNotice(s.aiUnavailableHint)
        setParams((prev) => ({
          ...prev,
          bokehMode: prev.bokehMode === 'ai-depth' ? 'radial' : prev.bokehMode,
        }))
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null
      }
      setDownloadingAi(false)
      setDownloadProgress(null)
    }
  }, [aiDepthCached, downloadingAi, s])

  const handleCancelAiDownload = useCallback(() => {
    downloadAbortRef.current?.abort()
    downloadAbortRef.current = null
    setDownloadingAi(false)
    setDownloadProgress(null)
  }, [])

  const handleClearAiCache = useCallback(async () => {
    setAiNotice(null)
    setAiDepthCached(false)
    setCachedDepth(null)
    setShowDepthOverlay(false)
    setParams((prev) => ({
      ...prev,
      bokehMode: prev.bokehMode === 'ai-depth' ? 'radial' : prev.bokehMode,
    }))
    await deleteCachedLocalModel(DEPTH_MODEL_SPEC)
  }, [])

  // Click / drag on photo preview to move optical focal point (mapped accurately inside framed photo rect)
  const activeLayout = useMemo(
    () =>
      renderedState && renderedState.sourceUrl === image.dataUrl
        ? renderedState.layout
        : computeGalleryFrameLayout(image.width, image.height, caption.frameStyle, caption.paper),
    [caption.frameStyle, caption.paper, image.dataUrl, image.height, image.width, renderedState],
  )

  const updateFocusFromPointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const el = stageRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const relCanvasX = (event.clientX - rect.left) / rect.width
      const relCanvasY = (event.clientY - rect.top) / rect.height

      const photoLeft = activeLayout.photoX / Math.max(1, activeLayout.canvasWidth)
      const photoTop = activeLayout.photoY / Math.max(1, activeLayout.canvasHeight)
      const photoW = activeLayout.photoWidth / Math.max(1, activeLayout.canvasWidth)
      const photoH = activeLayout.photoHeight / Math.max(1, activeLayout.canvasHeight)

      const fx = clamp01((relCanvasX - photoLeft) / Math.max(0.01, photoW))
      const fy = clamp01((relCanvasY - photoTop) / Math.max(0.01, photoH))
      setParams((prev) => ({
        ...prev,
        focusX: fx,
        focusY: fy,
      }))
    },
    [activeLayout],
  )

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || params.bokehMode === 'off') return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    updateFocusFromPointer(event)
  }

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (params.bokehMode === 'off') return
    if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) return
    updateFocusFromPointer(event)
  }

  const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  // Full-resolution export renderer (100% browser-local, strips all raw GPS/EXIF binary blocks)
  const renderFullResolutionOutput = useCallback(
    async (targetFormat: WorkspaceImageFormat = format) => {
      const fullRaster = await decodeImageToRaster(
        image.dataUrl,
        image.width,
        image.height,
        MAX_EXPORT_EDGE,
        MAX_EXPORT_PIXELS,
      )
      const preDepth =
        cachedDepth && cachedDepth.sourceUrl === image.dataUrl ? cachedDepth : null

      const darkroom = await renderFilmDarkroomRgba(
        fullRaster.rgba,
        fullRaster.width,
        fullRaster.height,
        {
          ...params,
          bokehMode:
            params.bokehMode === 'ai-depth' && !aiDepthCached && !preDepth
              ? 'radial'
              : params.bokehMode,
        },
        {
          userInitiated: false,
          precomputedDepthMap: preDepth?.depthMap ?? null,
          precomputedDepthWidth: preDepth?.width,
          precomputedDepthHeight: preDepth?.height,
        },
      )

      const stockMeta = FILM_STOCK_PRESETS[params.filmStock] ?? FILM_STOCK_PRESETS['kodak-gold']
      const { canvas, layout } = drawFramedDarkroomCanvas({
        photoRgba: darkroom.rgba,
        photoWidth: darkroom.width,
        photoHeight: darkroom.height,
        caption,
        filmCodeBadge: stockMeta.code,
        maxEdge: MAX_EXPORT_EDGE,
        maxPixels: MAX_EXPORT_PIXELS,
      })

      const encoded = await canvasToExportPayload(canvas, targetFormat, qualityPercent / 100)
      return {
        ...encoded,
        width: layout.canvasWidth,
        height: layout.canvasHeight,
      }
    },
    [aiDepthCached, cachedDepth, caption, format, image.dataUrl, image.height, image.width, params, qualityPercent],
  )

  const handleDownload = async () => {
    if (!s || isExporting || isCopying) return
    setIsExporting(true)
    setErrorMsg(null)
    try {
      const rendered = await renderFullResolutionOutput(format)
      const ext = extensionForMime(rendered.mimeType)
      const stem = stripExtension(image.name) || 'moklu-film'
      triggerBlobDownload(rendered.blob, `${stem}-${params.filmStock}.${ext}`)
      trackFunnelEvent('export_completed', {
        tool: 'film-darkroom',
        stock: params.filmStock,
        bokeh: params.bokehMode,
        frame: caption.frameStyle,
        mime: rendered.mimeType,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setIsExporting(false)
    }
  }

  const getCopyTarget = useCallback(async () => {
    const rendered = await renderFullResolutionOutput('image/png')
    return { blob: rendered.blob, previewDataUrl: rendered.dataUrl }
  }, [renderFullResolutionOutput])

  const handleOpenInStudio = async () => {
    if (!onOpenInStudio || !s || isExporting || isCopying) return
    setIsExporting(true)
    setErrorMsg(null)
    try {
      const rendered = await renderFullResolutionOutput('image/png')
      trackFunnelEvent('studio_handoff', {
        tool: 'film-darkroom',
        stock: params.filmStock,
      })
      onOpenInStudio({
        images: [
          {
            dataUrl: rendered.dataUrl,
            name: `${stripExtension(image.name) || 'film'}-darkroom.png`,
            width: rendered.width,
            height: rendered.height,
          },
        ],
        mode: 'canvas',
        slideWidth: rendered.width,
        slideHeight: rendered.height,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setIsExporting(false)
    }
  }

  // Drag & drop handlers
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current += 1
    setDraggingOver(true)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setDraggingOver(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current = 0
    setDraggingOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void ingestFile(file)
  }

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void ingestFile(file)
    e.target.value = ''
  }

  if (!s) {
    return (
      <div
        data-theme={theme}
        data-testid="film-darkroom-loading"
        className={`flex min-h-[420px] items-center justify-center rounded-2xl border p-6 ${tokens.shell}`}
      >
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent"
        />
      </div>
    )
  }

  const hasValidPreview = renderedState !== null && renderedState.sourceUrl === image.dataUrl
  const canRenderInBrowser = typeof document !== 'undefined' && typeof Image !== 'undefined'
  const isDeveloping = canRenderInBrowser && renderedState?.signature !== renderSignature
  const hasActiveDepthHeatmap =
    showDepthOverlay &&
    cachedDepth !== null &&
    cachedDepth.sourceUrl === image.dataUrl &&
    Boolean(cachedDepth.heatmapUrl)

  const displayedSrc = hasActiveDepthHeatmap
    ? cachedDepth.heatmapUrl
    : comparingOriginal || !hasValidPreview
      ? image.dataUrl
      : renderedState.previewUrl

  const stageAspectW =
    comparingOriginal || hasActiveDepthHeatmap ? image.width : activeLayout.canvasWidth
  const stageAspectH =
    comparingOriginal || hasActiveDepthHeatmap ? image.height : activeLayout.canvasHeight

  // Focal reticle coordinates mapped onto displayed canvas
  const reticleX =
    comparingOriginal || hasActiveDepthHeatmap
      ? params.focusX * 100
      : ((activeLayout.photoX + params.focusX * activeLayout.photoWidth) /
          Math.max(1, activeLayout.canvasWidth)) *
        100
  const reticleY =
    comparingOriginal || hasActiveDepthHeatmap
      ? params.focusY * 100
      : ((activeLayout.photoY + params.focusY * activeLayout.photoHeight) /
          Math.max(1, activeLayout.canvasHeight)) *
        100

  const isBusy = isExporting || isCopying || heicDecoding

  return (
    <div
      data-theme={theme}
      data-testid="film-darkroom-tool"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-2xl border p-3 sm:p-4 ${tokens.shell}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif"
        onChange={handleFileInputChange}
        data-testid="film-darkroom-file-input"
        className="hidden"
      />

      {draggingOver && (
        <div
          data-testid="film-darkroom-drop-overlay"
          className="pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-accent-soft/95 p-6 text-center backdrop-blur-xs"
        >
          <p className="text-base font-semibold text-accent-text">{s.dropOverlayTitle}</p>
          <p className={`mt-1 text-xs ${tokens.textMuted}`}>{s.dropOverlayHint}</p>
        </div>
      )}

      {/* Top Action Ribbon */}
      <div className={`flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 ${tokens.border}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="film-darkroom-upload-btn"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${tokens.buttonPrimary} ${tokens.focusRing}`}
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M10 13V4m0 0-3.5 3.5M10 4l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 14v1.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V14" strokeLinecap="round" />
            </svg>
            <span>{s.uploadImage}</span>
          </button>

          <button
            type="button"
            onClick={handleRestoreSample}
            data-testid="film-darkroom-sample-btn"
            className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
          >
            {s.restoreSample}
          </button>

          <PrivacyBadge theme={theme} label={s.privacyBadge} />

          {image.isDemo && (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tokens.cardMuted} ${tokens.textMuted}`}>
              {s.sampleActiveBadge}
            </span>
          )}

          {caption.fromExif && (
            <span
              data-testid="film-darkroom-exif-badge"
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tokens.accentChip}`}
            >
              {s.exifDetectedBadge}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {cachedDepth && cachedDepth.sourceUrl === image.dataUrl && (
            <button
              type="button"
              data-testid="film-darkroom-depth-toggle"
              aria-pressed={showDepthOverlay}
              onClick={() => setShowDepthOverlay((v) => !v)}
              className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                showDepthOverlay ? tokens.pillActive : tokens.pillIdle
              }`}
            >
              {showDepthOverlay ? s.hideDepthMap : s.showDepthMap}
            </button>
          )}

          <button
            type="button"
            data-testid="film-darkroom-reset-btn"
            onClick={handleResetLook}
            className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
          >
            {s.resetParams}
          </button>

          <button
            type="button"
            data-testid="film-darkroom-compare-btn"
            aria-pressed={comparingOriginal}
            onPointerDown={() => setComparingOriginal(true)}
            onPointerUp={() => setComparingOriginal(false)}
            onPointerLeave={() => setComparingOriginal(false)}
            onPointerCancel={() => setComparingOriginal(false)}
            className={`inline-flex min-h-8 select-none items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${
              comparingOriginal ? tokens.pillActive : tokens.pillIdle
            }`}
          >
            {s.compareHold}
          </button>

          <span className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${tokens.card} ${tokens.textSubtle}`}>
            {image.width} × {image.height}
          </span>
        </div>
      </div>

      {heicDecoding && (
        <div
          role="status"
          aria-live="polite"
          data-testid="film-darkroom-heic-status"
          className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${tokens.busyPill}`}
        >
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
          <span>{s.heicDecoding}</span>
        </div>
      )}

      {errorMsg && (
        <p role="alert" data-testid="film-darkroom-error" className={`mt-2.5 text-xs font-medium ${tokens.errorText}`}>
          {errorMsg}
        </p>
      )}

      {/* Main 2-Column Darkroom Layout */}
      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Stage (7 cols) */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className={`rounded-2xl border p-3 sm:p-4 ${tokens.stage}`}>
            <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-black/10 p-2 sm:p-3">
              {(isBusy || isDeveloping) && (
                <PreviewBusyOverlay theme={theme} label={s.downloadingBtn} />
              )}

              {comparingOriginal && (
                <span
                  data-testid="film-darkroom-comparing-badge"
                  className="pointer-events-none absolute left-3 top-3 z-10 rounded-full border border-accent/40 bg-accent-soft/95 px-2.5 py-0.5 text-[11px] font-semibold text-accent-text backdrop-blur-xs"
                >
                  {s.comparingOriginalBadge}
                </span>
              )}

              {hasActiveDepthHeatmap && !comparingOriginal && (
                <span
                  data-testid="film-darkroom-depth-badge"
                  className="pointer-events-none absolute left-3 top-3 z-10 rounded-full border border-accent/40 bg-accent-soft/95 px-2.5 py-0.5 text-[11px] font-semibold text-accent-text backdrop-blur-xs"
                >
                  {s.depthOverlayBadge}
                </span>
              )}

              <div
                ref={stageRef}
                role="application"
                aria-label={s.canvasAriaLabel}
                data-testid="film-darkroom-stage"
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                style={{
                  aspectRatio: `${stageAspectW} / ${stageAspectH}`,
                  touchAction: params.bokehMode !== 'off' ? 'none' : 'auto',
                }}
                className={`relative max-h-[64vh] w-full select-none ${
                  params.bokehMode !== 'off' ? 'cursor-crosshair' : 'cursor-default'
                }`}
              >
                <img
                  src={displayedSrc}
                  alt={image.name}
                  draggable={false}
                  className="h-full w-full object-contain pointer-events-none select-none"
                />

                {params.bokehMode !== 'off' && !comparingOriginal && (
                  <div
                    aria-hidden="true"
                    data-testid="film-darkroom-focus-reticle"
                    style={{
                      left: `${reticleX}%`,
                      top: `${reticleY}%`,
                    }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-300 bg-black/25 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]">
                      <span className="h-2 w-2 rounded-full bg-amber-300" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <p className={`mt-3 text-xs leading-relaxed ${tokens.textSubtle}`}>
              {s.focusTapHint}
            </p>

            <ExifPrivacyBanner theme={theme} locale={locale} images={imageList} className="mt-3" />
          </div>
        </div>

        {/* Right Inspector: 3 Clean Tabs (Film & Halation / Optical Bokeh / EXIF Frame) + Export Footer */}
        <div className={`flex flex-col justify-between gap-5 rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${tokens.card}`}>
          <div className="space-y-4">
            {/* 3-Tab Switcher */}
            <div
              role="tablist"
              aria-label={s.toolTitle}
              className={`grid grid-cols-3 gap-1 rounded-xl border p-1 ${tokens.cardMuted}`}
            >
              {(
                [
                  ['film', s.tabFilm],
                  ['bokeh', s.tabBokeh],
                  ['frame', s.tabFrame],
                ] as const
              ).map(([tabId, label]) => {
                const selected = activeTab === tabId
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-testid={`film-darkroom-tab-${tabId}`}
                    onClick={() => setActiveTab(tabId)}
                    className={`min-h-8 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                      selected ? tokens.pillActive : tokens.textMuted
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            {/* TAB 1: Physical Film Stock, Halation & Organic Silver Grain */}
            {activeTab === 'film' && (
              <div data-testid="film-darkroom-panel-film" className="space-y-3.5">
                <div>
                  <div className={`mb-2 text-xs font-semibold ${tokens.text}`}>
                    {s.filmStockHeading}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {FILM_STOCK_ORDER.map((stockId) => {
                      const active = params.filmStock === stockId
                      const meta = s.stocks[stockId]
                      const preset = FILM_STOCK_PRESETS[stockId]
                      return (
                        <button
                          key={stockId}
                          type="button"
                          data-testid={`film-stock-${stockId}`}
                          aria-pressed={active}
                          onClick={() => handleSelectStock(stockId)}
                          className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${tokens.focusRing} ${
                            active ? tokens.pillActive : tokens.pillIdle
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 h-7 w-2.5 shrink-0 rounded-full bg-gradient-to-b ${FILM_SWATCH_GRADIENTS[stockId]}`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold">{meta.name}</span>
                              <span className="shrink-0 font-mono text-[10px] opacity-75">
                                {preset.isoBadge}
                              </span>
                            </span>
                            <span className={`mt-0.5 block truncate text-[11px] ${active ? 'text-white/85' : tokens.textSubtle}`}>
                              {meta.subtitle}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {params.filmStock !== 'none' && (
                  <SliderField
                    theme={theme}
                    label={s.filmStrengthLabel}
                    value={Math.round(params.filmStrength * 100)}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(pct) =>
                      setParams((prev) => ({ ...prev, filmStrength: pct / 100 }))
                    }
                  />
                )}

                <SliderField
                  theme={theme}
                  label={s.exposureLabel}
                  value={Math.round(params.exposureEv * 100)}
                  min={-120}
                  max={120}
                  step={5}
                  formatValue={(val) => `${val > 0 ? '+' : ''}${(val / 100).toFixed(2)} EV`}
                  onChange={(val) =>
                    setParams((prev) => ({ ...prev, exposureEv: val / 100 }))
                  }
                />

                <SliderField
                  theme={theme}
                  label={s.warmthLabel}
                  value={Math.round(params.warmth * 100)}
                  min={-100}
                  max={100}
                  unit=""
                  onChange={(val) =>
                    setParams((prev) => ({ ...prev, warmth: val / 100 }))
                  }
                />

                <SliderField
                  theme={theme}
                  label={s.halationLabel}
                  value={Math.round(params.halationAmount * 100)}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(pct) =>
                    setParams((prev) => ({ ...prev, halationAmount: pct / 100 }))
                  }
                />

                <SliderField
                  theme={theme}
                  label={s.grainLabel}
                  value={Math.round(params.grainAmount * 100)}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(pct) =>
                    setParams((prev) => ({ ...prev, grainAmount: pct / 100 }))
                  }
                />

                <SliderField
                  theme={theme}
                  label={s.vignetteLabel}
                  value={Math.round(params.vignetteAmount * 100)}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(pct) =>
                    setParams((prev) => ({ ...prev, vignetteAmount: pct / 100 }))
                  }
                />
              </div>
            )}

            {/* TAB 2: Dual-Tier Optical Bokeh (0MB Radial / Tilt-Shift + Opt-in ~27MB Depth Anything V2 Small) */}
            {activeTab === 'bokeh' && (
              <div data-testid="film-darkroom-panel-bokeh" className="space-y-4">
                <div>
                  <div className={`mb-2 text-xs font-semibold ${tokens.text}`}>
                    {s.bokehModeLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['off', s.bokehOff],
                        ['radial', s.bokehRadial],
                        ['tilt-shift', s.bokehTiltShift],
                        ['ai-depth', s.bokehAiDepth],
                      ] as const
                    ).map(([modeId, label]) => {
                      const active = params.bokehMode === modeId
                      return (
                        <button
                          key={modeId}
                          type="button"
                          data-testid={`film-bokeh-mode-${modeId}`}
                          aria-pressed={active}
                          onClick={() => {
                            if (modeId === 'ai-depth' && !aiDepthCached) {
                              void handleEnableOrDownloadAiDepth()
                              return
                            }
                            setParams((prev) => ({
                              ...prev,
                              bokehMode: modeId,
                              bokehAmount:
                                modeId !== 'off' && prev.bokehAmount < 0.1
                                  ? 0.45
                                  : prev.bokehAmount,
                            }))
                          }}
                          className={`min-h-8 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                            active ? tokens.pillActive : tokens.pillIdle
                          }`}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {params.bokehMode !== 'off' && (
                  <>
                    <SliderField
                      theme={theme}
                      label={s.bokehAmountLabel}
                      value={Math.round(params.bokehAmount * 100)}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(pct) =>
                        setParams((prev) => ({ ...prev, bokehAmount: pct / 100 }))
                      }
                    />

                    <SliderField
                      theme={theme}
                      label={s.focusRangeLabel}
                      value={Math.round(params.focusRange * 100)}
                      min={5}
                      max={55}
                      unit="%"
                      onChange={(pct) =>
                        setParams((prev) => ({ ...prev, focusRange: pct / 100 }))
                      }
                    />

                    {params.bokehMode === 'tilt-shift' && (
                      <SliderField
                        theme={theme}
                        label={s.tiltAngleLabel}
                        value={Math.round(params.tiltAngleDeg ?? 0)}
                        min={-45}
                        max={45}
                        unit="°"
                        onChange={(deg) =>
                          setParams((prev) => ({ ...prev, tiltAngleDeg: deg }))
                        }
                      />
                    )}
                  </>
                )}

                {/* Consent-Gated Local Depth Anything V2 Small Card */}
                <div
                  data-testid="film-darkroom-ai-card"
                  className={`space-y-2.5 rounded-xl border p-3.5 ${tokens.cardMuted}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={`text-xs font-semibold ${tokens.text}`}>{s.aiCardTitle}</h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        aiDepthCached ? tokens.accentChip : tokens.pillIdle
                      }`}
                    >
                      {aiDepthCached ? s.aiCardBadgeCached : s.aiCardBadgeZero}
                    </span>
                  </div>

                  <p className={`text-[11px] leading-relaxed ${tokens.textSubtle}`}>
                    {s.aiCardDesc}
                  </p>

                  {downloadingAi ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span>{s.aiDownloadingLabel}</span>
                        <span className="font-mono tabular-nums">
                          {formatByteProgress(downloadProgress)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{
                            width: `${Math.max(4, Math.round((downloadProgress?.progress ?? 0.04) * 100))}%`,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelAiDownload}
                        className={`inline-flex min-h-8 items-center rounded-lg border px-3 py-1 text-xs font-semibold ${tokens.buttonSecondary} ${tokens.focusRing}`}
                      >
                        {s.aiCancelBtn}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        data-testid="film-darkroom-ai-btn"
                        onClick={() => void handleEnableOrDownloadAiDepth()}
                        className={`inline-flex min-h-8 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                          params.bokehMode === 'ai-depth' && aiDepthCached
                            ? tokens.pillActive
                            : tokens.buttonSecondary
                        }`}
                      >
                        {aiDepthCached ? s.aiEnableCachedBtn : s.aiDownloadBtn}
                      </button>

                      {aiDepthCached && (
                        <button
                          type="button"
                          data-testid="film-darkroom-ai-clear-btn"
                          onClick={() => void handleClearAiCache()}
                          className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${tokens.pillIdle} ${tokens.focusRing}`}
                        >
                          {s.aiClearCacheBtn}
                        </button>
                      )}
                    </div>
                  )}

                  {aiNotice && (
                    <p
                      role="status"
                      data-testid="film-darkroom-ai-notice"
                      className={`text-[11px] leading-relaxed ${tokens.textMuted}`}
                    >
                      {aiNotice}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: EXIF Camera Gallery Frame */}
            {activeTab === 'frame' && (
              <div data-testid="film-darkroom-panel-frame" className="space-y-3.5">
                <div>
                  <div className={`mb-2 text-xs font-semibold ${tokens.text}`}>
                    {s.frameStyleLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      ['none', 'gallery-bottom', 'polaroid', 'cinema-matte'] as const
                    ).map((styleId) => {
                      const active = caption.frameStyle === styleId
                      return (
                        <button
                          key={styleId}
                          type="button"
                          data-testid={`film-frame-style-${styleId}`}
                          aria-pressed={active}
                          onClick={() =>
                            setCaption((prev) => ({ ...prev, frameStyle: styleId }))
                          }
                          className={`min-h-8 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                            active ? tokens.pillActive : tokens.pillIdle
                          }`}
                        >
                          {s.frameStyles[styleId]}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {caption.frameStyle !== 'none' && (
                  <>
                    <SegmentedControl<FilmFramePaper>
                      theme={theme}
                      label={s.framePaperLabel}
                      value={caption.paper}
                      options={[
                        { value: 'paper-cream', label: s.framePapers['paper-cream'] },
                        { value: 'pure-white', label: s.framePapers['pure-white'] },
                        { value: 'obsidian-dark', label: s.framePapers['obsidian-dark'] },
                      ]}
                      onChange={(paper) => setCaption((prev) => ({ ...prev, paper }))}
                    />

                    <div className="space-y-2.5">
                      <label className="block space-y-1">
                        <span className={`text-xs font-semibold ${tokens.text}`}>
                          {s.cameraTitleLabel}
                        </span>
                        <input
                          type="text"
                          value={caption.cameraTitle}
                          maxLength={48}
                          data-testid="film-frame-camera-input"
                          onChange={(e) =>
                            setCaption((prev) => ({ ...prev, cameraTitle: e.target.value }))
                          }
                          className={`h-9 w-full rounded-lg border px-3 text-xs font-medium ${tokens.input} ${tokens.focusRing}`}
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className={`text-xs font-semibold ${tokens.text}`}>
                          {s.specsLineLabel}
                        </span>
                        <input
                          type="text"
                          value={caption.specsLine}
                          maxLength={60}
                          data-testid="film-frame-specs-input"
                          onChange={(e) =>
                            setCaption((prev) => ({ ...prev, specsLine: e.target.value }))
                          }
                          className={`h-9 w-full rounded-lg border px-3 font-mono text-xs ${tokens.input} ${tokens.focusRing}`}
                        />
                      </label>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
                        <label className="block space-y-1 sm:col-span-2">
                          <span className={`text-xs font-semibold ${tokens.text}`}>
                            {s.dateStampLabel}
                          </span>
                          <input
                            type="text"
                            value={caption.dateStamp}
                            maxLength={24}
                            disabled={!caption.showDate}
                            data-testid="film-frame-date-input"
                            onChange={(e) =>
                              setCaption((prev) => ({ ...prev, dateStamp: e.target.value }))
                            }
                            className={`h-9 w-full rounded-lg border px-3 font-mono text-xs disabled:opacity-50 ${tokens.input} ${tokens.focusRing}`}
                          />
                        </label>

                        <button
                          type="button"
                          aria-pressed={caption.showDate}
                          onClick={() =>
                            setCaption((prev) => ({ ...prev, showDate: !prev.showDate }))
                          }
                          className={`inline-flex h-9 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                            caption.showDate ? tokens.pillActive : tokens.pillIdle
                          }`}
                        >
                          {s.showDateToggle}
                        </button>
                      </div>
                    </div>

                    <p className={`rounded-xl border p-3 text-[11px] leading-relaxed ${tokens.cardMuted} ${tokens.textSubtle}`}>
                      {s.frameGpsSafeHint}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Format & Quality Controls */}
            <div className="space-y-3 border-t border-current/10 pt-3.5">
              <SegmentedControl<WorkspaceImageFormat>
                theme={theme}
                label={s.exportFormatLabel}
                value={format}
                options={[
                  { value: 'image/jpeg', label: 'JPEG' },
                  { value: 'image/png', label: 'PNG' },
                  { value: 'image/webp', label: 'WebP' },
                ]}
                onChange={setFormat}
              />

              {format !== 'image/png' && (
                <SliderField
                  theme={theme}
                  label={s.qualityLabel}
                  value={qualityPercent}
                  min={60}
                  max={100}
                  unit="%"
                  onChange={setQualityPercent}
                />
              )}
            </div>
          </div>

          {/* Export Footer */}
          <div className="space-y-2.5 border-t border-current/10 pt-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="film-darkroom-download-btn"
                disabled={isBusy}
                onClick={() => void handleDownload()}
                className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tokens.focusRing} ${tokens.buttonPrimary}`}
              >
                {isExporting ? s.downloadingBtn : s.downloadBtn}
              </button>

              <CopyImageButton
                theme={theme}
                tool="resize"
                testId="film-darkroom-copy-btn"
                label={s.copyBtn}
                copiedLabel={s.copiedBtn}
                copyErrorMessage={s.copyError}
                disabled={isExporting || heicDecoding}
                getImage={getCopyTarget}
                onError={setErrorMsg}
                onBusyChange={setIsCopying}
              />
            </div>

            <p className={`text-center text-[11px] font-medium ${tokens.textSubtle}`}>
              {s.exportTrustNote}
            </p>

            {onOpenInStudio && (
              <div className="grid grid-cols-1">
                <StudioHandoffButton
                  theme={theme}
                  label={s.openInStudio}
                  disabled={isBusy}
                  onClick={() => void handleOpenInStudio()}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
