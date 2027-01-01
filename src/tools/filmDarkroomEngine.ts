/**
 * [INPUT]: depends on clampNumber from ./canvasHelpers, ExifSummary from ./exifReader, BUILTIN_LOCAL_MODELS/EnsureLocalModelOptions/LocalOnnxExecutionProvider/inspectLocalModelStatus/loadLocalOnnxSession from ./localModelManager, and linearToSrgbByte/srgbByteToLinear from ./portraitMattingMath
 * [OUTPUT]: exports FILM_STOCK_PRESETS, DEFAULT_FILM_DARKROOM_PARAMS, DEPTH_MODEL_INPUT_SIDE, estimateMonocularDepthMap, sampleFocusDepthAtPoint, buildGeometricDefocusMap, applyDepthOfFieldBokeh, renderFilmDarkroomRgba, renderDepthColormapRgba, formatExifCameraCaption, computeGalleryFrameLayout, and TypeScript interfaces
 * [POS]: pure 100% browser-local physical film color, red-layer halation, midtone-weighted organic silver grain, dual-tier optical depth-of-field bokeh (0MB radial/tilt-shift + consent-gated Depth Anything V2 Small ONNX), and EXIF gallery frame layout engine in src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { clampNumber } from './canvasHelpers'
import type { ExifSummary } from './exifReader'
import {
  BUILTIN_LOCAL_MODELS,
  inspectLocalModelStatus,
  loadLocalOnnxSession,
  type EnsureLocalModelOptions,
  type LocalOnnxExecutionProvider,
} from './localModelManager'
import { linearToSrgbByte, srgbByteToLinear } from './portraitMattingMath'

/** ViT-S /14 input side (26 * 14 = 364) balancing fine subject edges and fast WebGPU/WASM latency. */
export const DEPTH_MODEL_INPUT_SIDE = 364

export type FilmStockId =
  | 'none'
  | 'kodak-gold'
  | 'portra-soft'
  | 'fuji-classic'
  | 'cine-800t'
  | 'tri-x-mono'

export type BokehMode = 'off' | 'radial' | 'tilt-shift' | 'ai-depth'

export type FilmFrameStyle = 'none' | 'gallery-bottom' | 'polaroid' | 'cinema-matte'

export type FilmFramePaper = 'paper-cream' | 'pure-white' | 'obsidian-dark'

export interface FilmStockPreset {
  readonly id: FilmStockId
  readonly code: string
  readonly isoBadge: string
  readonly isMonochrome: boolean
  /** Row-major 3x3 linear-light channel crosstalk matrix. */
  readonly matrix: readonly [
    number, number, number,
    number, number, number,
    number, number, number,
  ]
  readonly shadowTint: readonly [number, number, number]
  readonly highlightTint: readonly [number, number, number]
  readonly contrast: number
  readonly shoulder: number
  readonly saturation: number
  readonly defaultHalation: number
  readonly defaultGrain: number
}

export interface FilmDarkroomParams {
  readonly filmStock: FilmStockId
  /** Blend factor 0..1 between linear ungraded input and active film stock. */
  readonly filmStrength: number
  /** Exposure compensation in stops (-1.5..+1.5 EV). */
  readonly exposureEv: number
  /** White-balance warmth shift (-1..+1). */
  readonly warmth: number
  /** Red-layer emulsion halation glow intensity (0..1). */
  readonly halationAmount: number
  /** Luminance-weighted organic silver grain intensity (0..1). */
  readonly grainAmount: number
  /** Natural cos^4 optical lens vignette (0..1). */
  readonly vignetteAmount: number
  /** Deterministic PRNG seed for grain reproducibility. */
  readonly grainSeed?: number
  /** Depth-of-field bokeh mode ('off' | 'radial' | 'tilt-shift' | 'ai-depth'). */
  readonly bokehMode: BokehMode
  /** Normalized optical aperture blur strength (0..1). */
  readonly bokehAmount: number
  /** Normalized focal point X in [0, 1]. */
  readonly focusX: number
  /** Normalized focal point Y in [0, 1]. */
  readonly focusY: number
  /** Clear in-focus depth / spatial tolerance band in [0.04, 0.55]. */
  readonly focusRange: number
  /** Planar tilt angle in degrees (-45..+45) used when bokehMode === 'tilt-shift'. */
  readonly tiltAngleDeg?: number
}

export interface MonocularDepthEstimate {
  readonly width: number
  readonly height: number
  /** Normalized relative closeness map in [0, 1] (1 = foreground closest, 0 = background infinity). */
  readonly depthMap: Float32Array
  readonly provider: LocalOnnxExecutionProvider
}

export interface FilmDarkroomRenderOptions extends EnsureLocalModelOptions {
  /** Optional pre-computed monocular depth map matching (or resampled to) the source image. */
  readonly precomputedDepthMap?: Float32Array | null
  readonly precomputedDepthWidth?: number
  readonly precomputedDepthHeight?: number
}

export interface FilmDarkroomRenderResult {
  readonly width: number
  readonly height: number
  readonly rgba: Uint8ClampedArray
  readonly resolvedBokehMode: Exclude<BokehMode, 'ai-depth'> | 'ai-depth'
  readonly aiDepthAvailableToUpgrade: boolean
  readonly depthMap: Float32Array | null
}

export interface FormattedCameraCaption {
  readonly cameraTitle: string
  readonly specsLine: string
  readonly dateStamp: string
  readonly fromExif: boolean
}

export interface GalleryFrameLayout {
  readonly frameStyle: FilmFrameStyle
  readonly canvasWidth: number
  readonly canvasHeight: number
  readonly photoX: number
  readonly photoY: number
  readonly photoWidth: number
  readonly photoHeight: number
  readonly captionBarTop: number
  readonly captionBarHeight: number
  readonly backgroundHex: string
  readonly primaryTextHex: string
  readonly secondaryTextHex: string
  readonly accentRuleHex: string
}

