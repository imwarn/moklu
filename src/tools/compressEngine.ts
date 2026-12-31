/**
 * [INPUT]: depends on canvas & ZIP helpers from ./canvasHelpers, pure-TS PNG encoder & metadata stripper from ./pngEncoder, Lanczos-3 resampler & margin detector from ./resample, and Compress* types from ./types
 * [OUTPUT]: exports computeCompressedDimensions, compressImage, and compressImages for batch offline compression, format conversion, margin trimming, pure-TS lossless/lossy PNG optimization, target-KB binary-search compression (JPEG/WebP/PNG) with optional auto-downscale, and anti-bloat / lossless PNG metadata stripping
 * [POS]: local image compression and format conversion engine within src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  canvasToBlob,
  clampCanvasDimensions,
  clampQuality,
  createCanvas,
  get2dContext,
  packBlobsToZip,
  replaceFileExtension,
  resolveEncodedImageFormat,
} from './canvasHelpers'
import {
  encodeOptimizedPng,
  stripPngMetadataChunks,
  type PngEncodeMode,
  type PngEncodeResult,
} from './pngEncoder'
import { detectTrimMarginRect, drawHighQualityResized, type TrimMarginAnalysis } from './resample'
import type {
  CanvasLike,
  ClampedDimensions,
  CompressBatchResult,
  CompressOptions,
  CompressResultItem,
  Dimensions,
  ImageDataLike,
  LoadedImageItem,
  Rect,
} from './types'

const TARGET_SEARCH_MIN_QUALITY = 0.05
const TARGET_SEARCH_MAX_QUALITY = 0.98
const PNG_TARGET_SEARCH_MIN_QUALITY = 0.1
const PNG_TARGET_SEARCH_MAX_QUALITY = 0.99
const PNG_TARGET_FLOOR_COLORS = 16
const TARGET_SEARCH_ITERATIONS = 7
const AUTO_DOWNSCALE_MAX_STEPS = 4
const AUTO_DOWNSCALE_MIN_WIDTH = 320

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return
  if (typeof DOMException !== 'undefined') {
    throw new DOMException('Compression aborted.', 'AbortError')
  }
  const err = new Error('Compression aborted.')
  err.name = 'AbortError'
  throw err
}

function normalizeMime(mime?: string): string {
  const lower = (mime ?? '').trim().toLowerCase()
  if (lower === 'image/jpg') return 'image/jpeg'
  return lower
}

function tryExtractImageData(canvas: CanvasLike): ImageDataLike | null {
  const ctx = canvas.getContext('2d')
  if (!ctx || typeof ctx.getImageData !== 'function') return null
  try {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    if (
      !imgData ||
      !imgData.data ||
      imgData.width !== canvas.width ||
      imgData.height !== canvas.height ||
      imgData.data.length < canvas.width * canvas.height * 4
    ) {
      return null
    }
    return imgData
  } catch {
    return null
  }
}

function inspectSourceMargins(
  item: LoadedImageItem,
  options: CompressOptions,
): TrimMarginAnalysis | null {
  try {
    const probeCanvas = createCanvas(item.width, item.height, options.createCanvas)
    const probeCtx = get2dContext(probeCanvas)
    if (typeof probeCtx.getImageData !== 'function') return null
    probeCtx.drawImage(
      item.source,
      0,
      0,
      item.width,
      item.height,
      0,
      0,
      probeCanvas.width,
      probeCanvas.height,
    )
    const imgData = tryExtractImageData(probeCanvas)
    if (!imgData) return null
    const analysis = detectTrimMarginRect(imgData.data, imgData.width, imgData.height)
    if (probeCanvas.width !== item.width || probeCanvas.height !== item.height) {
      const sx = item.width / probeCanvas.width
      const sy = item.height / probeCanvas.height
      const x = Math.max(0, Math.min(item.width - 1, Math.round(analysis.trimRect.x * sx)))
      const y = Math.max(0, Math.min(item.height - 1, Math.round(analysis.trimRect.y * sy)))
      const width = Math.max(1, Math.min(item.width - x, Math.round(analysis.trimRect.width * sx)))
      const height = Math.max(1, Math.min(item.height - y, Math.round(analysis.trimRect.height * sy)))
      return {
        ...analysis,
        originalWidth: item.width,
        originalHeight: item.height,
        trimRect: { x, y, width, height },
      }
    }
    return analysis
  } catch {
    return null
  }
}

/**
 * Compute target output dimensions when optional maxWidth/maxHeight/maxEdge caps are provided.
 * Never upscales an image beyond its original pixel dimensions.
 */
