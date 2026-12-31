/**
 * [INPUT]: depends on canvas helpers from ./canvasHelpers, outer backdrop estimation from ./portraitMattingMath, and shared canvas/image types from ./types
 * [OUTPUT]: exports TrimMarginOptions, TrimMarginAnalysis, detectTrimMarginRect, lanczos3Kernel, lanczos3DownscaleImageData, HighQualityResizeOptions, and drawHighQualityResized
 * [POS]: high-quality separable Lanczos-3 downsampling and uniform solid/transparent outer margin detection primitives within src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { clampNumber, createCanvas, fillBackground, get2dContext } from './canvasHelpers'
import { estimateOuterBackgroundRgb } from './portraitMattingMath'
import type {
  BackgroundFill,
  CanvasContextLike,
  CanvasFactory,
  CanvasLike,
  ImageDataLike,
  ImageDrawable,
  Rect,
} from './types'

// ============================================================================
// Smart Uniform Solid / Transparent Outer Margin Detection
// ============================================================================

export interface TrimMarginOptions {
  /** Breathing margin ratio relative to max(subjectWidth, subjectHeight) (default 0.02). */
  paddingRatio?: number
  /** Per-channel Chebyshev RGB tolerance when matching a uniform solid border (default 14). */
  colorTolerance?: number
  /** Alpha threshold below/at which a pixel is treated as transparent (default 16). */
  alphaThreshold?: number
  /** Minimum trimmed area ratio required to flag hasSignificantMargins (default 0.35). */
  significantThreshold?: number
}

export interface TrimMarginAnalysis {
  trimRect: Rect
  originalWidth: number
  originalHeight: number
  marginAreaRatio: number
  hasSignificantMargins: boolean
  marginKind: 'transparent' | 'solid' | 'none'
  changed: boolean
}

const UNIFORM_BORDER_RATIO = 0.85
const MIN_SUBJECT_SIDE_PX = 8
const MIN_SUBJECT_AREA_RATIO = 0.01

function buildUnchangedTrimAnalysis(width: number, height: number): TrimMarginAnalysis {
  const safeW = Math.max(0, width)
  const safeH = Math.max(0, height)
  return {
    trimRect: { x: 0, y: 0, width: safeW, height: safeH },
    originalWidth: width,
    originalHeight: height,
    marginAreaRatio: 0,
    hasSignificantMargins: false,
    marginKind: 'none',
    changed: false,
  }
}

/**
 * Deterministically inspect the outer 1px perimeter of an RGBA buffer for uniform
 * transparent or solid margins and compute a padded tight bounding rect around the subject.
 */