export const FILM_STOCK_PRESETS: Readonly<Record<FilmStockId, FilmStockPreset>> = {
  none: {
    id: 'none',
    code: 'STD',
    isoBadge: 'RAW',
    isMonochrome: false,
    matrix: [
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
    ],
    shadowTint: [0, 0, 0],
    highlightTint: [1, 1, 1],
    contrast: 1,
    shoulder: 0,
    saturation: 1,
    defaultHalation: 0,
    defaultGrain: 0,
  },
  'kodak-gold': {
    id: 'kodak-gold',
    code: 'GOLD 200',
    isoBadge: 'ISO 200',
    isMonochrome: false,
    matrix: [
      1.06, 0.04, -0.02,
      0.02, 0.99, -0.01,
      -0.02, 0.03, 0.91,
    ],
    shadowTint: [0.008, 0.004, 0.001],
    highlightTint: [1.06, 1.01, 0.91],
    contrast: 1.12,
    shoulder: 0.34,
    saturation: 1.14,
    defaultHalation: 0.16,
    defaultGrain: 0.2,
  },
  'portra-soft': {
    id: 'portra-soft',
    code: 'PORTRA 400',
    isoBadge: 'ISO 400',
    isMonochrome: false,
    matrix: [
      1.03, 0.03, -0.01,
      0.01, 1.0, 0.01,
      -0.01, 0.04, 0.96,
    ],
    shadowTint: [0.005, 0.006, 0.008],
    highlightTint: [1.04, 1.01, 0.96],
    contrast: 1.04,
    shoulder: 0.44,
    saturation: 0.96,
    defaultHalation: 0.12,
    defaultGrain: 0.15,
  },
  'fuji-classic': {
    id: 'fuji-classic',
    code: 'CLASSIC 400',
    isoBadge: 'ISO 400',
    isMonochrome: false,
    matrix: [
      0.98, 0.03, -0.01,
      0.01, 1.03, 0.02,
      -0.01, 0.05, 0.99,
    ],
    shadowTint: [0.001, 0.008, 0.009],
    highlightTint: [1.02, 1.01, 0.97],
    contrast: 1.16,
    shoulder: 0.36,
    saturation: 0.92,
    defaultHalation: 0.14,
    defaultGrain: 0.18,
  },
  'cine-800t': {
    id: 'cine-800t',
    code: 'CINE 800T',
    isoBadge: 'ISO 800T',
    isMonochrome: false,
    matrix: [
      1.02, 0.02, -0.02,
      -0.01, 0.99, 0.04,
      -0.02, 0.06, 1.05,
    ],
    shadowTint: [0.001, 0.007, 0.016],
    highlightTint: [1.07, 0.99, 0.93],
    contrast: 1.14,
    shoulder: 0.42,
    saturation: 1.06,
    defaultHalation: 0.42,
    defaultGrain: 0.25,
  },
  'tri-x-mono': {
    id: 'tri-x-mono',
    code: 'TRI-X 400',
    isoBadge: 'B&W 400',
    isMonochrome: true,
    matrix: [
      0.31, 0.57, 0.12,
      0.31, 0.57, 0.12,
      0.31, 0.57, 0.12,
    ],
    shadowTint: [0.004, 0.004, 0.003],
    highlightTint: [1.02, 1.01, 0.99],
    contrast: 1.24,
    shoulder: 0.38,
    saturation: 0,
    defaultHalation: 0.08,
    defaultGrain: 0.3,
  },
}

export const DEFAULT_FILM_DARKROOM_PARAMS: FilmDarkroomParams = {
  filmStock: 'kodak-gold',
  filmStrength: 0.88,
  exposureEv: 0,
  warmth: 0,
  halationAmount: FILM_STOCK_PRESETS['kodak-gold'].defaultHalation,
  grainAmount: FILM_STOCK_PRESETS['kodak-gold'].defaultGrain,
  vignetteAmount: 0.16,
  grainSeed: 20261231,
  bokehMode: 'off',
  bokehAmount: 0.45,
  focusX: 0.5,
  focusY: 0.46,
  focusRange: 0.18,
  tiltAngleDeg: 0,
}

const IMAGENET_MEAN = [0.485, 0.456, 0.406] as const
const IMAGENET_STD = [0.229, 0.224, 0.225] as const

// ============================================================================
// Fast Linear-Time Separable Box Blur & Bilinear Resampling
// ============================================================================

function boxBlur1DFloat(
  src: Float32Array,
  dst: Float32Array,
  width: number,
  height: number,
  radius: number,
): void {
  if (radius <= 0 || width <= 1 || height <= 1) {
    dst.set(src)
    return
  }
  const r = Math.min(radius, Math.max(1, Math.min(width, height) - 1))
  const temp = new Float32Array(width * height)
  const invWindow = 1 / (2 * r + 1)

  // Horizontal pass
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width
    let acc = src[rowOffset] * (r + 1)
    for (let x = 1; x <= r; x += 1) {
      acc += src[rowOffset + Math.min(width - 1, x)]
    }
    for (let x = 0; x < width; x += 1) {
      temp[rowOffset + x] = acc * invWindow
      const leftIdx = Math.max(0, x - r)
      const rightIdx = Math.min(width - 1, x + r + 1)
      acc += src[rowOffset + rightIdx] - src[rowOffset + leftIdx]
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x += 1) {
    let acc = temp[x] * (r + 1)
    for (let y = 1; y <= r; y += 1) {
      acc += temp[Math.min(height - 1, y) * width + x]
    }
    for (let y = 0; y < height; y += 1) {
      dst[y * width + x] = acc * invWindow
      const topIdx = Math.max(0, y - r)
      const botIdx = Math.min(height - 1, y + r + 1)
      acc += temp[botIdx * width + x] - temp[topIdx * width + x]
    }
  }
}