export function computeCompressedDimensions(
  source: Dimensions,
  maxWidth?: number,
  maxHeight?: number,
  maxEdge?: number,
): ClampedDimensions {
  const srcW = Math.max(1, source.width)
  const srcH = Math.max(1, source.height)
  let scale = 1

  if (maxWidth !== undefined && Number.isFinite(maxWidth) && maxWidth > 0 && srcW > maxWidth) {
    scale = Math.min(scale, maxWidth / srcW)
  }
  if (maxHeight !== undefined && Number.isFinite(maxHeight) && maxHeight > 0 && srcH > maxHeight) {
    scale = Math.min(scale, maxHeight / srcH)
  }
  if (maxEdge !== undefined && Number.isFinite(maxEdge) && maxEdge > 0) {
    const longEdge = Math.max(srcW, srcH)
    if (longEdge > maxEdge) {
      scale = Math.min(scale, maxEdge / longEdge)
    }
  }

  const targetW = Math.max(1, Math.round(srcW * scale))
  const targetH = Math.max(1, Math.round(srcH * scale))
  const clamped = clampCanvasDimensions(targetW, targetH)

  return {
    width: clamped.width,
    height: clamped.height,
    scaleFactor: scale * clamped.scaleFactor,
    clamped: scale < 1 || clamped.clamped,
  }
}

async function renderItemToCanvas(
  item: LoadedImageItem,
  sourceRect: Rect,
  width: number,
  height: number,
  options: CompressOptions,
): Promise<CanvasLike> {
  return drawHighQualityResized(item.source, sourceRect, width, height, {
    createCanvas: options.createCanvas,
    forceOpaqueFallback:
      options.format === 'image/jpeg' ? (options.background ?? '#ffffff') : undefined,
    signal: options.signal,
  })
}

async function binarySearchQualityForTarget(
  canvas: CanvasLike,
  format: 'image/webp' | 'image/jpeg',
  targetBytes: number,
  signal?: AbortSignal,
): Promise<{ blob: Blob; quality: number; met: boolean }> {
  let low = TARGET_SEARCH_MIN_QUALITY
  let high = TARGET_SEARCH_MAX_QUALITY
  let bestUnder: { blob: Blob; quality: number } | null = null
  let smallest: { blob: Blob; quality: number } | null = null

  for (let i = 0; i < TARGET_SEARCH_ITERATIONS; i += 1) {
    throwIfAborted(signal)
    const mid = (low + high) / 2
    const blob = await canvasToBlob(canvas, format, mid)
    if (!smallest || blob.size < smallest.blob.size) {
      smallest = { blob, quality: mid }
    }
    if (blob.size <= targetBytes) {
      bestUnder = { blob, quality: mid }
      low = mid
    } else {
      high = mid
    }
  }

  if (bestUnder) {
    return { blob: bestUnder.blob, quality: bestUnder.quality, met: true }
  }

  // Probe the 0.05 quality floor directly before deciding to auto-downscale
  throwIfAborted(signal)
  const floorBlob = await canvasToBlob(canvas, format, TARGET_SEARCH_MIN_QUALITY)
  if (floorBlob.size <= targetBytes) {
    return { blob: floorBlob, quality: TARGET_SEARCH_MIN_QUALITY, met: true }
  }
  if (!smallest || floorBlob.size <= smallest.blob.size) {
    return { blob: floorBlob, quality: TARGET_SEARCH_MIN_QUALITY, met: false }
  }
  return { blob: smallest.blob, quality: smallest.quality, met: false }
}

