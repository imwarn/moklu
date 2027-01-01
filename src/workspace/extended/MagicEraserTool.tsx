/**
 * [INPUT]: depends on react, isHeicFile from @/tools/heicDecoder, inpaintRgbaBuffer/rasterizeInpaintStrokes/InpaintPoint/InpaintStroke/ResolvedInpaintMode from @/tools/inpaintEngine, BUILTIN_LOCAL_MODELS/LocalModelProgressEvent/deleteCachedLocalModel/inspectLocalModelStatus/loadLocalOnnxSession from @/tools/localModelManager, BRAND_DARK/BRAND_LIGHT from @/theme/brand, makeSvgImageDataUrl from @/utils/quickPreview, trackFunnelEvent from @/utils/telemetry, AnnotateEraserBar from ../AnnotateEraserBar, canvasUtils, ExifPrivacyBanner, i18n, themeTokens, uiPrimitives, types, and ./locales/magicEraser
 * [OUTPUT]: exports MagicEraserToolProps and MagicEraserTool implementing the standalone 100% browser-local Magic Eraser workspace (Brush & Rectangle erase modes, adjustable brush cursor, Hold-to-Compare original, 50-step Undo/Redo, 0MB instant Pull-Push + opt-in ~101MB LaMa 512x512 ROI ONNX, HEIC/drag-drop/paste, PNG/WebP/JPEG full-res lossless-outside-mask export, clipboard copy, and Moklu Studio handoff)
 * [POS]: standalone extended tool component mounted by ExtendedToolShell inside src/workspace/extended for /magic-eraser/ routes; zero auto-download, zero watermark, SSR-safe, light + dark mode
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
import { isHeicFile } from '@/tools/heicDecoder'
import {
  inpaintRgbaBuffer,
  rasterizeInpaintStrokes,
  type InpaintPoint,
  type InpaintStroke,
  type ResolvedInpaintMode,
} from '@/tools/inpaintEngine'
import {
  BUILTIN_LOCAL_MODELS,
  deleteCachedLocalModel,
  inspectLocalModelStatus,
  loadLocalOnnxSession,
  type LocalModelProgressEvent,
} from '@/tools/localModelManager'
import { BRAND_DARK, BRAND_LIGHT } from '@/theme/brand'
import { makeSvgImageDataUrl } from '@/utils/quickPreview'
import { trackFunnelEvent } from '@/utils/telemetry'
import { AnnotateEraserBar } from '../AnnotateEraserBar'
import {
  extensionForMime,
  isSupportedImageFile,
  loadHtmlImage,
  readFileAsImageInput,
  stripExtension,
  triggerBlobDownload,
} from '../canvasUtils'
import { ExifPrivacyBanner } from '../ExifPrivacyBanner'
import { getWorkspaceStrings } from '../i18n'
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
import {
  getMagicEraserStrings,
  hasMagicEraserLocale,
  preloadMagicEraserLocale,
  type MagicEraserStrings,
} from './locales/magicEraser'

export interface MagicEraserToolProps {
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onOpenInStudio?: (payload: StudioHandoffPayload) => void
}

export type MagicEraserDrawMode = 'brush' | 'rect'

interface IdentifiedEraseStroke {
  readonly id: string
  readonly stroke: InpaintStroke
}

interface EraseHistoryState {
  readonly past: readonly (readonly IdentifiedEraseStroke[])[]
  readonly present: readonly IdentifiedEraseStroke[]
  readonly future: readonly (readonly IdentifiedEraseStroke[])[]
}

type DraftEraseShape =
  | {
      readonly kind: 'brush'
      readonly points: readonly InpaintPoint[]
      readonly brushSize: number
    }
  | {
      readonly kind: 'rect'
      readonly startX: number
      readonly startY: number
      readonly endX: number
      readonly endY: number
    }

interface CachedRaster {
  readonly sourceUrl: string
  readonly width: number
  readonly height: number
  readonly rgba: Uint8ClampedArray
}

const LAMA_MODEL_SPEC = BUILTIN_LOCAL_MODELS['lama-inpaint-fp16']
const MAX_PREVIEW_EDGE = 2048
const MAX_EXPORT_EDGE = 8192
const MAX_EXPORT_PIXELS = 64_000_000
const MAX_HISTORY_STEPS = 50
const MIN_BRUSH_PERCENT = 12 // 1.2% of short side
const MAX_BRUSH_PERCENT = 90 // 9.0% of short side
const DEFAULT_BRUSH_PERCENT = 32 // 3.2% of short side
const EMPTY_ID_SET: ReadonlySet<string> = new Set<string>()

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0
  return Math.max(0, Math.min(1, val))
}

function createMagicEraserDemoInput(): WorkspaceImageInput {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <defs>
      <linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1e1b4b"/>
        <stop offset="52%" stop-color="#312e81"/>
        <stop offset="100%" stop-color="${BRAND_LIGHT.accentStrong}"/>
      </linearGradient>
      <linearGradient id="cardGrad" x1="0" y1="0" x2="1" y2="0.8">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#f4f4f5"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="800" fill="${BRAND_LIGHT.surface}"/>
    <!-- Top Gradient Hero with Sample Watermark Pill to Test Smooth Gradient Inpainting -->
    <rect x="48" y="40" width="1184" height="260" rx="26" fill="url(#heroGrad)"/>
    <circle cx="1060" cy="148" r="140" fill="#ffffff" opacity="0.08"/>
    <text x="92" y="132" fill="#ffffff" font-family="system-ui,sans-serif" font-size="40" font-weight="800">Release Analytics Overview</text>
    <text x="92" y="178" fill="#e0e7ff" font-family="system-ui,sans-serif" font-size="20">Brush or drag a box over sensitive badges, keys, or watermarks below</text>
    <rect x="92" y="212" width="296" height="44" rx="22" fill="#ffffff" opacity="0.18"/>
    <text x="120" y="241" fill="#fef3c7" font-family="monospace" font-size="18" font-weight="700">INTERNAL DRAFT · DO NOT SHARE</text>
    <rect x="946" y="76" width="246" height="42" rx="10" fill="#09090b" opacity="0.55"/>
    <text x="968" y="103" fill="#fde68a" font-family="monospace" font-size="16" font-weight="700">WATERMARK #2026-88</text>

    <!-- Left Clean Card with Sample Secret Key & Email Row -->
    <rect x="48" y="332" width="736" height="420" rx="22" fill="url(#cardGrad)" stroke="${BRAND_LIGHT.border}" stroke-width="2"/>
    <text x="88" y="390" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="24" font-weight="700">Workspace Credentials &amp; Billing</text>
    <line x1="88" y1="414" x2="744" y2="414" stroke="#e4e4e7" stroke-width="2"/>

    <text x="88" y="464" fill="#71717a" font-family="system-ui,sans-serif" font-size="16" font-weight="600">Account Owner</text>
    <text x="280" y="464" fill="${BRAND_LIGHT.ink}" font-family="monospace" font-size="18" font-weight="700">alex.sample@internal-corp.dev</text>

    <text x="88" y="524" fill="#71717a" font-family="system-ui,sans-serif" font-size="16" font-weight="600">API Live Secret</text>
    <rect x="272" y="496" width="398" height="40" rx="8" fill="#fef2f2" stroke="#fecaca" stroke-width="1.5"/>
    <text x="290" y="522" fill="#b91c1c" font-family="monospace" font-size="17" font-weight="700">mk_live_98f2_erase_this_token_01</text>

    <text x="88" y="586" fill="#71717a" font-family="system-ui,sans-serif" font-size="16" font-weight="600">Invoice Total</text>
    <text x="280" y="586" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="20" font-weight="700">$4,280.00 USD · Paid</text>

    <rect x="88" y="636" width="656" height="76" rx="14" fill="#f4f4f5"/>
    <text x="114" y="681" fill="#3f3f46" font-family="system-ui,sans-serif" font-size="17" font-weight="600">Untouched UI text stays 100% bit-exact outside your brushed mask.</text>

    <!-- Right Dark Card with Floating Temporary Badge -->
    <rect x="816" y="332" width="416" height="420" rx="22" fill="${BRAND_DARK.panel}" stroke="#27272a" stroke-width="2"/>
    <text x="854" y="390" fill="#fafafa" font-family="system-ui,sans-serif" font-size="22" font-weight="700">Conversion Pulse</text>
    <text x="854" y="468" fill="#ffffff" font-family="system-ui,sans-serif" font-size="56" font-weight="800">99.4%</text>
    <rect x="854" y="508" width="224" height="36" rx="18" fill="#3f3f46"/>
    <text x="876" y="531" fill="#fca5a5" font-family="monospace" font-size="15" font-weight="700">TEMP DEBUG OVERLAY</text>
    <rect x="854" y="584" width="340" height="14" rx="7" fill="#27272a"/>
    <rect x="854" y="584" width="248" height="14" rx="7" fill="${BRAND_DARK.accent}"/>
    <rect x="854" y="622" width="340" height="14" rx="7" fill="#27272a"/>
    <rect x="854" y="622" width="192" height="14" rx="7" fill="#22c55e"/>
    <text x="854" y="704" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="15">0 MB Local Inpaint · Ready Offline</text>
  </svg>`
  const dataUrl = makeSvgImageDataUrl(svg)
  return {
    id: 'magic-eraser-demo',
    name: 'moklu-magic-eraser-sample.svg',
    width: 1280,
    height: 800,
    dataUrl,
    sizeBytes: dataUrl.length,
    mimeType: 'image/svg+xml',
    isDemo: true,
  }
}

function serializeStrokesSignature(
  sourceUrl: string,
  mode: ResolvedInpaintMode,
  items: readonly IdentifiedEraseStroke[],
): string {
  if (items.length === 0) return ''
  const parts: string[] = [sourceUrl, mode]
  for (const item of items) {
    const st = item.stroke
    if (st.kind === 'rect') {
      parts.push(
        `R:${item.id}:${Math.round(st.x * 10000)},${Math.round(st.y * 10000)},${Math.round(st.width * 10000)},${Math.round(st.height * 10000)}`,
      )
    } else {
      const pts = st.points
        .map((p) => `${Math.round(p.x * 10000)},${Math.round(p.y * 10000)}`)
        .join(';')
      parts.push(`B:${item.id}:${Math.round(st.brushSize * 10000)}:${pts}`)
    }
  }
  return parts.join('|')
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
    throw new Error('2D canvas context unavailable for magic eraser.')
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

async function encodeRasterToPreviewUrl(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<{ url: string; revoke: boolean }> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for preview output.')
  }
  const imgData = ctx.createImageData(width, height)
  imgData.data.set(rgba)
  ctx.putImageData(imgData, 0, 0)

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

async function encodeRasterToExportBlob(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  format: WorkspaceImageFormat,
  quality: number,
): Promise<{ blob: Blob; dataUrl: string; mimeType: WorkspaceImageFormat }> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for export.')
  }

  const outRgba = new Uint8ClampedArray(rgba.length)
  if (format === 'image/jpeg') {
    for (let i = 0; i < width * height; i += 1) {
      const p = i * 4
      const a = rgba[p + 3] / 255
      const inv = 1 - a
      outRgba[p] = Math.round(rgba[p] * a + 255 * inv)
      outRgba[p + 1] = Math.round(rgba[p + 1] * a + 255 * inv)
      outRgba[p + 2] = Math.round(rgba[p + 2] * a + 255 * inv)
      outRgba[p + 3] = 255
    }
  } else {
    outRgba.set(rgba)
  }

  const imgData = ctx.createImageData(width, height)
  imgData.data.set(outRgba)
  ctx.putImageData(imgData, 0, 0)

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

export function MagicEraserTool({
  locale,
  theme,
  onOpenInStudio,
}: MagicEraserToolProps): ReactElement {
  const tokens = getWorkspaceThemeTokens(theme)
  const wsStrings = getWorkspaceStrings(locale)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const dragDepthRef = useRef(0)
  const strokeCounterRef = useRef(0)
  const previewRasterRef = useRef<CachedRaster | null>(null)
  const downloadAbortRef = useRef<AbortController | null>(null)
  const activeObjectUrlRef = useRef<string | null>(null)

  const [loadedStrings, setLoadedStrings] = useState<MagicEraserStrings | null>(() =>
    getMagicEraserStrings(locale),
  )

  useEffect(() => {
    let cancelled = false
    if (hasMagicEraserLocale(locale)) {
      const cached = getMagicEraserStrings(locale)
      if (cached) {
        Promise.resolve().then(() => {
          if (!cancelled) setLoadedStrings(cached)
        })
      }
      return () => {
        cancelled = true
      }
    }
    void preloadMagicEraserLocale(locale).then((dict) => {
      if (!cancelled) setLoadedStrings(dict)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const s = (hasMagicEraserLocale(locale) ? getMagicEraserStrings(locale) : null) ?? loadedStrings

  const [image, setImage] = useState<WorkspaceImageInput>(() => createMagicEraserDemoInput())
  const [drawMode, setDrawMode] = useState<MagicEraserDrawMode>('brush')
  const [brushPercent, setBrushPercent] = useState<number>(DEFAULT_BRUSH_PERCENT)
  const [history, setHistory] = useState<EraseHistoryState>({
    past: [],
    present: [],
    future: [],
  })
  const [draftShape, setDraftShape] = useState<DraftEraseShape | null>(null)
  const [hoverPoint, setHoverPoint] = useState<InpaintPoint | null>(null)
  const [comparingOriginal, setComparingOriginal] = useState(false)

  // Local dual-tier engine state (0 MB Pull-Push default, opt-in ~101 MB LaMa ONNX)
  const [engineMode, setEngineMode] = useState<ResolvedInpaintMode>('pull-push')
  const [aiCached, setAiCached] = useState(false)
  const [downloadingAi, setDownloadingAi] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState<LocalModelProgressEvent | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [renderedPreview, setRenderedPreview] = useState<{
    signature: string
    sourceUrl: string
    previewUrl: string
    revoke: boolean
    bakedIds: ReadonlySet<string>
  } | null>(null)

  // Export & ingestion state
  const [format, setFormat] = useState<WorkspaceImageFormat>('image/png')
  const [qualityPercent, setQualityPercent] = useState<number>(92)
  const [draggingOver, setDraggingOver] = useState(false)
  const [heicDecoding, setHeicDecoding] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const normalizedBrushSize = brushPercent / 1000
  const effectiveMode: ResolvedInpaintMode = engineMode === 'lama' && aiCached ? 'lama' : 'pull-push'

  const strokeSignature = useMemo(
    () => serializeStrokesSignature(image.dataUrl, effectiveMode, history.present),
    [effectiveMode, history.present, image.dataUrl],
  )

  const imageList = useMemo(() => [image], [image])

  // Zero-network Cache API probe on mount
  useEffect(() => {
    let cancelled = false
    void inspectLocalModelStatus(LAMA_MODEL_SPEC)
      .then((status) => {
        if (cancelled) return
        setAiCached(status.cached || status.sessionWarm)
      })
      .catch(() => {
        // Ignore restricted storage environments
      })
    return () => {
      cancelled = true
      downloadAbortRef.current?.abort()
    }
  }, [])

  // Cleanup preview object URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activeObjectUrlRef.current)
        activeObjectUrlRef.current = null
      }
    }
  }, [])

  // Live asynchronous preview reconstruction whenever strokes or selected engine change
  useEffect(() => {
    if (
      history.present.length === 0 ||
      !strokeSignature ||
      typeof document === 'undefined' ||
      typeof Image === 'undefined' ||
      renderedPreview?.signature === strokeSignature
    ) {
      return
    }

    let cancelled = false
    const targetIds = new Set(history.present.map((item) => item.id))
    const rawStrokes = history.present.map((item) => item.stroke)

    const run = async () => {
      if (typeof requestAnimationFrame === 'function') {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve())
        })
      }
      if (cancelled) return

      let base = previewRasterRef.current
      if (!base || base.sourceUrl !== image.dataUrl) {
        base = await decodeImageToRaster(
          image.dataUrl,
          image.width,
          image.height,
          MAX_PREVIEW_EDGE,
        )
        if (cancelled) return
        previewRasterRef.current = base
      }

      const mask = rasterizeInpaintStrokes(rawStrokes, base.width, base.height)
      const inpainted = await inpaintRgbaBuffer(base.rgba, mask, base.width, base.height, {
        mode: effectiveMode,
        userInitiated: false,
      })
      if (cancelled) return

      const encoded = await encodeRasterToPreviewUrl(
        inpainted.rgba,
        inpainted.width,
        inpainted.height,
      )
      if (cancelled) {
        if (encoded.revoke && typeof URL !== 'undefined') {
          URL.revokeObjectURL(encoded.url)
        }
        return
      }

      if (activeObjectUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activeObjectUrlRef.current)
      }
      activeObjectUrlRef.current = encoded.revoke ? encoded.url : null

      setRenderedPreview({
        signature: strokeSignature,
        sourceUrl: image.dataUrl,
        previewUrl: encoded.url,
        revoke: encoded.revoke,
        bakedIds: targetIds,
      })
    }

    void run().catch(() => {
      if (!cancelled) {
        setRenderedPreview((prev) => ({
          signature: strokeSignature,
          sourceUrl: image.dataUrl,
          previewUrl: prev && prev.sourceUrl === image.dataUrl ? prev.previewUrl : image.dataUrl,
          revoke: prev && prev.sourceUrl === image.dataUrl ? prev.revoke : false,
          bakedIds: prev && prev.sourceUrl === image.dataUrl ? prev.bakedIds : EMPTY_ID_SET,
        }))
      }
    })

    return () => {
      cancelled = true
    }
  }, [effectiveMode, history.present, image.dataUrl, image.height, image.width, renderedPreview?.signature, strokeSignature])

  const commitStroke = useCallback((stroke: InpaintStroke) => {
    strokeCounterRef.current += 1
    const entry: IdentifiedEraseStroke = {
      id: `erase-${strokeCounterRef.current}`,
      stroke,
    }
    setHistory((prev) => ({
      past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), prev.present],
      present: [...prev.present, entry],
      future: [],
    }))
  }, [])

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev
      const previous = prev.past[prev.past.length - 1]
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future.slice(0, MAX_HISTORY_STEPS - 1)],
      }
    })
  }, [])

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev
      const [next, ...restFuture] = prev.future
      return {
        past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), prev.present],
        present: next,
        future: restFuture,
      }
    })
  }, [])

  const handleClearAll = useCallback(() => {
    setHistory((prev) => {
      if (prev.present.length === 0) return prev
      return {
        past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), prev.present],
        present: [],
        future: [],
      }
    })
  }, [])

  const handleLoadSample = useCallback(() => {
    setErrorMsg(null)
    previewRasterRef.current = null
    setImage(createMagicEraserDemoInput())
    setHistory({ past: [], present: [], future: [] })
    setDraftShape(null)
    setComparingOriginal(false)
  }, [])

  const ingestFile = useCallback(
    async (file: File) => {
      if (!s) return
      if (!isSupportedImageFile(file)) {
        setErrorMsg(s.invalidFileError)
        trackFunnelEvent('format_rejected', { tool: 'magic-eraser', mime: file.type || 'unknown' })
        return
      }
      setErrorMsg(null)
      const heic = isHeicFile(file)
      if (heic) setHeicDecoding(true)
      try {
        const loaded = await readFileAsImageInput(file, 'erased.png', {
          onHeicStage: (stage) => {
            setHeicDecoding(stage !== 'done')
          },
        })
        previewRasterRef.current = null
        setImage(loaded)
        setHistory({ past: [], present: [], future: [] })
        setDraftShape(null)
        setComparingOriginal(false)
        const dotIdx = file.name.lastIndexOf('.')
        const ext = dotIdx > 0 ? file.name.slice(dotIdx + 1).toLowerCase() : 'image'
        trackFunnelEvent('image_loaded', { tool: 'magic-eraser', ext })
      } catch {
        setErrorMsg(s.decodeError)
      } finally {
        setHeicDecoding(false)
      }
    },
    [s],
  )

  // Global clipboard paste (Cmd/Ctrl+V)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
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
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [ingestFile])

  // Keyboard shortcuts: B/E Brush, R Rect, [/] Brush size, Space Hold Compare, Cmd/Ctrl+Z Undo/Redo
  useEffect(() => {
    if (typeof window === 'undefined') return
    const isEditableTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null
      return Boolean(
        el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable),
      )
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      const key = event.key.toLowerCase()

      if (event.metaKey || event.ctrlKey) {
        if (key === 'z' && !event.shiftKey) {
          if (history.past.length > 0) {
            event.preventDefault()
            handleUndo()
          }
        } else if ((key === 'z' && event.shiftKey) || key === 'y') {
          if (history.future.length > 0) {
            event.preventDefault()
            handleRedo()
          }
        }
        return
      }

      if (event.altKey) return
      if (key === 'b' || key === 'e') {
        event.preventDefault()
        setDrawMode('brush')
      } else if (key === 'r') {
        event.preventDefault()
        setDrawMode('rect')
      } else if (event.key === '[') {
        event.preventDefault()
        setBrushPercent((prev) => Math.max(MIN_BRUSH_PERCENT, prev - 6))
      } else if (event.key === ']') {
        event.preventDefault()
        setBrushPercent((prev) => Math.min(MAX_BRUSH_PERCENT, prev + 6))
      } else if (event.code === 'Space' && history.present.length > 0) {
        event.preventDefault()
        setComparingOriginal(true)
      }
    }

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setComparingOriginal(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [handleRedo, handleUndo, history.future.length, history.past.length, history.present.length])

  // Engine controls (0 MB Pull-Push vs Opt-in ~101 MB LaMa ONNX)
  const handleSelectFast = useCallback(() => {
    setAiNotice(null)
    setEngineMode('pull-push')
  }, [])

  const handleSelectOrDownloadAi = useCallback(async () => {
    setAiNotice(null)
    if (aiCached) {
      setEngineMode('lama')
      return
    }
    if (downloadingAi) return

    const controller = new AbortController()
    downloadAbortRef.current = controller
    setDownloadingAi(true)
    setDownloadProgress({
      stage: 'checking-cache',
      progress: 0,
      receivedBytes: 0,
      totalBytes: LAMA_MODEL_SPEC.estimatedBytes,
    })

    try {
      await loadLocalOnnxSession(LAMA_MODEL_SPEC, {
        userInitiated: true,
        signal: controller.signal,
        onProgress: (ev) => {
          setDownloadProgress(ev)
        },
      })
      setAiCached(true)
      setEngineMode('lama')
    } catch (err) {
      const isAbort =
        (err instanceof Error && err.name === 'AbortError') || controller.signal.aborted
      if (!isAbort) {
        setEngineMode('pull-push')
        setAiNotice(wsStrings.annotate.eraseAiUnavailableHint)
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null
      }
      setDownloadingAi(false)
      setDownloadProgress(null)
    }
  }, [aiCached, downloadingAi, wsStrings.annotate.eraseAiUnavailableHint])

  const handleCancelAiDownload = useCallback(() => {
    downloadAbortRef.current?.abort()
    downloadAbortRef.current = null
    setDownloadingAi(false)
    setDownloadProgress(null)
  }, [])

  const handleClearAiCache = useCallback(async () => {
    setAiNotice(null)
    setEngineMode('pull-push')
    setAiCached(false)
    await deleteCachedLocalModel(LAMA_MODEL_SPEC)
  }, [])

  // Pointer coordinates normalized to [0, 1] inside stage
  const resolvePointerPoint = useCallback((event: ReactPointerEvent<HTMLDivElement>): InpaintPoint | null => {
    const el = stageRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: clamp01((event.clientX - rect.left) / rect.width),
      y: clamp01((event.clientY - rect.top) / rect.height),
    }
  }, [])

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || isExporting || isCopying) return
    const pt = resolvePointerPoint(event)
    if (!pt) return
    event.preventDefault()
    setComparingOriginal(false)
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setHoverPoint(pt)
    if (drawMode === 'rect') {
      setDraftShape({
        kind: 'rect',
        startX: pt.x,
        startY: pt.y,
        endX: pt.x,
        endY: pt.y,
      })
    } else {
      setDraftShape({
        kind: 'brush',
        points: [pt],
        brushSize: normalizedBrushSize,
      })
    }
  }

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pt = resolvePointerPoint(event)
    if (!pt) return
    setHoverPoint(pt)
    if (!draftShape) return

    if (draftShape.kind === 'rect') {
      setDraftShape({
        ...draftShape,
        endX: pt.x,
        endY: pt.y,
      })
      return
    }

    const last = draftShape.points[draftShape.points.length - 1]
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.0015) {
      return
    }
    setDraftShape({
      ...draftShape,
      points: [...draftShape.points, pt],
    })
  }

  const finalizeDraftShape = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (!draftShape) return
    const active = draftShape
    setDraftShape(null)

    if (active.kind === 'rect') {
      const x = Math.min(active.startX, active.endX)
      const y = Math.min(active.startY, active.endY)
      const width = Math.abs(active.endX - active.startX)
      const height = Math.abs(active.endY - active.startY)
      if (width < 0.004 || height < 0.004) return
      commitStroke({ kind: 'rect', x, y, width, height })
      return
    }

    if (active.points.length === 0) return
    commitStroke({
      kind: 'brush',
      points: active.points,
      brushSize: active.brushSize,
    })
  }

  // Full-resolution rendering (preserving 100% untouched pixels outside dilated mask)
  const renderFullResOutput = useCallback(
    async (targetFormat: WorkspaceImageFormat = format) => {
      const fullRaster = await decodeImageToRaster(
        image.dataUrl,
        image.width,
        image.height,
        MAX_EXPORT_EDGE,
        MAX_EXPORT_PIXELS,
      )
      let outRgba = fullRaster.rgba
      if (history.present.length > 0) {
        const rawStrokes = history.present.map((item) => item.stroke)
        const mask = rasterizeInpaintStrokes(rawStrokes, fullRaster.width, fullRaster.height)
        const result = await inpaintRgbaBuffer(
          fullRaster.rgba,
          mask,
          fullRaster.width,
          fullRaster.height,
          {
            mode: effectiveMode,
            userInitiated: false,
          },
        )
        outRgba = result.rgba
      }
      const encoded = await encodeRasterToExportBlob(
        outRgba,
        fullRaster.width,
        fullRaster.height,
        targetFormat,
        qualityPercent / 100,
      )
      return {
        ...encoded,
        width: fullRaster.width,
        height: fullRaster.height,
      }
    },
    [effectiveMode, format, history.present, image.dataUrl, image.height, image.width, qualityPercent],
  )

  const handleDownload = async () => {
    if (!s || isExporting || isCopying) return
    setIsExporting(true)
    setErrorMsg(null)
    try {
      const rendered = await renderFullResOutput(format)
      const ext = extensionForMime(rendered.mimeType)
      const stem = stripExtension(image.name) || 'moklu-erased'
      triggerBlobDownload(rendered.blob, `${stem}-clean.${ext}`)
      trackFunnelEvent('export_completed', {
        tool: 'magic-eraser',
        strokes: history.present.length,
        engine: effectiveMode,
        mime: rendered.mimeType,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setIsExporting(false)
    }
  }

  const getCopyTarget = useCallback(async () => {
    const rendered = await renderFullResOutput('image/png')
    return { blob: rendered.blob, previewDataUrl: rendered.dataUrl }
  }, [renderFullResOutput])

  const handleOpenInStudio = async () => {
    if (!onOpenInStudio || !s || isExporting || isCopying) return
    setIsExporting(true)
    setErrorMsg(null)
    try {
      const rendered = await renderFullResOutput('image/png')
      trackFunnelEvent('studio_handoff', {
        tool: 'magic-eraser',
        strokes: history.present.length,
      })
      onOpenInStudio({
        images: [
          {
            dataUrl: rendered.dataUrl,
            name: `${stripExtension(image.name) || 'erased'}-clean.png`,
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

  // Full-area drag & drop handlers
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
        data-testid="magic-eraser-loading"
        className={`flex min-h-[420px] items-center justify-center rounded-2xl border p-6 ${tokens.shell}`}
      >
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent"
        />
      </div>
    )
  }

  const hasValidPreview =
    history.present.length > 0 &&
    renderedPreview !== null &&
    renderedPreview.sourceUrl === image.dataUrl
  const canRenderInBrowser = typeof document !== 'undefined' && typeof Image !== 'undefined'
  const isInpainting =
    canRenderInBrowser &&
    history.present.length > 0 &&
    Boolean(strokeSignature) &&
    renderedPreview?.signature !== strokeSignature

  const displayedSrc =
    comparingOriginal || !hasValidPreview ? image.dataUrl : renderedPreview.previewUrl
  const bakedIds = hasValidPreview ? renderedPreview.bakedIds : EMPTY_ID_SET
  const pendingStrokes = history.present.filter((item) => !bakedIds.has(item.id))

  const shortSide = Math.max(1, Math.min(image.width, image.height))
  const brushPixelDiameter = Math.max(4, Math.round(normalizedBrushSize * shortSide))
  const isBusy = isExporting || isCopying || heicDecoding

  const renderSvgStroke = (stroke: InpaintStroke, key: string) => {
    if (stroke.kind === 'rect') {
      return (
        <rect
          key={key}
          x={stroke.x * image.width}
          y={stroke.y * image.height}
          width={stroke.width * image.width}
          height={stroke.height * image.height}
          rx={4}
          fill="rgba(244, 63, 94, 0.34)"
          stroke="rgba(251, 113, 133, 0.92)"
          strokeWidth={Math.max(1.5, shortSide * 0.0025)}
          strokeDasharray="8 5"
        />
      )
    }
    const diameter = Math.max(4, stroke.brushSize * shortSide)
    if (stroke.points.length === 1) {
      const pt = stroke.points[0]
      return (
        <circle
          key={key}
          cx={pt.x * image.width}
          cy={pt.y * image.height}
          r={diameter * 0.5}
          fill="rgba(244, 63, 94, 0.42)"
        />
      )
    }
    const d = stroke.points
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${(pt.x * image.width).toFixed(1)} ${(pt.y * image.height).toFixed(1)}`,
      )
      .join(' ')
    return (
      <path
        key={key}
        d={d}
        fill="none"
        stroke="rgba(244, 63, 94, 0.44)"
        strokeWidth={diameter}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )
  }

  return (
    <div
      data-theme={theme}
      data-testid="magic-eraser-tool"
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
        data-testid="magic-eraser-file-input"
        className="hidden"
      />

      {draggingOver && (
        <div
          data-testid="magic-eraser-drop-overlay"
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
            data-testid="magic-eraser-upload-btn"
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
            onClick={handleLoadSample}
            data-testid="magic-eraser-sample-btn"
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
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${tokens.card} ${tokens.textSubtle}`}>
            {image.width} × {image.height}
          </span>
          {history.present.length > 0 && (
            <span
              data-testid="magic-eraser-strokes-badge"
              className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold tabular-nums ${tokens.accentChip}`}
            >
              {s.strokesCount(history.present.length)}
            </span>
          )}
        </div>
      </div>

      {heicDecoding && (
        <div
          role="status"
          aria-live="polite"
          data-testid="magic-eraser-heic-status"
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
        <p role="alert" data-testid="magic-eraser-error" className={`mt-2.5 text-xs font-medium ${tokens.errorText}`}>
          {errorMsg}
        </p>
      )}

      {/* Main 2-Column Workspace: Interactive Erase Canvas (Left 7 cols) + Dual-Engine & Export Inspector (Right 5 cols) */}
      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className={`rounded-2xl border p-3 sm:p-4 ${tokens.stage}`}>
            {/* Dedicated Magic Eraser Mode & History Toolbar */}
            <div
              role="toolbar"
              aria-label={s.toolbarLabel}
              className="mb-3 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="magic-eraser-mode-brush"
                  aria-pressed={drawMode === 'brush'}
                  onClick={() => setDrawMode('brush')}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                    drawMode === 'brush' ? tokens.pillActive : tokens.pillIdle
                  }`}
                >
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="m12.8 4.2 3 3-7.6 7.6H5.2v-3l7.6-7.6Z" strokeLinejoin="round" />
                    <path d="M4 17h12" strokeLinecap="round" />
                  </svg>
                  <span>{s.modeBrush}</span>
                </button>

                <button
                  type="button"
                  data-testid="magic-eraser-mode-rect"
                  aria-pressed={drawMode === 'rect'}
                  onClick={() => setDrawMode('rect')}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                    drawMode === 'rect' ? tokens.pillActive : tokens.pillIdle
                  }`}
                >
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="3.5" y="4.5" width="13" height="11" rx="2" strokeDasharray="3 2" />
                  </svg>
                  <span>{s.modeRect}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="magic-eraser-undo"
                  disabled={history.past.length === 0}
                  onClick={handleUndo}
                  className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${tokens.focusRing} ${tokens.pillIdle}`}
                >
                  {s.undo}
                </button>
                <button
                  type="button"
                  data-testid="magic-eraser-redo"
                  disabled={history.future.length === 0}
                  onClick={handleRedo}
                  className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${tokens.focusRing} ${tokens.pillIdle}`}
                >
                  {s.redo}
                </button>
                <button
                  type="button"
                  data-testid="magic-eraser-clear"
                  disabled={history.present.length === 0}
                  onClick={handleClearAll}
                  className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${tokens.focusRing} ${tokens.pillIdle}`}
                >
                  {s.clearAll}
                </button>
                <button
                  type="button"
                  data-testid="magic-eraser-compare-btn"
                  disabled={history.present.length === 0}
                  aria-pressed={comparingOriginal}
                  onPointerDown={() => {
                    if (history.present.length > 0) setComparingOriginal(true)
                  }}
                  onPointerUp={() => setComparingOriginal(false)}
                  onPointerLeave={() => setComparingOriginal(false)}
                  onPointerCancel={() => setComparingOriginal(false)}
                  className={`inline-flex min-h-8 select-none items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${tokens.focusRing} ${
                    comparingOriginal ? tokens.pillActive : tokens.pillIdle
                  }`}
                >
                  {s.compareHold}
                </button>
              </div>
            </div>

            {drawMode === 'brush' && (
              <div className="mb-3">
                <SliderField
                  theme={theme}
                  label={s.brushSizeLabel}
                  value={brushPixelDiameter}
                  min={Math.max(4, Math.round((MIN_BRUSH_PERCENT / 1000) * shortSide))}
                  max={Math.max(12, Math.round((MAX_BRUSH_PERCENT / 1000) * shortSide))}
                  unit=" px"
                  onChange={(nextPx) => {
                    const nextPct = Math.round((nextPx / shortSide) * 1000)
                    setBrushPercent(
                      Math.max(MIN_BRUSH_PERCENT, Math.min(MAX_BRUSH_PERCENT, nextPct)),
                    )
                  }}
                />
              </div>
            )}

            {/* Interactive Stage */}
            <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-black/5">
              {(isBusy || isInpainting) && (
                <PreviewBusyOverlay
                  theme={theme}
                  label={
                    isInpainting
                      ? wsStrings.annotate.eraseInpaintingStatus
                      : s.downloadingBtn
                  }
                />
              )}
              {comparingOriginal && history.present.length > 0 && (
                <span
                  data-testid="magic-eraser-comparing-badge"
                  className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full border border-accent/40 bg-accent-soft/95 px-2.5 py-0.5 text-[11px] font-semibold text-accent-text backdrop-blur-xs"
                >
                  {s.comparingOriginalBadge}
                </span>
              )}

              <div
                ref={stageRef}
                role="application"
                aria-label={s.canvasAriaLabel}
                data-testid="magic-eraser-stage"
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={finalizeDraftShape}
                onPointerCancel={finalizeDraftShape}
                onPointerLeave={() => {
                  if (!draftShape) setHoverPoint(null)
                }}
                style={{
                  aspectRatio: `${image.width} / ${image.height}`,
                  touchAction: 'none',
                }}
                className="relative max-h-[64vh] w-full cursor-crosshair select-none"
              >
                <img
                  src={displayedSrc}
                  alt={image.name}
                  draggable={false}
                  className="h-full w-full object-contain pointer-events-none select-none"
                />

                <svg
                  viewBox={`0 0 ${image.width} ${image.height}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {!comparingOriginal &&
                    pendingStrokes.map((item) => renderSvgStroke(item.stroke, item.id))}

                  {draftShape?.kind === 'brush' &&
                    renderSvgStroke(
                      {
                        kind: 'brush',
                        points: draftShape.points,
                        brushSize: draftShape.brushSize,
                      },
                      'draft-brush',
                    )}

                  {draftShape?.kind === 'rect' &&
                    renderSvgStroke(
                      {
                        kind: 'rect',
                        x: Math.min(draftShape.startX, draftShape.endX),
                        y: Math.min(draftShape.startY, draftShape.endY),
                        width: Math.abs(draftShape.endX - draftShape.startX),
                        height: Math.abs(draftShape.endY - draftShape.startY),
                      },
                      'draft-rect',
                    )}

                  {drawMode === 'brush' && hoverPoint && !comparingOriginal && (
                    <circle
                      cx={hoverPoint.x * image.width}
                      cy={hoverPoint.y * image.height}
                      r={(normalizedBrushSize * shortSide) / 2}
                      fill="rgba(244, 63, 94, 0.14)"
                      stroke="rgba(255, 255, 255, 0.92)"
                      strokeWidth={Math.max(1.5, shortSide * 0.002)}
                    />
                  )}
                </svg>
              </div>
            </div>

            <p className={`mt-3 text-xs leading-relaxed ${tokens.textSubtle}`}>
              {history.present.length === 0 ? s.emptyCanvasHint : s.shortcutsHint}
            </p>

            <ExifPrivacyBanner theme={theme} locale={locale} images={imageList} className="mt-3" />
          </div>
        </div>

        {/* Right Inspector: Dual-Tier Local Engine Card, ROI Lossless Callout & Full-Res Export */}
        <div className={`flex flex-col justify-between gap-5 rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${tokens.card}`}>
          <div className="space-y-4">
            <AnnotateEraserBar
              theme={theme}
              locale={locale}
              variant="inspector"
              engineMode={engineMode}
              aiCached={aiCached}
              downloadingAi={downloadingAi}
              downloadProgress={downloadProgress}
              aiNotice={aiNotice}
              isInpainting={isInpainting}
              onSelectFast={handleSelectFast}
              onSelectOrDownloadAi={() => void handleSelectOrDownloadAi()}
              onCancelDownload={handleCancelAiDownload}
              onClearAiCache={() => void handleClearAiCache()}
            />

            <div className={`rounded-xl border p-3.5 ${tokens.cardMuted}`}>
              <h2 className={`text-xs font-semibold ${tokens.text}`}>{s.roiLosslessTitle}</h2>
              <p className={`mt-1.5 text-[11px] leading-relaxed ${tokens.textSubtle}`}>
                {s.roiLosslessDesc}
              </p>
            </div>

            <SegmentedControl<WorkspaceImageFormat>
              theme={theme}
              label={s.exportFormatLabel}
              value={format}
              options={[
                { value: 'image/png', label: 'PNG' },
                { value: 'image/webp', label: 'WebP' },
                { value: 'image/jpeg', label: 'JPEG' },
              ]}
              onChange={setFormat}
            />

            {format !== 'image/png' && (
              <SliderField
                theme={theme}
                label={s.qualityLabel}
                value={qualityPercent}
                min={50}
                max={100}
                unit="%"
                onChange={setQualityPercent}
              />
            )}
          </div>

          <div className="space-y-2.5 border-t border-current/10 pt-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="magic-eraser-download-btn"
                disabled={isBusy}
                onClick={() => void handleDownload()}
                className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tokens.focusRing} ${tokens.buttonPrimary}`}
              >
                {isExporting ? s.downloadingBtn : s.downloadBtn}
              </button>

              <CopyImageButton
                theme={theme}
                tool="annotate"
                testId="magic-eraser-copy-btn"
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
