/**
 * [INPUT]: depends on react, extractEraseInpaintStrokes and AnnotationLayer from @/tools/annotateEngine, inpaintRgbaBuffer/rasterizeInpaintStrokes/ResolvedInpaintMode from @/tools/inpaintEngine, BUILTIN_LOCAL_MODELS/LocalModelProgressEvent/deleteCachedLocalModel/inspectLocalModelStatus/loadLocalOnnxSession from @/tools/localModelManager, loadHtmlImage from ./canvasUtils, and WorkspaceImageInput from ./types
 * [OUTPUT]: exports AnnotateInpaintController and useAnnotateInpaint hook managing zero-network cache inspection, explicit user-consented LaMa ONNX download/cancellation/eviction, and live non-destructive base-image inpaint previews
 * [POS]: client-side magic-eraser state & live preview controller in src/workspace; shared by AnnotateQuickTool and AnnotateModal
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  extractEraseInpaintStrokes,
  type AnnotationLayer,
  type EraseAnnotationLayer,
} from '@/tools/annotateEngine'
import {
  inpaintRgbaBuffer,
  rasterizeInpaintStrokes,
  type ResolvedInpaintMode,
} from '@/tools/inpaintEngine'
import {
  BUILTIN_LOCAL_MODELS,
  deleteCachedLocalModel,
  inspectLocalModelStatus,
  loadLocalOnnxSession,
  type LocalModelProgressEvent,
} from '@/tools/localModelManager'
import { loadHtmlImage } from './canvasUtils'
import type { WorkspaceImageInput } from './types'

const LAMA_MODEL_SPEC = BUILTIN_LOCAL_MODELS['lama-inpaint-fp16']
const MAX_LIVE_PREVIEW_EDGE = 2048

interface CachedBaseRaster {
  sourceUrl: string
  width: number
  height: number
  rgba: Uint8ClampedArray
}

export interface UseAnnotateInpaintOptions {
  image: WorkspaceImageInput
  layers: readonly AnnotationLayer[]
  unavailableHint: string
}

export interface AnnotateInpaintController {
  /** Selected erasing engine: `'pull-push'` (0 MB instant) or `'lama'` (opt-in local AI). */
  engineMode: ResolvedInpaintMode
  /** Effective mode safe to pass into `renderAnnotatedImageToBlob` without triggering unsolicited downloads. */
  effectiveExportMode: ResolvedInpaintMode
  /** Whether `lama-inpaint-fp16` is currently cached in Cache API or warm in memory. */
  aiCached: boolean
  /** True while the user-initiated ~49 MB model chunk download / session warmup is running. */
  downloadingAi: boolean
  /** Granular chunk & byte download progress when `downloadingAi` is true. */
  downloadProgress: LocalModelProgressEvent | null
  /** Non-fatal fallback notice (e.g. when local dev host has no `.partNN.bin` model chunks deployed). */
  aiNotice: string | null
  /** Live base image URL (`image.dataUrl` when no erase layers exist, or an inpainted blob:/data: URL). */
  previewImageSrc: string
  /** Set of erase layer IDs already baked into `previewImageSrc` so `AnnotateCanvas` hides their mask overlay cleanly. */
  bakedEraseIds: ReadonlySet<string>
  /** True while background pixels are actively being reconstructed for new erase strokes. */
  isInpainting: boolean
  /** Count of active erase layers on the current image. */
  eraseLayerCount: number
  selectFastMode: () => void
  selectOrDownloadAiMode: () => Promise<void>
  cancelAiDownload: () => void
  clearAiCache: () => Promise<void>
}

function serializeEraseLayerSignature(
  sourceUrl: string,
  mode: ResolvedInpaintMode,
  eraseLayers: readonly EraseAnnotationLayer[],
): string {
  if (eraseLayers.length === 0) return ''
  const parts: string[] = [sourceUrl, mode]
  for (const layer of eraseLayers) {
    const coords = layer.points
      .map((pt) => `${Math.round(pt.x * 10000)},${Math.round(pt.y * 10000)}`)
      .join(';')
    parts.push(`${layer.id}:${Math.round(layer.strokeWidth * 10000)}:${coords}`)
  }
  return parts.join('|')
}