async function binarySearchPngQualityForTarget(
  imageData: ImageDataLike,
  targetBytes: number,
  signal?: AbortSignal,
): Promise<{ result: PngEncodeResult; quality: number; met: boolean }> {
  throwIfAborted(signal)
  // Probe strictly lossless PNG first; if it already fits within targetBytes, avoid quantization loss.
  const lossless = await encodeOptimizedPng(imageData, { quality: 1, signal })
  if (lossless.blob.size <= targetBytes) {
    return { result: lossless, quality: 1, met: true }
  }

  let low = PNG_TARGET_SEARCH_MIN_QUALITY
  let high = PNG_TARGET_SEARCH_MAX_QUALITY
  let bestUnder: { result: PngEncodeResult; quality: number } | null = null
  let smallest: { result: PngEncodeResult; quality: number } = { result: lossless, quality: 1 }

  for (let i = 0; i < TARGET_SEARCH_ITERATIONS; i += 1) {
    throwIfAborted(signal)
    const mid = (low + high) / 2
    const encoded = await encodeOptimizedPng(imageData, { quality: mid, signal })
    if (encoded.blob.size < smallest.result.blob.size) {
      smallest = { result: encoded, quality: mid }
    }
    if (encoded.blob.size <= targetBytes) {
      bestUnder = { result: encoded, quality: mid }
      low = mid
    } else {
      high = mid
    }
  }

  if (bestUnder) {
    return { result: bestUnder.result, quality: bestUnder.quality, met: true }
  }

  // Probe the 0.10 / 16-color floor directly before deciding to auto-downscale
  throwIfAborted(signal)
  const floor = await encodeOptimizedPng(imageData, {
    quality: PNG_TARGET_SEARCH_MIN_QUALITY,
    maxColors: PNG_TARGET_FLOOR_COLORS,
    signal,
  })
  if (floor.blob.size <= targetBytes) {
    return { result: floor, quality: PNG_TARGET_SEARCH_MIN_QUALITY, met: true }
  }
  if (floor.blob.size <= smallest.result.blob.size) {
    return { result: floor, quality: PNG_TARGET_SEARCH_MIN_QUALITY, met: false }
  }
  return { result: smallest.result, quality: smallest.quality, met: false }
}

/**
 * Compress and/or convert a single loaded image locally via HTML5 Canvas, Lanczos-3 downsampling,
 * and pure-TS lossless/lossy PNG encoding.
 * When options.targetBytes > 0 for JPEG/WebP/PNG, executes a 7-iteration quality binary search
 * with optional iterative width downscaling (up to 4 steps, 320px floor) to meet the size cap.
 */