function gaussianApproxFloat(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const r = Math.max(1, Math.round(radius))
  const bufA = new Float32Array(width * height)
  const bufB = new Float32Array(width * height)
  boxBlur1DFloat(src, bufA, width, height, r)
  boxBlur1DFloat(bufA, bufB, width, height, r)
  return bufB
}

function resampleFloatMapBilinear(
  src: Float32Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Float32Array {
  if (srcW === dstW && srcH === dstH) {
    return new Float32Array(src)
  }
  const out = new Float32Array(dstW * dstH)
  const scaleX = srcW / Math.max(1, dstW)
  const scaleY = srcH / Math.max(1, dstH)

  for (let y = 0; y < dstH; y += 1) {
    const sy = clampNumber((y + 0.5) * scaleY - 0.5, 0, srcH - 1)
    const y0 = Math.floor(sy)
    const y1 = Math.min(srcH - 1, y0 + 1)
    const fy = sy - y0

    for (let x = 0; x < dstW; x += 1) {
      const sx = clampNumber((x + 0.5) * scaleX - 0.5, 0, srcW - 1)
      const x0 = Math.floor(sx)
      const x1 = Math.min(srcW - 1, x0 + 1)
      const fx = sx - x0

      const v00 = src[y0 * srcW + x0]
      const v10 = src[y0 * srcW + x1]
      const v01 = src[y1 * srcW + x0]
      const v11 = src[y1 * srcW + x1]
      const top = v00 + (v10 - v00) * fx
      const bot = v01 + (v11 - v01) * fx
      out[y * dstW + x] = top + (bot - top) * fy
    }
  }
  return out
}

// ============================================================================
// Monocular Depth Estimation (Opt-in Depth Anything V2 Small ONNX)
// ============================================================================

function buildDepthModelInputTensor(
  rgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  modelSide: number,
): Float32Array {
  const plane = modelSide * modelSide
  const chw = new Float32Array(3 * plane)
  const scaleX = srcW / modelSide
  const scaleY = srcH / modelSide

  for (let y = 0; y < modelSide; y += 1) {
    const sy = clampNumber((y + 0.5) * scaleY - 0.5, 0, srcH - 1)
    const y0 = Math.floor(sy)
    const y1 = Math.min(srcH - 1, y0 + 1)
    const fy = sy - y0

    for (let x = 0; x < modelSide; x += 1) {
      const sx = clampNumber((x + 0.5) * scaleX - 0.5, 0, srcW - 1)
      const x0 = Math.floor(sx)
      const x1 = Math.min(srcW - 1, x0 + 1)
      const fx = sx - x0

      const p00 = (y0 * srcW + x0) * 4
      const p10 = (y0 * srcW + x1) * 4
      const p01 = (y1 * srcW + x0) * 4
      const p11 = (y1 * srcW + x1) * 4
      const dstIdx = y * modelSide + x

      for (let c = 0; c < 3; c += 1) {
        const top = rgba[p00 + c] + (rgba[p10 + c] - rgba[p00 + c]) * fx
        const bot = rgba[p01 + c] + (rgba[p11 + c] - rgba[p01 + c]) * fx
        const norm01 = (top + (bot - top) * fy) / 255
        chw[c * plane + dstIdx] = (norm01 - IMAGENET_MEAN[c]) / IMAGENET_STD[c]
      }
    }
  }
  return chw
}

function normalizeRelativeDepthTensor(
  raw: ArrayLike<number>,
  count: number,
): Float32Array {
  const out = new Float32Array(count)
  if (count === 0) return out

  let minVal = Number.POSITIVE_INFINITY
  let maxVal = Number.NEGATIVE_INFINITY
  for (let i = 0; i < count; i += 1) {
    const v = Number(raw[i])
    if (!Number.isFinite(v)) continue
    if (v < minVal) minVal = v
    if (v > maxVal) maxVal = v
  }

  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal) || maxVal - minVal < 1e-7) {
    out.fill(0.5)
    return out
  }

  // Build a 256-bin histogram to clip 1% extreme outliers for stable contrast
  const bins = new Uint32Array(256)
  const span = maxVal - minVal
  for (let i = 0; i < count; i += 1) {
    const v = Number(raw[i])
    const norm = Number.isFinite(v) ? clampNumber((v - minVal) / span, 0, 1) : 0.5
    bins[Math.min(255, Math.floor(norm * 255.999))] += 1
  }

  const lowTarget = Math.floor(count * 0.01)
  const highTarget = Math.ceil(count * 0.99)
  let acc = 0
  let lowBin = 0
  let highBin = 255
  for (let b = 0; b < 256; b += 1) {
    acc += bins[b]
    if (acc >= lowTarget) {
      lowBin = b
      break
    }
  }
  acc = 0
  for (let b = 0; b < 256; b += 1) {
    acc += bins[b]
    if (acc >= highTarget) {
      highBin = b
      break
    }
  }

  const lo = minVal + (lowBin / 255) * span
  const hi = Math.max(lo + 1e-5, minVal + (highBin / 255) * span)
  const invRange = 1 / (hi - lo)

  for (let i = 0; i < count; i += 1) {
    const v = Number(raw[i])
    out[i] = Number.isFinite(v) ? clampNumber((v - lo) * invRange, 0, 1) : 0.5
  }
  return out
}

/**
 * Run browser-local monocular depth estimation using `BUILTIN_LOCAL_MODELS['depth-anything-v2-small']`.
 * Enforces strict opt-in download gating (`LocalModelConsentRequiredError` when uncached & `userInitiated !== true`).
 */