export function detectTrimMarginRect(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options?: TrimMarginOptions,
): TrimMarginAnalysis {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return buildUnchangedTrimAnalysis(width, height)
  }

  const paddingRatio = clampNumber(options?.paddingRatio ?? 0.02, 0, 0.5)
  const colorTolerance = Math.max(0, options?.colorTolerance ?? 14)
  const alphaThreshold = clampNumber(options?.alphaThreshold ?? 16, 0, 255)
  const significantThreshold = clampNumber(options?.significantThreshold ?? 0.35, 0, 1)

  // Inspect the outer 1px perimeter without double-counting corners.
  let borderTotal = 0
  let transparentBorder = 0
  let opaqueAlphaSum = 0
  let opaqueBorderCount = 0

  const inspectBorderAlpha = (idx: number): void => {
    borderTotal += 1
    const a = rgba[idx + 3]
    if (a <= alphaThreshold) {
      transparentBorder += 1
    } else {
      opaqueAlphaSum += a
      opaqueBorderCount += 1
    }
  }

  for (let x = 0; x < width; x += 1) {
    inspectBorderAlpha(x * 4)
  }
  if (height > 1) {
    const bottomRow = (height - 1) * width
    for (let x = 0; x < width; x += 1) {
      inspectBorderAlpha((bottomRow + x) * 4)
    }
  }
  for (let y = 1; y < height - 1; y += 1) {
    inspectBorderAlpha(y * width * 4)
    if (width > 1) {
      inspectBorderAlpha((y * width + (width - 1)) * 4)
    }
  }

  if (borderTotal === 0) {
    return buildUnchangedTrimAnalysis(width, height)
  }

  let detectedKind: 'transparent' | 'solid'
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  if (transparentBorder / borderTotal >= UNIFORM_BORDER_RATIO) {
    detectedKind = 'transparent'
    for (let y = 0; y < height; y += 1) {
      const rowOffset = y * width
      for (let x = 0; x < width; x += 1) {
        if (rgba[(rowOffset + x) * 4 + 3] > alphaThreshold) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
  } else {
    const [bgR, bgG, bgB] = estimateOuterBackgroundRgb(rgba, width, height)
    const bgAlpha = opaqueBorderCount > 0 ? Math.round(opaqueAlphaSum / opaqueBorderCount) : 255

    const matchesSolidBg = (idx: number): boolean =>
      Math.abs(rgba[idx] - bgR) <= colorTolerance &&
      Math.abs(rgba[idx + 1] - bgG) <= colorTolerance &&
      Math.abs(rgba[idx + 2] - bgB) <= colorTolerance &&
      Math.abs(rgba[idx + 3] - bgAlpha) <= alphaThreshold

    let solidMatches = 0
    for (let x = 0; x < width; x += 1) {
      if (matchesSolidBg(x * 4)) solidMatches += 1
    }
    if (height > 1) {
      const bottomRow = (height - 1) * width
      for (let x = 0; x < width; x += 1) {
        if (matchesSolidBg((bottomRow + x) * 4)) solidMatches += 1
      }
    }
    for (let y = 1; y < height - 1; y += 1) {
      if (matchesSolidBg(y * width * 4)) solidMatches += 1
      if (width > 1 && matchesSolidBg((y * width + (width - 1)) * 4)) solidMatches += 1
    }

    if (solidMatches / borderTotal < UNIFORM_BORDER_RATIO) {
      return buildUnchangedTrimAnalysis(width, height)
    }

    detectedKind = 'solid'
    for (let y = 0; y < height; y += 1) {
      const rowOffset = y * width
      for (let x = 0; x < width; x += 1) {
        if (!matchesSolidBg((rowOffset + x) * 4)) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
  }

  if (minX > maxX || minY > maxY) {
    return buildUnchangedTrimAnalysis(width, height)
  }

  const subjectW = maxX - minX + 1
  const subjectH = maxY - minY + 1
  const totalArea = width * height

  if (
    subjectW < MIN_SUBJECT_SIDE_PX ||
    subjectH < MIN_SUBJECT_SIDE_PX ||
    (subjectW * subjectH) / totalArea < MIN_SUBJECT_AREA_RATIO
  ) {
    return buildUnchangedTrimAnalysis(width, height)
  }

  const pad = Math.round(Math.max(subjectW, subjectH) * paddingRatio)
  const trimX = Math.max(0, minX - pad)
  const trimY = Math.max(0, minY - pad)
  const trimRight = Math.min(width, maxX + 1 + pad)
  const trimBottom = Math.min(height, maxY + 1 + pad)
  const trimW = Math.max(1, trimRight - trimX)
  const trimH = Math.max(1, trimBottom - trimY)

  const changed = trimW < width || trimH < height
  if (!changed) {
    return buildUnchangedTrimAnalysis(width, height)
  }

  const marginAreaRatio = clampNumber(1 - (trimW * trimH) / totalArea, 0, 1)
  return {
    trimRect: { x: trimX, y: trimY, width: trimW, height: trimH },
    originalWidth: width,
    originalHeight: height,
    marginAreaRatio,
    hasSignificantMargins: marginAreaRatio >= significantThreshold,
    marginKind: detectedKind,
    changed: true,
  }
}

// ============================================================================
// Separable 2-Pass Lanczos-3 Resampling (Premultiplied Alpha)
// ============================================================================

const LANCZOS_A = 3
const YIELD_PIXEL_THRESHOLD = 500_000

interface FilterTable {
  starts: Int32Array
  counts: Int32Array
  offsets: Int32Array
  weights: Float32Array
}

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Resampling aborted.', 'AbortError')
  }
  const err = new Error('Resampling aborted.')
  err.name = 'AbortError'
  return err
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

/**
 * Evaluate the normalized Lanczos-3 window kernel L3(x) = sinc(x) * sinc(x / 3) for |x| < 3.
 */
export function lanczos3Kernel(x: number): number {
  if (!Number.isFinite(x)) return 0
  const ax = Math.abs(x)
  if (ax < 1e-8) return 1
  if (ax >= LANCZOS_A) return 0
  const pix = Math.PI * ax
  const pixOverA = pix / LANCZOS_A
  return (Math.sin(pix) / pix) * (Math.sin(pixOverA) / pixOverA)
}

function buildLanczos3Table(srcSize: number, dstSize: number): FilterTable {
  const starts = new Int32Array(dstSize)
  const counts = new Int32Array(dstSize)
  const offsets = new Int32Array(dstSize)

  if (srcSize === dstSize) {
    const weights = new Float32Array(dstSize)
    for (let i = 0; i < dstSize; i += 1) {
      starts[i] = i
      counts[i] = 1
      offsets[i] = i
      weights[i] = 1
    }
    return { starts, counts, offsets, weights }
  }

  const ratio = srcSize / dstSize
  const filterScale = ratio > 1 ? ratio : 1
  const support = LANCZOS_A * filterScale

  let totalTaps = 0
  for (let dstIdx = 0; dstIdx < dstSize; dstIdx += 1) {
    const center = (dstIdx + 0.5) * ratio - 0.5
    let left = Math.max(0, Math.ceil(center - support))
    let right = Math.min(srcSize - 1, Math.floor(center + support))
    if (left > right) {
      const nearest = Math.max(0, Math.min(srcSize - 1, Math.round(center)))
      left = nearest
      right = nearest
    }
    const count = right - left + 1
    starts[dstIdx] = left
    counts[dstIdx] = count
    offsets[dstIdx] = totalTaps
    totalTaps += count
  }

  const weights = new Float32Array(totalTaps)
  const invScale = 1 / filterScale

  for (let dstIdx = 0; dstIdx < dstSize; dstIdx += 1) {
    const center = (dstIdx + 0.5) * ratio - 0.5
    const start = starts[dstIdx]
    const count = counts[dstIdx]
    const offset = offsets[dstIdx]

    let weightSum = 0
    for (let k = 0; k < count; k += 1) {
      const w = lanczos3Kernel((start + k - center) * invScale)
      weights[offset + k] = w
      weightSum += w
    }

    if (Math.abs(weightSum) > 1e-12) {
      const invSum = 1 / weightSum
      for (let k = 0; k < count; k += 1) {
        weights[offset + k] *= invSum
      }
    } else {
      const uniform = 1 / count
      for (let k = 0; k < count; k += 1) {
        weights[offset + k] = uniform
      }
    }
  }

  return { starts, counts, offsets, weights }
}

/**
 * Separable 2-pass Lanczos-3 resampler with premultiplied alpha weighting so transparent
 * edges stay fringe-free and opaque details remain sharp.
 */
export async function lanczos3DownscaleImageData(
  source: ImageDataLike,
  targetWidth: number,
  targetHeight: number,
  options?: { signal?: AbortSignal },
): Promise<ImageDataLike> {
  throwIfAborted(options?.signal)

  const srcW = Math.max(0, Math.floor(source.width))
  const srcH = Math.max(0, Math.floor(source.height))
  const dstW = Math.max(1, Math.round(targetWidth))
  const dstH = Math.max(1, Math.round(targetHeight))

  if (srcW === 0 || srcH === 0 || source.data.length < srcW * srcH * 4) {
    return {
      width: dstW,
      height: dstH,
      data: new Uint8ClampedArray(dstW * dstH * 4),
    }
  }

  if (srcW === dstW && srcH === dstH) {
    return {
      width: dstW,
      height: dstH,
      data: new Uint8ClampedArray(source.data.subarray(0, srcW * srcH * 4)),
    }
  }

  const xTable = buildLanczos3Table(srcW, dstW)
  const yTable = buildLanczos3Table(srcH, dstH)

  const srcData = source.data
  const temp = new Float32Array(dstW * srcH * 4)
  const inv255 = 1 / 255
  const shouldYield = srcW * srcH > YIELD_PIXEL_THRESHOLD

  // Pass 1: Horizontal Lanczos-3 into premultiplied float buffer (r*a, g*a, b*a, a).
  for (let y = 0; y < srcH; y += 1) {
    if (shouldYield && y > 0 && (y & 127) === 0) {
      throwIfAborted(options?.signal)
      await yieldToMainThread()
      throwIfAborted(options?.signal)
    }

    const srcRowOffset = y * srcW
    const tmpRowOffset = y * dstW

    for (let dx = 0; dx < dstW; dx += 1) {
      const start = xTable.starts[dx]
      const count = xTable.counts[dx]
      const wOff = xTable.offsets[dx]

      let pr = 0
      let pg = 0
      let pb = 0
      let pa = 0

      for (let k = 0; k < count; k += 1) {
        const w = xTable.weights[wOff + k]
        const pIdx = (srcRowOffset + start + k) * 4
        const a = srcData[pIdx + 3] * inv255
        const wa = w * a
        pr += srcData[pIdx] * wa
        pg += srcData[pIdx + 1] * wa
        pb += srcData[pIdx + 2] * wa
        pa += wa
      }

      const outIdx = (tmpRowOffset + dx) * 4
      temp[outIdx] = pr
      temp[outIdx + 1] = pg
      temp[outIdx + 2] = pb
      temp[outIdx + 3] = pa
    }
  }

  // Pass 2: Vertical cache-sequential Lanczos-3 and unpremultiply into clamped RGBA bytes.
  const outData = new Uint8ClampedArray(dstW * dstH * 4)
  const rowFloatLen = dstW * 4
  const rowAccum = new Float32Array(rowFloatLen)

  for (let dy = 0; dy < dstH; dy += 1) {
    if (shouldYield && dy > 0 && (dy & 127) === 0) {
      throwIfAborted(options?.signal)
      await yieldToMainThread()
      throwIfAborted(options?.signal)
    }

    rowAccum.fill(0)
    const start = yTable.starts[dy]
    const count = yTable.counts[dy]
    const wOff = yTable.offsets[dy]

    for (let k = 0; k < count; k += 1) {
      const w = yTable.weights[wOff + k]
      const tmpRowStart = (start + k) * rowFloatLen
      for (let i = 0; i < rowFloatLen; i += 1) {
        rowAccum[i] += temp[tmpRowStart + i] * w
      }
    }

    const outRowStart = dy * rowFloatLen
    for (let dx = 0; dx < dstW; dx += 1) {
      const rIdx = dx * 4
      const pa = rowAccum[rIdx + 3]
      const outIdx = outRowStart + rIdx
      const clampedA = pa <= 0 ? 0 : pa >= 1 ? 1 : pa
      const alphaByte = Math.round(clampedA * 255)

      if (alphaByte <= 0 || pa <= 1e-4) {
        outData[outIdx] = 0
        outData[outIdx + 1] = 0
        outData[outIdx + 2] = 0
        outData[outIdx + 3] = 0
      } else {
        const invPa = 1 / pa
        outData[outIdx] = Math.round(clampNumber(rowAccum[rIdx] * invPa, 0, 255))
        outData[outIdx + 1] = Math.round(clampNumber(rowAccum[rIdx + 1] * invPa, 0, 255))
        outData[outIdx + 2] = Math.round(clampNumber(rowAccum[rIdx + 2] * invPa, 0, 255))
        outData[outIdx + 3] = alphaByte
      }
    }
  }

  return {
    width: dstW,
    height: dstH,
    data: outData,
  }
}

// ============================================================================
// High-Quality Canvas Resizing Wrapper
// ============================================================================

export interface HighQualityResizeOptions {
  createCanvas?: CanvasFactory
  background?: BackgroundFill
  forceOpaqueFallback?: string
  signal?: AbortSignal
}

function hasActiveBackground(
  background?: BackgroundFill,
  forceOpaqueFallback?: string,
): boolean {
  if (forceOpaqueFallback) return true
  if (!background) return false
  if (typeof background === 'string') {
    return background.trim().toLowerCase() !== 'transparent'
  }
  return background.stops.length > 0
}

function toContextImageData(ctx: CanvasContextLike, img: ImageDataLike): ImageDataLike {
  if (typeof ctx.createImageData === 'function') {
    const nativeData = ctx.createImageData(img.width, img.height)
    nativeData.data.set(img.data)
    return nativeData
  }
  if (typeof ImageData !== 'undefined') {
    return new ImageData(new Uint8ClampedArray(img.data), img.width, img.height)
  }
  return img
}

function tryGetImageData(
  ctx: CanvasContextLike,
  width: number,
  height: number,
): ImageDataLike | null {
  if (typeof ctx.getImageData !== 'function') return null
  try {
    const imgData = ctx.getImageData(0, 0, width, height)
    if (
      !imgData ||
      !imgData.data ||
      imgData.width !== width ||
      imgData.height !== height ||
      imgData.data.length < width * height * 4
    ) {
      return null
    }
    return imgData
  } catch {
    return null
  }
}

function compositeSourceOver(fg: ImageDataLike, bg: ImageDataLike): ImageDataLike {
  const width = fg.width
  const height = fg.height
  const len = width * height * 4
  const out = new Uint8ClampedArray(len)
  const fgData = fg.data
  const bgData = bg.data

  for (let idx = 0; idx < len; idx += 4) {
    const saByte = fgData[idx + 3]
    if (saByte === 255) {
      out[idx] = fgData[idx]
      out[idx + 1] = fgData[idx + 1]
      out[idx + 2] = fgData[idx + 2]
      out[idx + 3] = 255
      continue
    }
    if (saByte === 0) {
      out[idx] = bgData[idx]
      out[idx + 1] = bgData[idx + 1]
      out[idx + 2] = bgData[idx + 2]
      out[idx + 3] = bgData[idx + 3]
      continue
    }

    const sa = saByte / 255
    const da = bgData[idx + 3] / 255
    const invSa = 1 - sa
    const outA = sa + da * invSa

    if (outA <= 0) {
      out[idx] = 0
      out[idx + 1] = 0
      out[idx + 2] = 0
      out[idx + 3] = 0
    } else {
      const bgWeight = da * invSa
      const invOutA = 1 / outA
      out[idx] = Math.round(clampNumber((fgData[idx] * sa + bgData[idx] * bgWeight) * invOutA, 0, 255))
      out[idx + 1] = Math.round(
        clampNumber((fgData[idx + 1] * sa + bgData[idx + 1] * bgWeight) * invOutA, 0, 255),
      )
      out[idx + 2] = Math.round(
        clampNumber((fgData[idx + 2] * sa + bgData[idx + 2] * bgWeight) * invOutA, 0, 255),
      )
      out[idx + 3] = Math.round(clampNumber(outA * 255, 0, 255))
    }
  }

  return { width, height, data: out }
}

/**
 * Render `sourceRect` into a `targetWidth x targetHeight` canvas using separable Lanczos-3
 * downsampling when strictly downscaling on pixel-capable canvases, and falling back cleanly
 * to standard Canvas 2D `drawImage` when upscaling, matching 1:1, or running under fake canvases.
 */
export async function drawHighQualityResized(
  source: ImageDrawable,
  sourceRect: Rect,
  targetWidth: number,
  targetHeight: number,
  options?: HighQualityResizeOptions,
): Promise<CanvasLike> {
  throwIfAborted(options?.signal)

  const targetCanvas = createCanvas(targetWidth, targetHeight, options?.createCanvas)
  const targetCtx = get2dContext(targetCanvas)
  const outW = targetCanvas.width
  const outH = targetCanvas.height

  const srcRectW = Math.max(1, Math.round(sourceRect.width))
  const srcRectH = Math.max(1, Math.round(sourceRect.height))
  const isStrictlyDownscaling = outW < srcRectW || outH < srcRectH
  const canReadWritePixels =
    typeof targetCtx.getImageData === 'function' && typeof targetCtx.putImageData === 'function'

  if (isStrictlyDownscaling && canReadWritePixels) {
    let srcImageData: ImageDataLike | null = null
    try {
      const srcCanvas = createCanvas(srcRectW, srcRectH, options?.createCanvas)
      const srcCtx = get2dContext(srcCanvas)
      srcCtx.drawImage(
        source,
        sourceRect.x,
        sourceRect.y,
        sourceRect.width,
        sourceRect.height,
        0,
        0,
        srcCanvas.width,
        srcCanvas.height,
      )
      srcImageData = tryGetImageData(srcCtx, srcCanvas.width, srcCanvas.height)
    } catch {
      // Fall through to standard Canvas 2D drawImage when source extraction fails.
    }

    if (srcImageData) {
      const downscaled = await lanczos3DownscaleImageData(srcImageData, outW, outH, {
        signal: options?.signal,
      })

      try {
        if (hasActiveBackground(options?.background, options?.forceOpaqueFallback)) {
          fillBackground(targetCtx, outW, outH, options?.background, options?.forceOpaqueFallback)
          const bgData = tryGetImageData(targetCtx, outW, outH)
          const finalPixels = bgData ? compositeSourceOver(downscaled, bgData) : downscaled
          targetCtx.putImageData!(toContextImageData(targetCtx, finalPixels), 0, 0)
        } else {
          targetCtx.putImageData!(toContextImageData(targetCtx, downscaled), 0, 0)
        }
        return targetCanvas
      } catch {
        // Fall through to standard Canvas 2D drawImage when putImageData fails.
      }
    }
  }

  fillBackground(targetCtx, outW, outH, options?.background, options?.forceOpaqueFallback)
  targetCtx.drawImage(
    source,
    sourceRect.x,
    sourceRect.y,
    sourceRect.width,
    sourceRect.height,
    0,
    0,
    outW,
    outH,
  )
  return targetCanvas
}