export async function compressImage(
  item: LoadedImageItem,
  options: CompressOptions,
): Promise<CompressResultItem> {
  throwIfAborted(options.signal)

  const format = options.format
  const quality = clampQuality(options.quality, 0.82)

  // Step A: Margin detection (when trimMargins is requested, run before dimension calculation)
  let sourceRect: Rect = { x: 0, y: 0, width: item.width, height: item.height }
  let trimmed: boolean | undefined
  let trimRect: Rect | undefined
  let marginAreaRatio: number | undefined
  let hasSignificantMargins: boolean | undefined

  if (options.trimMargins) {
    const analysis = inspectSourceMargins(item, options)
    if (analysis) {
      marginAreaRatio = analysis.marginAreaRatio
      hasSignificantMargins = analysis.hasSignificantMargins
      if (analysis.changed) {
        sourceRect = analysis.trimRect
        trimmed = true
        trimRect = analysis.trimRect
      }
    }
  }

  // Step B: Target dimensions from (possibly trimmed) source rectangle
  const dims = computeCompressedDimensions(
    { width: sourceRect.width, height: sourceRect.height },
    options.maxWidth,
    options.maxHeight,
    options.maxEdge,
  )

  const targetBytes =
    options.targetBytes !== undefined && Number.isFinite(options.targetBytes) && options.targetBytes > 0
      ? Math.floor(options.targetBytes)
      : undefined
  const isLossy = format === 'image/webp' || format === 'image/jpeg'

  let finalWidth = dims.width
  let finalHeight = dims.height
  let blob: Blob
  let targetBytesMet: boolean | undefined
  let autoDownscaled: boolean | undefined
  let appliedQuality: number | undefined
  let pngMode: PngEncodeMode | undefined
  let pngColorCount: number | undefined

  // Step C: High-quality rendering (Lanczos-3 when strictly downscaling on pixel-capable canvases)
  const firstCanvas = await renderItemToCanvas(item, sourceRect, finalWidth, finalHeight, options)
  const firstImageData = tryExtractImageData(firstCanvas)

  // Deferred source margin analysis when trimMargins was not requested (avoids extra canvas on fake test mocks)
  if (!options.trimMargins && firstImageData) {
    const analysis =
      finalWidth === item.width && finalHeight === item.height && format !== 'image/jpeg'
        ? detectTrimMarginRect(firstImageData.data, firstImageData.width, firstImageData.height)
        : inspectSourceMargins(item, options)
    if (analysis) {
      marginAreaRatio = analysis.marginAreaRatio
      hasSignificantMargins = analysis.hasSignificantMargins
    }
  }

  // Step D: Encoding (JPEG/WebP/PNG quality slider & target-KB binary search + auto-downscale)
  if (targetBytes !== undefined && isLossy) {
    let scale = 1
    let attempt = await binarySearchQualityForTarget(firstCanvas, format, targetBytes, options.signal)
    autoDownscaled = false

    if (!attempt.met && !options.preserveOriginalDimensions && finalWidth > AUTO_DOWNSCALE_MIN_WIDTH) {
      for (let step = 0; step < AUTO_DOWNSCALE_MAX_STEPS && !attempt.met; step += 1) {
        const ratio =
          attempt.blob.size > 0 ? Math.sqrt(targetBytes / attempt.blob.size) * 0.92 : 0.8
        scale *= Math.min(0.8, ratio)
        const nextWidth = Math.max(AUTO_DOWNSCALE_MIN_WIDTH, Math.round(dims.width * scale))
        if (nextWidth >= finalWidth) break
        const nextHeight = Math.max(1, Math.round(dims.height * (nextWidth / dims.width)))

        finalWidth = nextWidth
        finalHeight = nextHeight
        autoDownscaled = true

        const nextCanvas = await renderItemToCanvas(item, sourceRect, finalWidth, finalHeight, options)
        attempt = await binarySearchQualityForTarget(nextCanvas, format, targetBytes, options.signal)
        if (finalWidth <= AUTO_DOWNSCALE_MIN_WIDTH) break
      }
    }

    blob = attempt.blob
    targetBytesMet = attempt.met
    appliedQuality = Math.round(attempt.quality * 1000) / 1000
  } else if (targetBytes !== undefined && format === 'image/png' && firstImageData) {
    let scale = 1
    let attempt = await binarySearchPngQualityForTarget(firstImageData, targetBytes, options.signal)
    autoDownscaled = false

    if (!attempt.met && !options.preserveOriginalDimensions && finalWidth > AUTO_DOWNSCALE_MIN_WIDTH) {
      for (let step = 0; step < AUTO_DOWNSCALE_MAX_STEPS && !attempt.met; step += 1) {
        const ratio =
          attempt.result.blob.size > 0
            ? Math.sqrt(targetBytes / attempt.result.blob.size) * 0.92
            : 0.8
        scale *= Math.min(0.8, ratio)
        const nextWidth = Math.max(AUTO_DOWNSCALE_MIN_WIDTH, Math.round(dims.width * scale))
        if (nextWidth >= finalWidth) break
        const nextHeight = Math.max(1, Math.round(dims.height * (nextWidth / dims.width)))

        finalWidth = nextWidth
        finalHeight = nextHeight
        autoDownscaled = true

        const nextCanvas = await renderItemToCanvas(item, sourceRect, finalWidth, finalHeight, options)
        const nextImageData = tryExtractImageData(nextCanvas)
        if (!nextImageData) break
        attempt = await binarySearchPngQualityForTarget(nextImageData, targetBytes, options.signal)
        if (finalWidth <= AUTO_DOWNSCALE_MIN_WIDTH) break
      }
    }

    blob = attempt.result.blob
    targetBytesMet = attempt.met
    appliedQuality = Math.round(attempt.quality * 1000) / 1000
    pngMode = attempt.result.mode
    pngColorCount = attempt.result.colorCount
  } else if (format === 'image/png' && firstImageData) {
    const encoded = await encodeOptimizedPng(firstImageData, { quality, signal: options.signal })
    blob = encoded.blob
    appliedQuality = quality
    pngMode = encoded.mode
    pngColorCount = encoded.colorCount
  } else {
    blob = await canvasToBlob(firstCanvas, format, quality)
    appliedQuality = isLossy ? quality : undefined
    if (targetBytes !== undefined) {
      targetBytesMet = blob.size <= targetBytes
      autoDownscaled = false
    }
  }

  const actualFormat = resolveEncodedImageFormat(format, blob)
  const originalBytes = Math.max(0, item.originalBytes)

  // Step E: Anti-bloat safeguard (adopt original or losslessly strip PNG ancillary metadata chunks)
  let keptOriginal: boolean | undefined
  let metadataStripped: boolean | undefined

  if (
    originalBytes > 0 &&
    blob.size >= originalBytes &&
    !options.forceReencode &&
    !trimmed &&
    finalWidth === item.width &&
    finalHeight === item.height &&
    normalizeMime(item.mimeType) === actualFormat &&
    item.originalBlob
  ) {
    if (actualFormat === 'image/png') {
      let adoptedStripped = false
      try {
        const origBytes = new Uint8Array(await item.originalBlob.arrayBuffer())
        const stripped = stripPngMetadataChunks(origBytes)
        if (stripped && stripped.bytes.byteLength < originalBytes) {
          blob = stripped.blob
          metadataStripped = true
          keptOriginal = false
          pngMode = undefined
          pngColorCount = undefined
          adoptedStripped = true
        }
      } catch {
        // Fall through to adopting originalBlob verbatim below.
      }
      if (!adoptedStripped && item.originalBlob.size <= blob.size) {
        blob = item.originalBlob
        keptOriginal = true
        pngMode = undefined
        pngColorCount = undefined
      }
    } else if (item.originalBlob.size <= blob.size) {
      blob = item.originalBlob
      keptOriginal = true
    }
  }

  if (targetBytes !== undefined && (keptOriginal || metadataStripped)) {
    targetBytesMet = blob.size <= targetBytes
  }

  const outputBytes = blob.size
  const savedBytes = originalBytes - outputBytes
  const savedRatio = originalBytes > 0 ? savedBytes / originalBytes : 0
  const filename = replaceFileExtension(item.name, actualFormat, `compressed-${item.id}`)

  return {
    id: item.id,
    originalName: item.name,
    filename,
    format: actualFormat,
    originalWidth: item.width,
    originalHeight: item.height,
    width: finalWidth,
    height: finalHeight,
    originalBytes,
    outputBytes,
    savedBytes,
    savedRatio,
    targetBytesMet,
    autoDownscaled,
    appliedQuality,
    ...(keptOriginal !== undefined ? { keptOriginal } : {}),
    ...(metadataStripped !== undefined ? { metadataStripped } : {}),
    ...(pngMode !== undefined ? { pngMode } : {}),
    ...(pngColorCount !== undefined ? { pngColorCount } : {}),
    ...(trimmed !== undefined ? { trimmed } : {}),
    ...(trimRect !== undefined ? { trimRect } : {}),
    ...(marginAreaRatio !== undefined ? { marginAreaRatio } : {}),
    ...(hasSignificantMargins !== undefined ? { hasSignificantMargins } : {}),
    blob,
  }
}

/**
 * Batch compress and convert multiple loaded images, computing aggregate byte savings
 * and packaging all outputs into an optional ZIP archive.
 */
export async function compressImages(
  items: ReadonlyArray<LoadedImageItem>,
  options: CompressOptions,
): Promise<CompressBatchResult> {
  const results: CompressResultItem[] = []
  let totalOriginalBytes = 0
  let totalOutputBytes = 0

  for (const item of items) {
    throwIfAborted(options.signal)
    const result = await compressImage(item, options)
    results.push(result)
    totalOriginalBytes += result.originalBytes
    totalOutputBytes += result.outputBytes
  }

  const totalSavedRatio =
    totalOriginalBytes > 0 ? (totalOriginalBytes - totalOutputBytes) / totalOriginalBytes : 0

  const zipFilename = options.zipFilename ?? 'compressed-images.zip'
  const includeZip = options.includeZip ?? true
  const zipBlob =
    includeZip && results.length > 0
      ? await packBlobsToZip(results.map((entry) => ({ filename: entry.filename, blob: entry.blob })))
      : undefined

  return {
    items: results,
    totalOriginalBytes,
    totalOutputBytes,
    totalSavedRatio,
    zipBlob,
    zipFilename,
  }
}