export async function estimateMonocularDepthMap(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: EnsureLocalModelOptions = {},
): Promise<MonocularDepthEstimate> {
  const spec = BUILTIN_LOCAL_MODELS['depth-anything-v2-small']
  const bundle = await loadLocalOnnxSession(spec, options)
  const modelSide = DEPTH_MODEL_INPUT_SIDE
  const chw = buildDepthModelInputTensor(rgba, width, height, modelSide)
  const inputTensor = new bundle.Tensor('float32', chw, [1, 3, modelSide, modelSide])

  const sessionWithNames = bundle.session as {
    inputNames?: readonly string[]
    run(feeds: Record<string, unknown>): Promise<Record<string, { data: ArrayLike<number>; dims: readonly number[] }>>
  }
  const inputName =
    sessionWithNames.inputNames && sessionWithNames.inputNames.length > 0
      ? sessionWithNames.inputNames[0]
      : 'pixel_values'

  let outputs: Record<string, { data: ArrayLike<number>; dims: readonly number[] }>
  try {
    outputs = await sessionWithNames.run({ [inputName]: inputTensor })
  } catch {
    outputs = await sessionWithNames.run({ image: inputTensor })
  }

  const firstKey = Object.keys(outputs)[0]
  if (!firstKey || !outputs[firstKey]) {
    throw new Error('Depth Anything V2 session returned no output tensor.')
  }
  const tensor = outputs[firstKey]
  const dims = tensor.dims
  const outH = dims.length >= 2 ? Number(dims[dims.length - 2]) || modelSide : modelSide
  const outW = dims.length >= 2 ? Number(dims[dims.length - 1]) || modelSide : modelSide
  const normalizedSmall = normalizeRelativeDepthTensor(tensor.data, outW * outH)
  const upsampled = resampleFloatMapBilinear(normalizedSmall, outW, outH, width, height)

  return {
    width,
    height,
    depthMap: upsampled,
    provider: bundle.provider,
  }
}

/**
 * Sample median/average relative depth in a 5x5 neighborhood around normalized `(focusX, focusY)`.
 */
export function sampleFocusDepthAtPoint(
  depthMap: Float32Array,
  width: number,
  height: number,
  focusX: number,
  focusY: number,
): number {
  if (width <= 0 || height <= 0 || depthMap.length < width * height) return 0.5
  const cx = Math.round(clampNumber(focusX, 0, 1) * (width - 1))
  const cy = Math.round(clampNumber(focusY, 0, 1) * (height - 1))
  let sum = 0
  let count = 0
  for (let dy = -2; dy <= 2; dy += 1) {
    const yy = clampNumber(cy + dy, 0, height - 1)
    for (let dx = -2; dx <= 2; dx += 1) {
      const xx = clampNumber(cx + dx, 0, width - 1)
      sum += depthMap[yy * width + xx]
      count += 1
    }
  }
  return count > 0 ? clampNumber(sum / count, 0, 1) : 0.5
}

/**
 * Build a 0 MB geometric Circle-of-Confusion (`0..1`) defocus field for `'radial'` or `'tilt-shift'`.
 */
export function buildGeometricDefocusMap(
  width: number,
  height: number,
  params: Pick<
    FilmDarkroomParams,
    'bokehMode' | 'focusX' | 'focusY' | 'focusRange' | 'tiltAngleDeg'
  >,
): Float32Array {
  const count = width * height
  const coc = new Float32Array(count)
  if (params.bokehMode === 'off' || width <= 0 || height <= 0) {
    return coc
  }

  const fx = clampNumber(params.focusX, 0, 1)
  const fy = clampNumber(params.focusY, 0, 1)
  const clearZone = clampNumber(params.focusRange, 0.04, 0.65)
  const invTransition = 1 / Math.max(0.08, 1 - clearZone)
  const aspect = width / Math.max(1, height)
  const rad = ((params.tiltAngleDeg ?? 0) * Math.PI) / 180
  const nx = Math.sin(rad)
  const ny = Math.cos(rad)

  for (let y = 0; y < height; y += 1) {
    const uy = (y + 0.5) / height
    const dy = uy - fy

    for (let x = 0; x < width; x += 1) {
      const ux = (x + 0.5) / width
      const dx = (ux - fx) * (aspect >= 1 ? aspect : 1)
      const dyScaled = dy * (aspect < 1 ? 1 / aspect : 1)

      let dist: number
      if (params.bokehMode === 'tilt-shift') {
        dist = Math.abs((ux - fx) * nx + (uy - fy) * ny) * 1.65
      } else {
        dist = Math.hypot(dx, dyScaled) * 1.25
      }

      const t = clampNumber((dist - clearZone) * invTransition, 0, 1)
      // Smooth hermite ramp so the focal transition never shows a hard boundary line
      coc[y * width + x] = t * t * (3 - 2 * t)
    }
  }
  return coc
}

// ============================================================================
// Linear-Light Optical Bokeh, Film Emulsion, Halation & Organic Silver Grain
// ============================================================================

/**
 * Apply physically motivated linear-light Depth-of-Field defocus with specular highlight bokeh boost
 * and foreground-occlusion halo suppression.
 */