async function decodePreviewRaster(image: WorkspaceImageInput): Promise<CachedBaseRaster> {
  const img = await loadHtmlImage(image.dataUrl)
  const natW = Math.max(1, img.naturalWidth || image.width)
  const natH = Math.max(1, img.naturalHeight || image.height)
  const scale = Math.min(1, MAX_LIVE_PREVIEW_EDGE / Math.max(natW, natH))
  const width = Math.max(1, Math.round(natW * scale))
  const height = Math.max(1, Math.round(natH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for magic eraser preview.')
  }
  ctx.drawImage(img, 0, 0, width, height)
  const imgData = ctx.getImageData(0, 0, width, height)
  return {
    sourceUrl: image.dataUrl,
    width,
    height,
    rgba: new Uint8ClampedArray(imgData.data),
  }
}

async function encodeRgbaPreviewUrl(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<{ url: string; revoke: boolean }> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('2D canvas context unavailable for magic eraser output.')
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

const EMPTY_ID_SET: ReadonlySet<string> = new Set<string>()

export function useAnnotateInpaint({
  image,
  layers,
  unavailableHint,
}: UseAnnotateInpaintOptions): AnnotateInpaintController {
  const [engineMode, setEngineMode] = useState<ResolvedInpaintMode>('pull-push')
  const [aiCached, setAiCached] = useState(false)
  const [downloadingAi, setDownloadingAi] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState<LocalModelProgressEvent | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [renderedState, setRenderedState] = useState<{
    signature: string
    sourceUrl: string
    previewUrl: string
    revoke: boolean
    bakedIds: ReadonlySet<string>
  } | null>(null)

  const baseRasterRef = useRef<CachedBaseRaster | null>(null)
  const downloadAbortRef = useRef<AbortController | null>(null)
  const activePreviewObjectUrlRef = useRef<string | null>(null)

  const eraseLayers = useMemo(
    () => layers.filter((layer): layer is EraseAnnotationLayer => layer.type === 'erase' && layer.points.length > 0),
    [layers],
  )

  const effectiveMode: ResolvedInpaintMode = engineMode === 'lama' && aiCached ? 'lama' : 'pull-push'

  const eraseSignature = useMemo(
    () => serializeEraseLayerSignature(image.dataUrl, effectiveMode, eraseLayers),
    [effectiveMode, eraseLayers, image.dataUrl],
  )

  // Zero-network local Cache API status check on mount.
  useEffect(() => {
    let cancelled = false
    void inspectLocalModelStatus(LAMA_MODEL_SPEC)
      .then((status) => {
        if (cancelled) return
        const ready = status.cached || status.sessionWarm
        setAiCached(ready)
      })
      .catch(() => {
        // Ignore Cache API inspection failures in restricted environments.
      })
    return () => {
      cancelled = true
      downloadAbortRef.current?.abort()
    }
  }, [])

  // Revoke any dangling blob: preview URL on unmount.
  useEffect(() => {
    return () => {
      if (activePreviewObjectUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activePreviewObjectUrlRef.current)
        activePreviewObjectUrlRef.current = null
      }
    }
  }, [])

  // Recompute live inpainted base preview asynchronously whenever erase strokes or active mode change.
  useEffect(() => {
    if (
      eraseLayers.length === 0 ||
      !eraseSignature ||
      typeof document === 'undefined' ||
      typeof Image === 'undefined' ||
      renderedState?.signature === eraseSignature
    ) {
      return
    }

    let cancelled = false
    const targetIds = new Set(eraseLayers.map((l) => l.id))
    const strokes = extractEraseInpaintStrokes(eraseLayers)

    const run = async () => {
      // Yield one frame so the translucent brush highlight renders immediately before pixel reconstruction.
      if (typeof requestAnimationFrame === 'function') {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve())
        })
      }
      if (cancelled) return

      let base = baseRasterRef.current
      if (!base || base.sourceUrl !== image.dataUrl) {
        base = await decodePreviewRaster(image)
        if (cancelled) return
        baseRasterRef.current = base
      }

      const rawMask = rasterizeInpaintStrokes(strokes, base.width, base.height)
      const result = await inpaintRgbaBuffer(base.rgba, rawMask, base.width, base.height, {
        mode: effectiveMode,
        userInitiated: false,
      })
      if (cancelled) return

      const encoded = await encodeRgbaPreviewUrl(result.rgba, result.width, result.height)
      if (cancelled) {
        if (encoded.revoke && typeof URL !== 'undefined') {
          URL.revokeObjectURL(encoded.url)
        }
        return
      }

      if (activePreviewObjectUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(activePreviewObjectUrlRef.current)
      }
      activePreviewObjectUrlRef.current = encoded.revoke ? encoded.url : null

      setRenderedState({
        signature: eraseSignature,
        sourceUrl: image.dataUrl,
        previewUrl: encoded.url,
        revoke: encoded.revoke,
        bakedIds: targetIds,
      })
    }

    void run().catch(() => {
      if (!cancelled) {
        setRenderedState((prev) => ({
          signature: eraseSignature,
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
  }, [effectiveMode, eraseLayers, eraseSignature, image, renderedState?.signature])

  const selectFastMode = useCallback(() => {
    setAiNotice(null)
    setEngineMode('pull-push')
  }, [])

  const selectOrDownloadAiMode = useCallback(async () => {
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
        setAiNotice(unavailableHint)
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null
      }
      setDownloadingAi(false)
      setDownloadProgress(null)
    }
  }, [aiCached, downloadingAi, unavailableHint])

  const cancelAiDownload = useCallback(() => {
    downloadAbortRef.current?.abort()
    downloadAbortRef.current = null
    setDownloadingAi(false)
    setDownloadProgress(null)
  }, [])

  const clearAiCache = useCallback(async () => {
    setAiNotice(null)
    setEngineMode('pull-push')
    setAiCached(false)
    await deleteCachedLocalModel(LAMA_MODEL_SPEC)
  }, [])

  const hasValidPreview =
    eraseLayers.length > 0 && renderedState !== null && renderedState.sourceUrl === image.dataUrl
  const canRenderInBrowser = typeof document !== 'undefined' && typeof Image !== 'undefined'
  const isInpainting =
    canRenderInBrowser &&
    eraseLayers.length > 0 &&
    Boolean(eraseSignature) &&
    renderedState?.signature !== eraseSignature

  return {
    engineMode,
    effectiveExportMode: effectiveMode,
    aiCached,
    downloadingAi,
    downloadProgress,
    aiNotice,
    previewImageSrc: hasValidPreview ? renderedState.previewUrl : image.dataUrl,
    bakedEraseIds: hasValidPreview ? renderedState.bakedIds : EMPTY_ID_SET,
    isInpainting,
    eraseLayerCount: eraseLayers.length,
    selectFastMode,
    selectOrDownloadAiMode,
    cancelAiDownload,
    clearAiCache,
  }
}