export function applyDepthOfFieldBokeh(params: {
  linR: Float32Array
  linG: Float32Array
  linB: Float32Array
  width: number
  height: number
  cocMap: Float32Array
  depthMap: Float32Array | null
  focalDepth: number
  bokehAmount: number
}): void {
  const { linR, linG, linB, width, height, cocMap, depthMap, focalDepth, bokehAmount } = params
  const strength = clampNumber(bokehAmount, 0, 1)
  if (strength <= 0.005 || width < 4 || height < 4) return

  const count = width * height
  const shortSide = Math.min(width, height)
  const maxRadius = Math.max(2, Math.round(shortSide * 0.022 * strength))
  const midRadius = Math.max(1, Math.round(maxRadius * 0.45))

  // Weight each pixel by optical bokeh energy & foreground priority so background blur
  // does not drag sharp foreground subject edges outward, while point lights bloom into soft discs.
  const wSrc = new Float32Array(count)
  const rWeighted = new Float32Array(count)
  const gWeighted = new Float32Array(count)
  const bWeighted = new Float32Array(count)

  for (let i = 0; i < count; i += 1) {
    const coc = cocMap[i]
    const lum = 0.2126 * linR[i] + 0.7152 * linG[i] + 0.0722 * linB[i]
    const specularBoost = 1 + 2.4 * coc * Math.max(0, lum - 0.55)
    // Suppress contribution of sharp foreground pixels into blurry background averages
    let fgSuppress = 1
    if (depthMap) {
      const isSharpForeground = depthMap[i] >= focalDepth - 0.04 && coc < 0.15
      if (isSharpForeground) {
        fgSuppress = 0.12 + 0.88 * coc
      }
    }
    const w = Math.max(0.05, specularBoost * fgSuppress)
    wSrc[i] = w
    rWeighted[i] = linR[i] * w
    gWeighted[i] = linG[i] * w
    bWeighted[i] = linB[i] * w
  }

  const wMid = gaussianApproxFloat(wSrc, width, height, midRadius)
  const rMid = gaussianApproxFloat(rWeighted, width, height, midRadius)
  const gMid = gaussianApproxFloat(gWeighted, width, height, midRadius)
  const bMid = gaussianApproxFloat(bWeighted, width, height, midRadius)

  const wFar = gaussianApproxFloat(wMid, width, height, Math.max(1, maxRadius - midRadius))
  const rFar = gaussianApproxFloat(rMid, width, height, Math.max(1, maxRadius - midRadius))
  const gFar = gaussianApproxFloat(gMid, width, height, Math.max(1, maxRadius - midRadius))
  const bFar = gaussianApproxFloat(bMid, width, height, Math.max(1, maxRadius - midRadius))

  for (let i = 0; i < count; i += 1) {
    const coc = clampNumber(cocMap[i] * strength, 0, 1)
    if (coc <= 0.002) continue

    const invMid = 1 / Math.max(1e-4, wMid[i])
    const mr = rMid[i] * invMid
    const mg = gMid[i] * invMid
    const mb = bMid[i] * invMid

    const invFar = 1 / Math.max(1e-4, wFar[i])
    const fr = rFar[i] * invFar
    const fg = gFar[i] * invFar
    const fb = bFar[i] * invFar

    if (coc < 0.5) {
      const t = coc * 2
      linR[i] = linR[i] + (mr - linR[i]) * t
      linG[i] = linG[i] + (mg - linG[i]) * t
      linB[i] = linB[i] + (mb - linB[i]) * t
    } else {
      const t = (coc - 0.5) * 2
      linR[i] = mr + (fr - mr) * t
      linG[i] = mg + (fg - mg) * t
      linB[i] = mb + (fb - mb) * t
    }
  }
}

function applyRedLayerHalation(
  linR: Float32Array,
  linG: Float32Array,
  linB: Float32Array,
  width: number,
  height: number,
  halationAmount: number,
  isMonochrome: boolean,
): void {
  const amount = clampNumber(halationAmount, 0, 1)
  if (amount <= 0.005 || width < 4 || height < 4) return

  const count = width * height
  const highlightExcess = new Float32Array(count)
  const threshold = 0.54
  const invSpan = 1 / (1 - threshold)

  for (let i = 0; i < count; i += 1) {
    const peak = Math.max(linR[i], Math.max(linG[i], linB[i]))
    const lum = 0.25 * linR[i] + 0.63 * linG[i] + 0.12 * linB[i]
    const energy = 0.65 * peak + 0.35 * lum
    if (energy > threshold) {
      const norm = Math.min(1.6, (energy - threshold) * invSpan)
      highlightExcess[i] = norm * norm
    }
  }

  const shortSide = Math.min(width, height)
  const tightRad = Math.max(1, Math.round(shortSide * 0.009))
  const wideRad = Math.max(2, Math.round(shortSide * 0.028))

  const glowTight = gaussianApproxFloat(highlightExcess, width, height, tightRad)
  const glowWide = gaussianApproxFloat(glowTight, width, height, wideRad)

  const gainR = isMonochrome ? 0.42 * amount : 0.78 * amount
  const gainG = isMonochrome ? 0.42 * amount : 0.21 * amount
  const gainB = isMonochrome ? 0.40 * amount : 0.035 * amount

  for (let i = 0; i < count; i += 1) {
    const scatter = 0.58 * glowTight[i] + 0.42 * glowWide[i]
    if (scatter <= 1e-5) continue
    linR[i] += scatter * gainR
    linG[i] += scatter * gainG
    linB[i] += scatter * gainB
  }
}

function applyFilmToneCurveChannel(val: number, contrast: number, shoulder: number): number {
  const x = Math.max(0, val)
  // Soft logarithmic/rational film highlight shoulder compression: x / (1 + shoulder * x) * (1 + shoulder)
  const rolled = shoulder > 0 ? (x * (1 + shoulder * 0.62)) / (1 + shoulder * x) : x
  if (Math.abs(contrast - 1) < 1e-4) {
    return clampNumber(rolled, 0, 1)
  }
  // Pivot S-curve around 18% middle gray (0.18 in linear light)
  const pivot = 0.18
  if (rolled <= 0) return 0
  const curved = pivot * Math.pow(rolled / pivot, contrast)
  return clampNumber(curved / (1 + Math.max(0, curved - 1) * 0.85), 0, 1)
}

function hashGridNoise(gx: number, gy: number, seed: number): number {
  let h = (gx * 374761393 + gy * 668265263 + seed * 1442695041) | 0
  h = ((h ^ (h >>> 13)) * 1274126177) | 0
  h = h ^ (h >>> 16)
  // Normalize uint32 to [-1, 1]
  return ((h >>> 0) / 2147483647.5) - 1
}

function sampleCorrelatedGrain(x: number, y: number, grainScale: number, seed: number): number {
  const sx = x / grainScale
  const sy = y / grainScale
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const fx = sx - x0
  const fy = sy - y0

  const n00 = hashGridNoise(x0, y0, seed)
  const n10 = hashGridNoise(x0 + 1, y0, seed)
  const n01 = hashGridNoise(x0, y0 + 1, seed)
  const n11 = hashGridNoise(x0 + 1, y0 + 1, seed)

  const top = n00 + (n10 - n00) * fx
  const bot = n01 + (n11 - n01) * fx
  const coarse = top + (bot - top) * fy
  const fine = hashGridNoise(x, y, seed ^ 0x5bd1e995)
  return 0.62 * coarse + 0.38 * fine
}

/**
 * Full browser-local darkroom pipeline:
 * 1. sRGB -> Scene-Linear light + EV exposure + White-Balance warmth
 * 2. Dual-tier Optical Depth-of-Field Bokeh (`0MB` radial / tilt-shift or opt-in `Depth Anything V2 Small` AI depth)
 * 3. Physical Red-Layer Emulsion Halation
 * 4. Film Stock Spectral Dye Matrix, Shadow/Highlight Split, and Soft Highlight Shoulder Compression
 * 5. Natural $\cos^4(\theta)$ Optical Vignette & Midtone-Weighted Correlated Silver Grain -> sRGB output
 */
export async function renderFilmDarkroomRgba(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  params: FilmDarkroomParams = DEFAULT_FILM_DARKROOM_PARAMS,
  options: FilmDarkroomRenderOptions = {},
): Promise<FilmDarkroomRenderResult> {
  const count = width * height
  if (width <= 0 || height <= 0 || srcRgba.length < count * 4) {
    throw new Error(`Invalid RGBA raster dimensions (${width}x${height}).`)
  }

  const stock = FILM_STOCK_PRESETS[params.filmStock] ?? FILM_STOCK_PRESETS['kodak-gold']
  const filmStrength = clampNumber(params.filmStrength, 0, 1)
  const evGain = Math.pow(2, clampNumber(params.exposureEv, -2.5, 2.5))
  const warmth = clampNumber(params.warmth, -1, 1)
  const warmR = 1 + warmth * 0.14
  const warmG = 1 + warmth * 0.02
  const warmB = 1 - warmth * 0.14

  const linR = new Float32Array(count)
  const linG = new Float32Array(count)
  const linB = new Float32Array(count)

  for (let i = 0; i < count; i += 1) {
    const p = i * 4
    linR[i] = srgbByteToLinear(srcRgba[p]) * evGain * warmR
    linG[i] = srgbByteToLinear(srcRgba[p + 1]) * evGain * warmG
    linB[i] = srgbByteToLinear(srcRgba[p + 2]) * evGain * warmB
  }

  // Step 2: Resolve Depth-of-Field Bokeh (0MB Geometric vs Opt-in AI Monocular Depth)
  let resolvedBokehMode: FilmDarkroomRenderResult['resolvedBokehMode'] = params.bokehMode
  let aiDepthAvailableToUpgrade = false
  let activeDepthMap: Float32Array | null = null

  if (
    options.precomputedDepthMap &&
    options.precomputedDepthWidth &&
    options.precomputedDepthHeight
  ) {
    activeDepthMap =
      options.precomputedDepthWidth === width && options.precomputedDepthHeight === height
        ? options.precomputedDepthMap
        : resampleFloatMapBilinear(
            options.precomputedDepthMap,
            options.precomputedDepthWidth,
            options.precomputedDepthHeight,
            width,
            height,
          )
  }

  const bokehAmount = clampNumber(params.bokehAmount, 0, 1)
  if (params.bokehMode !== 'off' && bokehAmount > 0.005) {
    if (params.bokehMode === 'ai-depth') {
      if (!activeDepthMap) {
        if (!options.userInitiated) {
          const status = await inspectLocalModelStatus(
            BUILTIN_LOCAL_MODELS['depth-anything-v2-small'],
            options.deps,
          )
          if (!status.cached && !status.sessionWarm) {
            // Respect strict consent gate unless explicitly invoked with userInitiated: true
            // Note: calling estimateMonocularDepthMap here throws LocalModelConsentRequiredError!
            const est = await estimateMonocularDepthMap(srcRgba, width, height, options)
            activeDepthMap = est.depthMap
          } else {
            const est = await estimateMonocularDepthMap(srcRgba, width, height, options)
            activeDepthMap = est.depthMap
          }
        } else {
          const est = await estimateMonocularDepthMap(srcRgba, width, height, options)
          activeDepthMap = est.depthMap
        }
      }

      const focalDepth = sampleFocusDepthAtPoint(
        activeDepthMap,
        width,
        height,
        params.focusX,
        params.focusY,
      )
      const clearZone = clampNumber(params.focusRange, 0.04, 0.65)
      const invSpan = 1 / Math.max(0.08, 1 - clearZone)
      const cocMap = new Float32Array(count)
      for (let i = 0; i < count; i += 1) {
        const diff = Math.abs(activeDepthMap[i] - focalDepth)
        const t = clampNumber((diff - clearZone * 0.65) * invSpan, 0, 1)
        cocMap[i] = t * t * (3 - 2 * t)
      }
      applyDepthOfFieldBokeh({
        linR,
        linG,
        linB,
        width,
        height,
        cocMap,
        depthMap: activeDepthMap,
        focalDepth,
        bokehAmount,
      })
    } else {
      const status = await inspectLocalModelStatus(
        BUILTIN_LOCAL_MODELS['depth-anything-v2-small'],
        options.deps,
      )
      aiDepthAvailableToUpgrade = !status.cached && !status.sessionWarm
      const cocMap = buildGeometricDefocusMap(width, height, params)
      applyDepthOfFieldBokeh({
        linR,
        linG,
        linB,
        width,
        height,
        cocMap,
        depthMap: null,
        focalDepth: 0.5,
        bokehAmount,
      })
    }
  } else {
    resolvedBokehMode = 'off'
  }

  // Step 3: Physical Red-Layer Halation before highlight shoulder roll-off
  applyRedLayerHalation(
    linR,
    linG,
    linB,
    width,
    height,
    params.halationAmount,
    stock.isMonochrome,
  )

  // Step 4 & 5: Film Stock Emulsion Matrix, Soft Shoulder Roll-off, Vignette & Organic Silver Grain
  const outRgba = new Uint8ClampedArray(count * 4)
  const m = stock.matrix
  const [stR, stG, stB] = stock.shadowTint
  const [htR, htG, htB] = stock.highlightTint
  const vigStrength = clampNumber(params.vignetteAmount, 0, 1)
  const grainStrength = clampNumber(params.grainAmount, 0, 1)
  const grainSeed = (params.grainSeed ?? 20261231) | 0
  const grainScale = Math.max(1.25, Math.min(2.6, Math.min(width, height) / 540))

  for (let y = 0; y < height; y += 1) {
    const ny = ((y + 0.5) / height - 0.5) * 2
    for (let x = 0; x < width; x += 1) {
      const nx = ((x + 0.5) / width - 0.5) * 2
      const idx = y * width + x
      const p = idx * 4

      let r0 = linR[idx]
      let g0 = linG[idx]
      let b0 = linB[idx]

      if ( vigStrength > 0.002) {
        const r2 = (nx * nx + ny * ny) * 0.5
        const cos2 = Math.max(0.25, 1 - vigStrength * 0.44 * r2)
        const falloff = cos2 * cos2
        r0 *= falloff
        g0 *= falloff
        b0 *= falloff
      }

      let rf: number
      let gf: number
      let bf: number

      if (stock.id !== 'none' && filmStrength > 0.001) {
        // Spectral dye crosstalk
        let mr = m[0] * r0 + m[1] * g0 + m[2] * b0
        let mg = m[3] * r0 + m[4] * g0 + m[5] * b0
        let mb = m[6] * r0 + m[7] * g0 + m[8] * b0

        // Luminance-anchored saturation & toe/shoulder tint
        const lum = 0.2126 * mr + 0.7152 * mg + 0.0722 * mb
        mr = lum + (mr - lum) * stock.saturation
        mg = lum + (mg - lum) * stock.saturation
        mb = lum + (mb - lum) * stock.saturation

        const shadowWeight = Math.max(0, 1 - Math.min(1, lum * 2.5))
        mr = (mr + stR * shadowWeight) * htR
        mg = (mg + stG * shadowWeight) * htG
        mb = (mb + stB * shadowWeight) * htB

        mr = applyFilmToneCurveChannel(mr, stock.contrast, stock.shoulder)
        mg = applyFilmToneCurveChannel(mg, stock.contrast, stock.shoulder)
        mb = applyFilmToneCurveChannel(mb, stock.contrast, stock.shoulder)

        rf = clampNumber(r0, 0, 1) * (1 - filmStrength) + mr * filmStrength
        gf = clampNumber(g0, 0, 1) * (1 - filmStrength) + mg * filmStrength
        bf = clampNumber(b0, 0, 1) * (1 - filmStrength) + mb * filmStrength
      } else {
        rf = clampNumber(r0, 0, 1)
        gf = clampNumber(g0, 0, 1)
        bf = clampNumber(b0, 0, 1)
      }

      // Organic midtone-peaked silver grain (operated in perceptual sqrt domain for uniform grain feel)
      if (grainStrength > 0.003) {
        const lumPercept = Math.sqrt(
          clampNumber(0.2126 * rf + 0.7152 * gf + 0.0722 * bf, 0, 1),
        )
        const midtoneEnvelope = 4 * lumPercept * (1 - lumPercept) * 0.85 + 0.12
        const n = sampleCorrelatedGrain(x, y, grainScale, grainSeed)
        const delta = n * grainStrength * 0.115 * midtoneEnvelope

        const sr = clampNumber(Math.sqrt(Math.max(0, rf)) + delta, 0, 1)
        const sg = clampNumber(Math.sqrt(Math.max(0, gf)) + delta * 0.96, 0, 1)
        const sb = clampNumber(
          Math.sqrt(Math.max(0, bf)) +
            (stock.isMonochrome ? delta : delta * 1.05),
          0,
          1,
        )
        rf = sr * sr
        gf = sg * sg
        bf = sb * sb
      }

      outRgba[p] = linearToSrgbByte(rf)
      outRgba[p + 1] = linearToSrgbByte(gf)
      outRgba[p + 2] = linearToSrgbByte(bf)
      outRgba[p + 3] = srcRgba[p + 3]
    }
  }

  return {
    width,
    height,
    rgba: outRgba,
    resolvedBokehMode,
    aiDepthAvailableToUpgrade,
    depthMap: activeDepthMap,
  }
}

/**
 * Render a normalized `[0..1]` depth map into a Turbo/Inferno-inspired RGBA heatmap for focus inspection.
 */
export function renderDepthColormapRgba(
  depthMap: Float32Array,
  width: number,
  height: number,
): Uint8ClampedArray {
  const count = width * height
  const out = new Uint8ClampedArray(count * 4)
  for (let i = 0; i < count; i += 1) {
    const d = clampNumber(depthMap[i] ?? 0, 0, 1)
    // Deep indigo (far 0) -> magenta/violet (mid) -> warm amber/gold -> bright cream (near 1)
    const r = Math.round(clampNumber(28 + 245 * Math.pow(d, 0.85), 0, 255))
    const g = Math.round(clampNumber(16 + 220 * Math.pow(d, 1.65), 0, 255))
    const b = Math.round(
      clampNumber(82 + 170 * Math.sin(Math.PI * Math.pow(d, 0.8)) - 45 * d, 0, 255),
    )
    const p = i * 4
    out[p] = r
    out[p + 1] = g
    out[p + 2] = b
    out[p + 3] = 255
  }
  return out
}

// ============================================================================
// EXIF Camera Metadata Formatter & Gallery Frame Layout Geometry
// ============================================================================

function normalizeExifDateString(raw?: string): string {
  if (!raw) return ''
  // Standard EXIF DateTimeOriginal is "YYYY:MM:DD HH:MM:SS"
  const m = raw.trim().match(/^(\d{4})[:/-](\d{2})[:/-](\d{2})/)
  if (m) {
    return `${m[1]}.${m[2]}.${m[3]}`
  }
  return raw.trim().slice(0, 16)
}

/**
 * Build clean, editorial camera + exposure metadata strings from a binary `ExifSummary`
 * (never exposing GPS coordinates). Falls back gracefully when an image has no EXIF tags.
 */
export function formatExifCameraCaption(
  exif: ExifSummary | null | undefined,
  fallback: {
    readonly cameraTitle?: string
    readonly specsLine?: string
    readonly dateStamp?: string
  } = {},
): FormattedCameraCaption {
  const rawMake = exif?.make?.trim() ?? ''
  const rawModel = exif?.model?.trim() ?? ''

  const cameraTitle =
    rawMake && rawModel
      ? rawModel.toLowerCase().startsWith(rawMake.toLowerCase())
        ? rawModel
        : `${rawMake} ${rawModel}`
      : rawModel || rawMake

  const specTokens: string[] = []
  if (exif?.fNumber) specTokens.push(exif.fNumber)
  if (exif?.exposureTime) specTokens.push(exif.exposureTime)
  if (exif?.iso && exif.iso > 0) specTokens.push(`ISO ${exif.iso}`)

  const dateStamp = normalizeExifDateString(exif?.dateTimeOriginal)
  const fromExif = Boolean(cameraTitle || specTokens.length > 0 || dateStamp)

  return {
    cameraTitle: cameraTitle || fallback.cameraTitle || '35mm Film Camera',
    specsLine: specTokens.length > 0 ? specTokens.join(' · ') : (fallback.specsLine || 'f/2.0 · 1/250s · ISO 200'),
    dateStamp: dateStamp || fallback.dateStamp || '',
    fromExif,
  }
}

const PAPER_PALETTES: Readonly<
  Record<
    FilmFramePaper,
    {
      readonly backgroundHex: string
      readonly primaryTextHex: string
      readonly secondaryTextHex: string
      readonly accentRuleHex: string
    }
  >
> = {
  'paper-cream': {
    backgroundHex: '#FAF8F4',
    primaryTextHex: '#18181B',
    secondaryTextHex: '#71717A',
    accentRuleHex: '#D4D0C8',
  },
  'pure-white': {
    backgroundHex: '#FFFFFF',
    primaryTextHex: '#09090B',
    secondaryTextHex: '#71717A',
    accentRuleHex: '#E4E4E7',
  },
  'obsidian-dark': {
    backgroundHex: '#111113',
    primaryTextHex: '#F4F4F5',
    secondaryTextHex: '#A1A1AA',
    accentRuleHex: '#27272A',
  },
}

/**
 * Compute deterministic pixel layout geometry for exhibition & social EXIF gallery frames.
 */
export function computeGalleryFrameLayout(
  photoWidth: number,
  photoHeight: number,
  frameStyle: FilmFrameStyle,
  paper: FilmFramePaper = 'paper-cream',
): GalleryFrameLayout {
  const w = Math.max(1, Math.round(photoWidth))
  const h = Math.max(1, Math.round(photoHeight))
  const palette = PAPER_PALETTES[paper] ?? PAPER_PALETTES['paper-cream']
  const shortSide = Math.min(w, h)

  if (frameStyle === 'none') {
    return {
      frameStyle,
      canvasWidth: w,
      canvasHeight: h,
      photoX: 0,
      photoY: 0,
      photoWidth: w,
      photoHeight: h,
      captionBarTop: h,
      captionBarHeight: 0,
      ...palette,
    }
  }

  if (frameStyle === 'gallery-bottom') {
    const barH = Math.max(56, Math.round(shortSide * 0.135))
    return {
      frameStyle,
      canvasWidth: w,
      canvasHeight: h + barH,
      photoX: 0,
      photoY: 0,
      photoWidth: w,
      photoHeight: h,
      captionBarTop: h,
      captionBarHeight: barH,
      ...palette,
    }
  }

  if (frameStyle === 'polaroid') {
    const sidePad = Math.max(24, Math.round(shortSide * 0.062))
    const bottomChin = Math.max(76, Math.round(shortSide * 0.215))
    return {
      frameStyle,
      canvasWidth: w + sidePad * 2,
      canvasHeight: h + sidePad + bottomChin,
      photoX: sidePad,
      photoY: sidePad,
      photoWidth: w,
      photoHeight: h,
      captionBarTop: sidePad + h,
      captionBarHeight: bottomChin,
      ...palette,
    }
  }

  // 'cinema-matte': balanced 4-side exhibition mat with refined bottom signature band
  const padX = Math.max(28, Math.round(shortSide * 0.075))
  const padTop = Math.max(28, Math.round(shortSide * 0.075))
  const padBottom = Math.max(68, Math.round(shortSide * 0.155))
  return {
    frameStyle: 'cinema-matte',
    canvasWidth: w + padX * 2,
    canvasHeight: h + padTop + padBottom,
    photoX: padX,
    photoY: padTop,
    photoWidth: w,
    photoHeight: h,
    captionBarTop: padTop + h,
    captionBarHeight: padBottom,
    ...palette,
  }
}
