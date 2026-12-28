/**
 * [INPUT]: depends on ./beadPalettes (BeadBrandId, BeadColorSpec, getBeadPalette, parseHexRgb), ./canvasHelpers (clampNumber, createCanvas, get2dContext), and ./types (CanvasFactory, CanvasLike, ImageDataLike, ImageDrawable)
 * [OUTPUT]: exports BeadSamplingStyle, BeadBgRemovalMode, BeadGrid, BeadPatternOptions, BeadBomEntry, BeadBoardSlice, BeadPatternResult, BeadGridGeometry, OklabColor, clamping constants, DEFAULT_BEAD_PATTERN_OPTIONS, rgbToOklab, oklabBeadDistanceSq, findNearestBeadColor, removeSolidBackgroundBorderFloodFill, computeBeadGridDimensions, generateBeadPattern, boardIndexToLabel, sliceBeadBoard, recomputeBeadPatternStats, setBeadGridCell, replaceBeadGridColor, mergeRareBeadColors, and createOriginalDemoMascotCanvas
 * [POS]: clean-room fuse-bead pattern quantization, sampling, border flood-fill, board slicing, and grid-editing core engine inside src/tools; zero external npm dependencies and SSR-safe
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  type BeadBrandId,
  type BeadColorSpec,
  getBeadPalette,
  parseHexRgb,
} from './beadPalettes'
import { clampNumber, createCanvas, get2dContext } from './canvasHelpers'
import type { CanvasFactory, CanvasLike, ImageDataLike, ImageDrawable } from './types'

export type BeadSamplingStyle = 'illustration' | 'photo' | 'pixel'
export type BeadBgRemovalMode = 'none' | 'flood-fill' | 'ai-portrait'
export type BeadGrid = string[][]

export interface BeadPatternOptions {
  brand: BeadBrandId
  longEdge: number
  boardSize: number
  style: BeadSamplingStyle
  maxColors: number
  keepAlpha: boolean
  rotation: 0 | 1 | 2 | 3
  aspect: 'original' | 'square'
  cropOffset: number
  excludedCodes: readonly string[]
  removeBgMode: BeadBgRemovalMode
  floodFillTolerance: number
}

export interface BeadBomEntry {
  code: string
  hex: string
  name: string
  nameZh?: string
  dark: boolean
  count: number
}

export interface BeadBoardSlice {
  index: number
  label: string
  dx: number
  dy: number
  cols: number
  rows: number
  grid: BeadGrid
  bom: BeadBomEntry[]
  totalBeads: number
  emptyPegs: number
}

export interface BeadPatternResult {
  grid: BeadGrid
  cols: number
  rows: number
  boardSize: number
  boardsX: number
  boardsY: number
  boardCount: number
  bom: BeadBomEntry[]
  totalBeads: number
  emptyPegs: number
  brand: BeadBrandId
}

export interface OklabColor {
  readonly L: number
  readonly a: number
  readonly b: number
}

export const BEAD_MIN_LONG_EDGE = 16
export const BEAD_MAX_LONG_EDGE = 208
export const BEAD_MIN_BOARD_SIZE = 10
export const BEAD_MAX_BOARD_SIZE = 64
export const BEAD_MIN_COLORS = 2
export const BEAD_MAX_COLORS = 64

export const DEFAULT_BEAD_PATTERN_OPTIONS: BeadPatternOptions = {
  brand: 'perler',
  longEdge: 29,
  boardSize: 29,
  style: 'illustration',
  maxColors: 18,
  keepAlpha: true,
  rotation: 0,
  aspect: 'original',
  cropOffset: 50,
  excludedCodes: [],
  removeBgMode: 'none',
  floodFillTolerance: 28,
}

// ============================================================================
// Linear sRGB <-> OKLab Perceptual Color Math
// ============================================================================

const SRGB_TO_LINEAR_LUT = new Float64Array(256)
for (let i = 0; i < 256; i += 1) {
  const u = i / 255
  SRGB_TO_LINEAR_LUT[i] = u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4)
}

function linearChannelToSrgb255(linear: number): number {
  const clamped = linear <= 0 ? 0 : linear >= 1 ? 1 : linear
  const srgb =
    clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  return Math.round(clampNumber(srgb * 255, 0, 255))
}

/**
 * Convert 8-bit sRGB channels [0..255] to Björn Ottosson's OKLab perceptual color space.
 */
export function rgbToOklab(r: number, g: number, b: number): OklabColor {
  const rl = SRGB_TO_LINEAR_LUT[Math.round(clampNumber(r, 0, 255))]
  const gl = SRGB_TO_LINEAR_LUT[Math.round(clampNumber(g, 0, 255))]
  const bl = SRGB_TO_LINEAR_LUT[Math.round(clampNumber(b, 0, 255))]

  const l = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl
  const m = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl
  const s = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl

  const lRoot = Math.cbrt(l)
  const mRoot = Math.cbrt(m)
  const sRoot = Math.cbrt(s)

  return {
    L: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
    b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot,
  }
}

/**
 * Perceptual OKLab squared distance tuned with subtle chroma weighting so vivid plastic beads
 * resist collapsing into desaturated grays while keeping lightness balance natural.
 */
export function oklabBeadDistanceSq(c1: OklabColor, c2: OklabColor): number {
  const dL = c1.L - c2.L
  const da = c1.a - c2.a
  const db = c1.b - c2.b
  const chroma1 = Math.hypot(c1.a, c1.b)
  const chroma2 = Math.hypot(c2.a, c2.b)
  const dC = chroma1 - chroma2
  return dL * dL + 1.18 * (da * da + db * db) + 0.14 * dC * dC
}

interface IndexedPaletteEntry {
  readonly spec: BeadColorSpec
  readonly lab: OklabColor
  readonly chroma: number
}

const paletteOklabCache = new Map<BeadBrandId, readonly IndexedPaletteEntry[]>()

function getIndexedPalette(brand: BeadBrandId): readonly IndexedPaletteEntry[] {
  const cached = paletteOklabCache.get(brand)
  if (cached) return cached
  const palette = getBeadPalette(brand)
  const indexed: IndexedPaletteEntry[] = palette.colors.map((spec) => {
    const [r, g, b] = parseHexRgb(spec.hex)
    const lab = rgbToOklab(r, g, b)
    return {
      spec,
      lab,
      chroma: Math.hypot(lab.a, lab.b),
    }
  })
  paletteOklabCache.set(brand, indexed)
  return indexed
}

/**
 * Find the perceptually closest bead color in `brand` for an 8-bit sRGB color,
 * honoring optional `excludedCodes` (falls back to full palette if every color is excluded).
 */
export function findNearestBeadColor(
  r: number,
  g: number,
  b: number,
  brand: BeadBrandId,
  excludedCodes?: readonly string[],
): BeadColorSpec {
  const indexed = getIndexedPalette(brand)
  const excludedSet = excludedCodes && excludedCodes.length > 0 ? new Set(excludedCodes) : null
  const active = excludedSet
    ? indexed.filter((entry) => !excludedSet.has(entry.spec.code))
    : indexed
  const pool = active.length > 0 ? active : indexed

  const target = rgbToOklab(r, g, b)
  let best = pool[0]
  let bestDist = Infinity
  for (let i = 0; i < pool.length; i += 1) {
    const dist = oklabBeadDistanceSq(target, pool[i].lab)
    if (dist < bestDist) {
      bestDist = dist
      best = pool[i]
    }
  }
  return best.spec
}

// ============================================================================
// Zero-Dependency Border BFS Solid Background Removal
// ============================================================================

function createImageDataCompatible(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): ImageData {
  const copy = new Uint8ClampedArray(data)
  if (typeof ImageData === 'function') {
    return new ImageData(copy, width, height)
  }
  return {
    width,
    height,
    data: copy,
    colorSpace: 'srgb',
  } as ImageData
}

function redmeanDistanceNormalized(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  const rMean = (r1 + r2) * 0.5
  const distSq =
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  // Max redmean distance (black to white) is sqrt(9 * 255^2) = 765; scale to 0..100
  return Math.sqrt(distSq) / 7.65
}

function medianOf(values: number[]): number {
  if (values.length === 0) return 255
  values.sort((a, b) => a - b)
  const mid = values.length >> 1
  return values.length % 2 === 1 ? values[mid] : Math.round((values[mid - 1] + values[mid]) * 0.5)
}

/**
 * Remove a uniform or near-uniform outer background using a 4-connected BFS flood-fill
 * seeded from perimeter pixels matching the border median/corner color within `tolerance` (0..100).
 * 4-connectivity prevents diagonal bleed across 1px pixel-art or anime outlines.
 */
export function removeSolidBackgroundBorderFloodFill(
  imageData: ImageData,
  tolerance: number,
): ImageData {
  const { width, height, data } = imageData
  const out = new Uint8ClampedArray(data)
  if (width <= 0 || height <= 0) {
    return createImageDataCompatible(out, Math.max(0, width), Math.max(0, height))
  }

  const clampedTol = clampNumber(tolerance, 0, 100)
  const maxDist = clampedTol <= 0 ? 0.5 : clampedTol * 0.95
  const seedTol = Math.max(6, maxDist)

  const borderR: number[] = []
  const borderG: number[] = []
  const borderB: number[] = []

  const sampleBorderPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4
    if (out[idx + 3] >= 32) {
      borderR.push(out[idx])
      borderG.push(out[idx + 1])
      borderB.push(out[idx + 2])
    }
  }

  for (let x = 0; x < width; x += 1) {
    sampleBorderPixel(x, 0)
    if (height > 1) sampleBorderPixel(x, height - 1)
  }
  for (let y = 1; y < height - 1; y += 1) {
    sampleBorderPixel(0, y)
    if (width > 1) sampleBorderPixel(width - 1, y)
  }

  // Entire border is already transparent — nothing to strip.
  if (borderR.length === 0) {
    return createImageDataCompatible(out, width, height)
  }

  const refR = medianOf(borderR)
  const refG = medianOf(borderG)
  const refB = medianOf(borderB)

  const totalPixels = width * height
  const visited = new Uint8Array(totalPixels)
  const queue = new Int32Array(totalPixels)
  let head = 0
  let tail = 0

  const trySeed = (x: number, y: number) => {
    const pos = y * width + x
    if (visited[pos]) return
    const idx = pos * 4
    const alpha = out[idx + 3]
    if (alpha < 32) {
      visited[pos] = 1
      queue[tail] = pos
      tail += 1
      return
    }
    const dist = redmeanDistanceNormalized(out[idx], out[idx + 1], out[idx + 2], refR, refG, refB)
    if (dist <= seedTol) {
      visited[pos] = 1
      queue[tail] = pos
      tail += 1
    }
  }

  for (let x = 0; x < width; x += 1) {
    trySeed(x, 0)
    if (height > 1) trySeed(x, height - 1)
  }
  for (let y = 1; y < height - 1; y += 1) {
    trySeed(0, y)
    if (width > 1) trySeed(width - 1, y)
  }

  const tryNeighbor = (nx: number, ny: number) => {
    const pos = ny * width + nx
    if (visited[pos]) return
    const idx = pos * 4
    const alpha = out[idx + 3]
    if (alpha < 32) {
      visited[pos] = 1
      queue[tail] = pos
      tail += 1
      return
    }
    const dist = redmeanDistanceNormalized(out[idx], out[idx + 1], out[idx + 2], refR, refG, refB)
    if (dist <= maxDist) {
      visited[pos] = 1
      queue[tail] = pos
      tail += 1
    }
  }

  while (head < tail) {
    const pos = queue[head]
    head += 1
    const idx = pos * 4
    out[idx] = 0
    out[idx + 1] = 0
    out[idx + 2] = 0
    out[idx + 3] = 0

    const x = pos % width
    const y = (pos - x) / width
    if (x > 0) tryNeighbor(x - 1, y)
    if (x + 1 < width) tryNeighbor(x + 1, y)
    if (y > 0) tryNeighbor(x, y - 1)
    if (y + 1 < height) tryNeighbor(x, y + 1)
  }

  return createImageDataCompatible(out, width, height)
}

// ============================================================================
// Source Extraction, Rotation, Crop & Grid Sizing
// ============================================================================

export interface BeadGridGeometry {
  cols: number
  rows: number
  boardSize: number
  boardsX: number
  boardsY: number
  boardCount: number
  cropX: number
  cropY: number
  cropWidth: number
  cropHeight: number
  rotatedWidth: number
  rotatedHeight: number
}

export function computeBeadGridDimensions(
  sourceWidth: number,
  sourceHeight: number,
  options: Pick<BeadPatternOptions, 'longEdge' | 'boardSize' | 'rotation' | 'aspect' | 'cropOffset'>,
): BeadGridGeometry {
  const safeW = Math.max(1, Math.round(sourceWidth))
  const safeH = Math.max(1, Math.round(sourceHeight))
  const rot = ((Math.round(options.rotation) % 4) + 4) % 4
  const rotatedWidth = rot % 2 === 1 ? safeH : safeW
  const rotatedHeight = rot % 2 === 1 ? safeW : safeH

  let cropX = 0
  let cropY = 0
  let cropWidth = rotatedWidth
  let cropHeight = rotatedHeight

  if (options.aspect === 'square') {
    const side = Math.min(rotatedWidth, rotatedHeight)
    const offsetFrac = clampNumber(options.cropOffset, 0, 100) / 100
    cropWidth = side
    cropHeight = side
    if (rotatedWidth > rotatedHeight) {
      cropX = Math.round((rotatedWidth - side) * offsetFrac)
    } else if (rotatedHeight > rotatedWidth) {
      cropY = Math.round((rotatedHeight - side) * offsetFrac)
    }
  }

  const longEdge = Math.round(clampNumber(options.longEdge, BEAD_MIN_LONG_EDGE, BEAD_MAX_LONG_EDGE))
  let cols: number
  let rows: number
  if (cropWidth >= cropHeight) {
    cols = longEdge
    rows = Math.max(1, Math.round((cropHeight / cropWidth) * longEdge))
  } else {
    rows = longEdge
    cols = Math.max(1, Math.round((cropWidth / cropHeight) * longEdge))
  }

  const boardSize = Math.round(clampNumber(options.boardSize, BEAD_MIN_BOARD_SIZE, BEAD_MAX_BOARD_SIZE))
  const boardsX = Math.max(1, Math.ceil(cols / boardSize))
  const boardsY = Math.max(1, Math.ceil(rows / boardSize))
  const boardCount = boardsX * boardsY

  return {
    cols,
    rows,
    boardSize,
    boardsX,
    boardsY,
    boardCount,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    rotatedWidth,
    rotatedHeight,
  }
}

function isImageDataLike(source: ImageDataLike | ImageDrawable): source is ImageDataLike {
  return (
    typeof source === 'object' &&
    source !== null &&
    'data' in source &&
    source.data instanceof Uint8ClampedArray &&
    typeof source.width === 'number' &&
    typeof source.height === 'number'
  )
}

function isCanvasLike(source: ImageDataLike | ImageDrawable): source is CanvasLike {
  return (
    typeof source === 'object' &&
    source !== null &&
    'getContext' in source &&
    typeof (source as CanvasLike).getContext === 'function'
  )
}

function readDrawableDimensions(drawable: ImageDrawable): { width: number; height: number } {
  const candidate = drawable as {
    naturalWidth?: number
    naturalHeight?: number
    videoWidth?: number
    videoHeight?: number
    width?: number
    height?: number
  }
  const width = candidate.naturalWidth || candidate.videoWidth || candidate.width || 1
  const height = candidate.naturalHeight || candidate.videoHeight || candidate.height || 1
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
}

function extractSourceImageData(
  source: ImageDataLike | ImageDrawable,
  targetLongEdge: number,
  customFactory?: CanvasFactory,
): ImageDataLike {
  if (isImageDataLike(source)) {
    return source
  }

  const maxWorkingEdge = Math.max(1024, targetLongEdge * 8)

  if (isCanvasLike(source)) {
    const w = Math.max(1, Math.round(source.width))
    const h = Math.max(1, Math.round(source.height))
    if (Math.max(w, h) <= maxWorkingEdge) {
      const ctx = source.getContext('2d')
      if (ctx && typeof ctx.getImageData === 'function') {
        return ctx.getImageData(0, 0, w, h)
      }
    }
  }

  const { width, height } = readDrawableDimensions(source)
  const scale = Math.max(width, height) > maxWorkingEdge ? maxWorkingEdge / Math.max(width, height) : 1
  const workW = Math.max(1, Math.round(width * scale))
  const workH = Math.max(1, Math.round(height * scale))
  const canvas = createCanvas(workW, workH, customFactory)
  const ctx = get2dContext(canvas)
  ctx.clearRect(0, 0, workW, workH)
  ctx.drawImage(source, 0, 0, width, height, 0, 0, workW, workH)
  if (typeof ctx.getImageData !== 'function') {
    throw new Error('Canvas 2D context does not expose getImageData().')
  }
  return ctx.getImageData(0, 0, workW, workH)
}

function rotateAndCropImageData(
  src: ImageDataLike,
  rotation: 0 | 1 | 2 | 3,
  cropX: number,
  cropY: number,
  cropWidth: number,
  cropHeight: number,
): ImageDataLike {
  const rot = ((Math.round(rotation) % 4) + 4) % 4
  if (rot === 0 && cropX === 0 && cropY === 0 && cropWidth === src.width && cropHeight === src.height) {
    return src
  }

  const out = new Uint8ClampedArray(cropWidth * cropHeight * 4)
  const srcW = src.width
  const srcH = src.height
  const srcData = src.data

  for (let dy = 0; dy < cropHeight; dy += 1) {
    const ry = cropY + dy
    for (let dx = 0; dx < cropWidth; dx += 1) {
      const rx = cropX + dx
      let sx: number
      let sy: number
      if (rot === 0) {
        sx = rx
        sy = ry
      } else if (rot === 1) {
        sx = ry
        sy = srcH - 1 - rx
      } else if (rot === 2) {
        sx = srcW - 1 - rx
        sy = srcH - 1 - ry
      } else {
        sx = srcW - 1 - ry
        sy = rx
      }
      if (sx < 0 || sx >= srcW || sy < 0 || sy >= srcH) continue
      const sIdx = (sy * srcW + sx) * 4
      const dIdx = (dy * cropWidth + dx) * 4
      out[dIdx] = srcData[sIdx]
      out[dIdx + 1] = srcData[sIdx + 1]
      out[dIdx + 2] = srcData[sIdx + 2]
      out[dIdx + 3] = srcData[sIdx + 3]
    }
  }

  return { width: cropWidth, height: cropHeight, data: out }
}

// ============================================================================
// Cell Sampling: Illustration (Edge-Preserving Two-Side Split) / Photo / Pixel
// ============================================================================

interface SampledCell {
  readonly empty: boolean
  readonly lab: OklabColor
}

const EMPTY_CELL: SampledCell = { empty: true, lab: { L: 0, a: 0, b: 0 } }

function readCompositedRgb(
  data: Uint8ClampedArray,
  idx: number,
  treatAlphaAsEmpty: boolean,
): { r: number; g: number; b: number; alphaWeight: number } {
  const a = data[idx + 3]
  if (treatAlphaAsEmpty) {
    return {
      r: data[idx],
      g: data[idx + 1],
      b: data[idx + 2],
      alphaWeight: a / 255,
    }
  }
  const alpha = a / 255
  const inv = 1 - alpha
  return {
    r: data[idx] * alpha + 255 * inv,
    g: data[idx + 1] * alpha + 255 * inv,
    b: data[idx + 2] * alpha + 255 * inv,
    alphaWeight: 1,
  }
}

function sampleCellPixelMode(
  img: ImageDataLike,
  gx: number,
  gy: number,
  cols: number,
  rows: number,
  treatAlphaAsEmpty: boolean,
): SampledCell {
  const sx = Math.min(img.width - 1, Math.max(0, Math.floor(((gx + 0.5) * img.width) / cols)))
  const sy = Math.min(img.height - 1, Math.max(0, Math.floor(((gy + 0.5) * img.height) / rows)))
  const idx = (sy * img.width + sx) * 4
  if (treatAlphaAsEmpty && img.data[idx + 3] < 128) {
    return EMPTY_CELL
  }
  const { r, g, b } = readCompositedRgb(img.data, idx, treatAlphaAsEmpty)
  return { empty: false, lab: rgbToOklab(r, g, b) }
}

function sampleCellPhotoMode(
  img: ImageDataLike,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  treatAlphaAsEmpty: boolean,
): SampledCell {
  const px0 = Math.max(0, Math.floor(x0))
  const py0 = Math.max(0, Math.floor(y0))
  const px1 = Math.min(img.width, Math.max(px0 + 1, Math.ceil(x1)))
  const py1 = Math.min(img.height, Math.max(py0 + 1, Math.ceil(y1)))

  const spanX = px1 - px0
  const spanY = py1 - py0
  const stepX = Math.max(1, Math.floor(spanX / 10))
  const stepY = Math.max(1, Math.floor(spanY / 10))
  const cx = (x0 + x1) * 0.5
  const cy = (y0 + y1) * 0.5
  const halfW = Math.max(0.5, (x1 - x0) * 0.5)
  const halfH = Math.max(0.5, (y1 - y0) * 0.5)

  let sumR = 0
  let sumG = 0
  let sumB = 0
  let sumOpaqueW = 0
  let sumTotalW = 0

  for (let py = py0; py < py1; py += stepY) {
    const dy = (py + 0.5 - cy) / halfH
    const wy = Math.max(0.25, 1 - 0.55 * dy * dy)
    for (let px = px0; px < px1; px += stepX) {
      const dx = (px + 0.5 - cx) / halfW
      const w = wy * Math.max(0.25, 1 - 0.55 * dx * dx)
      const idx = (py * img.width + px) * 4
      sumTotalW += w
      const sample = readCompositedRgb(img.data, idx, treatAlphaAsEmpty)
      const effW = w * sample.alphaWeight
      if (effW > 0) {
        sumR += SRGB_TO_LINEAR_LUT[Math.round(sample.r)] * effW
        sumG += SRGB_TO_LINEAR_LUT[Math.round(sample.g)] * effW
        sumB += SRGB_TO_LINEAR_LUT[Math.round(sample.b)] * effW
        sumOpaqueW += effW
      }
    }
  }

  if (treatAlphaAsEmpty && (sumTotalW === 0 || sumOpaqueW / sumTotalW < 0.5)) {
    return EMPTY_CELL
  }
  if (sumOpaqueW <= 0) {
    return { empty: false, lab: rgbToOklab(255, 255, 255) }
  }

  const r = linearChannelToSrgb255(sumR / sumOpaqueW)
  const g = linearChannelToSrgb255(sumG / sumOpaqueW)
  const b = linearChannelToSrgb255(sumB / sumOpaqueW)
  return { empty: false, lab: rgbToOklab(r, g, b) }
}

interface SubpixelSample {
  lab: OklabColor
  weight: number
}

function sampleCellIllustrationMode(
  img: ImageDataLike,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  treatAlphaAsEmpty: boolean,
): SampledCell {
  const px0 = Math.max(0, Math.floor(x0))
  const py0 = Math.max(0, Math.floor(y0))
  const px1 = Math.min(img.width, Math.max(px0 + 1, Math.ceil(x1)))
  const py1 = Math.min(img.height, Math.max(py0 + 1, Math.ceil(y1)))

  const spanX = px1 - px0
  const spanY = py1 - py0
  const stepX = Math.max(1, Math.floor(spanX / 8))
  const stepY = Math.max(1, Math.floor(spanY / 8))
  const cx = (x0 + x1) * 0.5
  const cy = (y0 + y1) * 0.5
  const halfW = Math.max(0.5, (x1 - x0) * 0.5)
  const halfH = Math.max(0.5, (y1 - y0) * 0.5)

  const samples: SubpixelSample[] = []
  let sumOpaqueW = 0
  let sumTotalW = 0

  for (let py = py0; py < py1; py += stepY) {
    const dy = (py + 0.5 - cy) / halfH
    const inInnerY = Math.abs(dy) <= 0.6
    for (let px = px0; px < px1; px += stepX) {
      const dx = (px + 0.5 - cx) / halfW
      const w = inInnerY && Math.abs(dx) <= 0.6 ? 1.35 : 1.0
      sumTotalW += w
      const idx = (py * img.width + px) * 4
      const comp = readCompositedRgb(img.data, idx, treatAlphaAsEmpty)
      const effW = w * comp.alphaWeight
      if (treatAlphaAsEmpty && comp.alphaWeight < 0.5) continue
      if (effW > 0) {
        sumOpaqueW += effW
        samples.push({
          lab: rgbToOklab(comp.r, comp.g, comp.b),
          weight: effW,
        })
      }
    }
  }

  if (treatAlphaAsEmpty && (sumTotalW === 0 || sumOpaqueW / sumTotalW < 0.5)) {
    return EMPTY_CELL
  }
  if (samples.length === 0) {
    return { empty: false, lab: rgbToOklab(255, 255, 255) }
  }
  if (samples.length <= 2) {
    return { empty: false, lab: samples[0].lab }
  }

  // Find the two most perceptually distant endpoints (edge extremes) in OKLab
  let minIdx = 0
  let maxIdx = 0
  let minL = samples[0].lab.L
  let maxL = samples[0].lab.L
  for (let i = 1; i < samples.length; i += 1) {
    const L = samples[i].lab.L
    if (L < minL) {
      minL = L
      minIdx = i
    }
    if (L > maxL) {
      maxL = L
      maxIdx = i
    }
  }

  let seedA = samples[minIdx].lab
  let seedB = samples[maxIdx].lab
  // If lightness is flat (e.g., isoluminant red vs cyan edge), find max OKLab pair from sample 0
  if (oklabBeadDistanceSq(seedA, seedB) < 0.008) {
    let farA = 0
    let farDist = -1
    for (let i = 1; i < samples.length; i += 1) {
      const d = oklabBeadDistanceSq(samples[0].lab, samples[i].lab)
      if (d > farDist) {
        farDist = d
        farA = i
      }
    }
    let farB = 0
    farDist = -1
    for (let i = 0; i < samples.length; i += 1) {
      const d = oklabBeadDistanceSq(samples[farA].lab, samples[i].lab)
      if (d > farDist) {
        farDist = d
        farB = i
      }
    }
    seedA = samples[farA].lab
    seedB = samples[farB].lab
  }

  // Homogeneous cell: return weighted average directly
  if (oklabBeadDistanceSq(seedA, seedB) < 0.008) {
    let sL = 0
    let sA = 0
    let sB = 0
    let sW = 0
    for (let i = 0; i < samples.length; i += 1) {
      const sp = samples[i]
      sL += sp.lab.L * sp.weight
      sA += sp.lab.a * sp.weight
      sB += sp.lab.b * sp.weight
      sW += sp.weight
    }
    return { empty: false, lab: { L: sL / sW, a: sA / sW, b: sB / sW } }
  }

  // Two-side split (2 iterations of deterministic 2-means in OKLab) to avoid muddy anti-aliased intermediates
  let meanA = seedA
  let meanB = seedB
  let wA = 0
  let wB = 0
  for (let iter = 0; iter < 2; iter += 1) {
    let aL = 0
    let aA = 0
    let aB = 0
    let bL = 0
    let bA = 0
    let bB = 0
    wA = 0
    wB = 0
    for (let i = 0; i < samples.length; i += 1) {
      const sp = samples[i]
      if (oklabBeadDistanceSq(sp.lab, meanA) <= oklabBeadDistanceSq(sp.lab, meanB)) {
        aL += sp.lab.L * sp.weight
        aA += sp.lab.a * sp.weight
        aB += sp.lab.b * sp.weight
        wA += sp.weight
      } else {
        bL += sp.lab.L * sp.weight
        bA += sp.lab.a * sp.weight
        bB += sp.lab.b * sp.weight
        wB += sp.weight
      }
    }
    if (wA > 0) meanA = { L: aL / wA, a: aA / wA, b: aB / wA }
    if (wB > 0) meanB = { L: bL / wB, a: bA / wB, b: bB / wB }
  }

  return { empty: false, lab: wA >= wB ? meanA : meanB }
}

// ============================================================================
// Deterministic Palette Quantization & Stray-Pixel Consolidation
// ============================================================================

interface ColorCluster {
  readonly paletteIndex: number
  readonly count: number
  readonly meanLab: OklabColor
}

function quantizeCellsToPalette(
  cells: readonly SampledCell[],
  activePool: readonly IndexedPaletteEntry[],
  maxColors: number,
): Int32Array {
  const totalCells = cells.length
  const assignment = new Int32Array(totalCells)
  assignment.fill(-1)

  const poolLen = activePool.length
  if (poolLen === 0) return assignment

  // Initial nearest palette match per non-empty cell
  const counts = new Int32Array(poolLen)
  const sumL = new Float64Array(poolLen)
  const sumA = new Float64Array(poolLen)
  const sumB = new Float64Array(poolLen)

  for (let i = 0; i < totalCells; i += 1) {
    const cell = cells[i]
    if (cell.empty) continue
    let bestIdx = 0
    let bestDist = Infinity
    for (let p = 0; p < poolLen; p += 1) {
      const d = oklabBeadDistanceSq(cell.lab, activePool[p].lab)
      if (d < bestDist) {
        bestDist = d
        bestIdx = p
      }
    }
    assignment[i] = bestIdx
    counts[bestIdx] += 1
    sumL[bestIdx] += cell.lab.L
    sumA[bestIdx] += cell.lab.a
    sumB[bestIdx] += cell.lab.b
  }

  const clusters: ColorCluster[] = []
  for (let p = 0; p < poolLen; p += 1) {
    if (counts[p] > 0) {
      clusters.push({
        paletteIndex: p,
        count: counts[p],
        meanLab: {
          L: sumL[p] / counts[p],
          a: sumA[p] / counts[p],
          b: sumB[p] / counts[p],
        },
      })
    }
  }

  const clampedMax = Math.round(clampNumber(maxColors, BEAD_MIN_COLORS, BEAD_MAX_COLORS))
  if (clusters.length <= clampedMax) {
    return assignment
  }

  // 1. Anchor preservation: preserve darkest dark-ink color and lightest neutral white color if present
  const selected: number[] = []
  const selectedSet = new Set<number>()
  const lockedAnchors = new Set<number>()

  let darkestCluster: ColorCluster | null = null
  let lightestNeutralCluster: ColorCluster | null = null
  for (let i = 0; i < clusters.length; i += 1) {
    const cl = clusters[i]
    const entry = activePool[cl.paletteIndex]
    if (entry.lab.L < 0.34 && entry.chroma < 0.04) {
      if (
        !darkestCluster ||
        entry.lab.L < activePool[darkestCluster.paletteIndex].lab.L ||
        (entry.lab.L === activePool[darkestCluster.paletteIndex].lab.L && cl.count > darkestCluster.count)
      ) {
        darkestCluster = cl
      }
    }
    if (entry.lab.L > 0.9 && entry.chroma < 0.045) {
      if (
        !lightestNeutralCluster ||
        entry.lab.L > activePool[lightestNeutralCluster.paletteIndex].lab.L ||
        (entry.lab.L === activePool[lightestNeutralCluster.paletteIndex].lab.L &&
          cl.count > lightestNeutralCluster.count)
      ) {
        lightestNeutralCluster = cl
      }
    }
  }

  if (darkestCluster && selected.length < clampedMax) {
    selected.push(darkestCluster.paletteIndex)
    selectedSet.add(darkestCluster.paletteIndex)
    lockedAnchors.add(darkestCluster.paletteIndex)
  }
  if (
    lightestNeutralCluster &&
    !selectedSet.has(lightestNeutralCluster.paletteIndex) &&
    selected.length < clampedMax
  ) {
    selected.push(lightestNeutralCluster.paletteIndex)
    selectedSet.add(lightestNeutralCluster.paletteIndex)
    lockedAnchors.add(lightestNeutralCluster.paletteIndex)
  }

  // 2. Deterministic greedy error-reduction over used palette clusters
  const clusterCurErr = new Float64Array(clusters.length)
  clusterCurErr.fill(Infinity)
  for (let s = 0; s < selected.length; s += 1) {
    const pLab = activePool[selected[s]].lab
    for (let c = 0; c < clusters.length; c += 1) {
      const d = oklabBeadDistanceSq(clusters[c].meanLab, pLab)
      if (d < clusterCurErr[c]) clusterCurErr[c] = d
    }
  }

  while (selected.length < clampedMax) {
    let bestCand = -1
    let bestScore = -1
    let bestCount = -1

    for (let ci = 0; ci < clusters.length; ci += 1) {
      const candIdx = clusters[ci].paletteIndex
      if (selectedSet.has(candIdx)) continue
      const candLab = activePool[candIdx].lab

      let score = 0
      if (selected.length === 0) {
        // Minimize total squared error when choosing the very first color
        let totalErr = 0
        for (let u = 0; u < clusters.length; u += 1) {
          totalErr += clusters[u].count * oklabBeadDistanceSq(clusters[u].meanLab, candLab)
        }
        score = 1 / (1 + totalErr)
      } else {
        for (let u = 0; u < clusters.length; u += 1) {
          const d = oklabBeadDistanceSq(clusters[u].meanLab, candLab)
          if (d < clusterCurErr[u]) {
            score += clusters[u].count * (clusterCurErr[u] - d)
          }
        }
      }

      if (
        score > bestScore + 1e-12 ||
        (Math.abs(score - bestScore) <= 1e-12 && clusters[ci].count > bestCount)
      ) {
        bestScore = score
        bestCount = clusters[ci].count
        bestCand = candIdx
      }
    }

    if (bestCand < 0) break
    selected.push(bestCand)
    selectedSet.add(bestCand)
    const addedLab = activePool[bestCand].lab
    for (let u = 0; u < clusters.length; u += 1) {
      const d = oklabBeadDistanceSq(clusters[u].meanLab, addedLab)
      if (d < clusterCurErr[u]) clusterCurErr[u] = d
    }
  }

  // 3. Deterministic k-medoid re-centering (up to 3 iterations)
  const k = selected.length
  const slotSumsL = new Float64Array(k)
  const slotSumsA = new Float64Array(k)
  const slotSumsB = new Float64Array(k)
  const slotCounts = new Int32Array(k)

  for (let iter = 0; iter < 3; iter += 1) {
    slotSumsL.fill(0)
    slotSumsA.fill(0)
    slotSumsB.fill(0)
    slotCounts.fill(0)

    for (let i = 0; i < totalCells; i += 1) {
      const cell = cells[i]
      if (cell.empty) continue
      let bestSlot = 0
      let bestDist = Infinity
      for (let s = 0; s < k; s += 1) {
        const d = oklabBeadDistanceSq(cell.lab, activePool[selected[s]].lab)
        if (d < bestDist) {
          bestDist = d
          bestSlot = s
        }
      }
      assignment[i] = bestSlot
      slotCounts[bestSlot] += 1
      slotSumsL[bestSlot] += cell.lab.L
      slotSumsA[bestSlot] += cell.lab.a
      slotSumsB[bestSlot] += cell.lab.b
    }

    let changed = false
    for (let s = 0; s < k; s += 1) {
      const curIdx = selected[s]
      if (lockedAnchors.has(curIdx) || slotCounts[s] === 0) continue

      const centroid: OklabColor = {
        L: slotSumsL[s] / slotCounts[s],
        a: slotSumsA[s] / slotCounts[s],
        b: slotSumsB[s] / slotCounts[s],
      }

      let bestPoolIdx = curIdx
      let bestCentroidDist = oklabBeadDistanceSq(centroid, activePool[curIdx].lab)

      for (let p = 0; p < poolLen; p += 1) {
        if (p !== curIdx && selectedSet.has(p)) continue
        const d = oklabBeadDistanceSq(centroid, activePool[p].lab)
        if (d + 1e-9 < bestCentroidDist) {
          bestCentroidDist = d
          bestPoolIdx = p
        }
      }

      if (bestPoolIdx !== curIdx) {
        selectedSet.delete(curIdx)
        selected[s] = bestPoolIdx
        selectedSet.add(bestPoolIdx)
        changed = true
      }
    }

    if (!changed) break
  }

  // Final cell assignment onto the chosen activePool indices
  for (let i = 0; i < totalCells; i += 1) {
    const cell = cells[i]
    if (cell.empty) {
      assignment[i] = -1
      continue
    }
    let bestPoolIdx = selected[0]
    let bestDist = Infinity
    for (let s = 0; s < k; s += 1) {
      const poolIdx = selected[s]
      const d = oklabBeadDistanceSq(cell.lab, activePool[poolIdx].lab)
      if (d < bestDist) {
        bestDist = d
        bestPoolIdx = poolIdx
      }
    }
    assignment[i] = bestPoolIdx
  }

  return assignment
}

/**
 * Absorb isolated low-contrast speckle pixels (no matching neighbor in 8-neighborhood,
 * surrounded by a dominant neighbor color within subtle OKLab similarity) while keeping
 * high-contrast intentional 1px details like dark pupils or white eye catchlights intact.
 */
function consolidateIsolatedStrayPixels(
  assignment: Int32Array,
  cols: number,
  rows: number,
  activePool: readonly IndexedPaletteEntry[],
): void {
  if (cols < 3 || rows < 3) return
  const snapshot = new Int32Array(assignment)

  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      const idx = y * cols + x
      const cur = snapshot[idx]
      if (cur < 0) continue

      let hasSame8 = false
      let dominant = -1
      let dominantCount = 0
      const neighborCounts = new Map<number, number>()

      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue
          const nVal = snapshot[(y + dy) * cols + (x + dx)]
          if (nVal === cur) {
            hasSame8 = true
            break
          }
          if (nVal >= 0) {
            const nextCount = (neighborCounts.get(nVal) ?? 0) + 1
            neighborCounts.set(nVal, nextCount)
            if (nextCount > dominantCount) {
              dominantCount = nextCount
              dominant = nVal
            }
          }
        }
        if (hasSame8) break
      }

      if (hasSame8 || dominant < 0 || dominantCount < 6) continue

      const distSq = oklabBeadDistanceSq(activePool[cur].lab, activePool[dominant].lab)
      if (distSq < 0.045) {
        assignment[idx] = dominant
      }
    }
  }
}

// ============================================================================
// Pattern Generation, Board Slicing & Grid Editing
// ============================================================================

export function boardIndexToLabel(index: number): string {
  const safe = Math.max(0, Math.floor(index))
  let n = safe
  let label = ''
  do {
    label = String.fromCharCode(65 + (n % 26)) + label
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return label
}

function buildBomAndCounts(
  grid: BeadGrid,
  brand: BeadBrandId,
): { bom: BeadBomEntry[]; totalBeads: number; emptyPegs: number } {
  const palette = getBeadPalette(brand)
  const counts = new Map<string, number>()
  let totalBeads = 0
  let emptyPegs = 0

  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y]
    for (let x = 0; x < row.length; x += 1) {
      const code = row[x]
      if (!code) {
        emptyPegs += 1
      } else {
        totalBeads += 1
        counts.set(code, (counts.get(code) ?? 0) + 1)
      }
    }
  }

  const bom: BeadBomEntry[] = []
  for (const [code, count] of counts.entries()) {
    const spec = palette.byCode[code]
    bom.push({
      code,
      hex: spec?.hex ?? '#888888',
      name: spec?.name ?? code,
      ...(spec?.nameZh ? { nameZh: spec.nameZh } : {}),
      dark: spec?.dark ?? false,
      count,
    })
  }

  bom.sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
  return { bom, totalBeads, emptyPegs }
}

/**
 * Recompute board geometry, BOM, totalBeads, and emptyPegs after manual pixel edits.
 */
export function recomputeBeadPatternStats(
  grid: BeadGrid,
  brand: BeadBrandId,
  boardSize: number,
): BeadPatternResult {
  const rows = grid.length
  const cols = rows > 0 ? grid[0].length : 0
  const safeBoardSize = Math.round(clampNumber(boardSize, BEAD_MIN_BOARD_SIZE, BEAD_MAX_BOARD_SIZE))
  const boardsX = Math.max(1, Math.ceil(Math.max(1, cols) / safeBoardSize))
  const boardsY = Math.max(1, Math.ceil(Math.max(1, rows) / safeBoardSize))
  const boardCount = boardsX * boardsY
  const { bom, totalBeads, emptyPegs } = buildBomAndCounts(grid, brand)

  return {
    grid,
    cols,
    rows,
    boardSize: safeBoardSize,
    boardsX,
    boardsY,
    boardCount,
    bom,
    totalBeads,
    emptyPegs,
    brand,
  }
}

/**
 * Generate a complete fuse-bead pattern from an ImageDataLike or Canvas/Image drawable.
 */
export function generateBeadPattern(
  source: ImageDataLike | ImageDrawable,
  options: BeadPatternOptions,
  runtime?: { createCanvas?: CanvasFactory },
): BeadPatternResult {
  const longEdge = Math.round(clampNumber(options.longEdge, BEAD_MIN_LONG_EDGE, BEAD_MAX_LONG_EDGE))
  const rawImage = extractSourceImageData(source, longEdge, runtime?.createCanvas)
  const geom = computeBeadGridDimensions(rawImage.width, rawImage.height, options)

  let working = rotateAndCropImageData(
    rawImage,
    options.rotation,
    geom.cropX,
    geom.cropY,
    geom.cropWidth,
    geom.cropHeight,
  )

  if (options.removeBgMode === 'flood-fill') {
    working = removeSolidBackgroundBorderFloodFill(
      working as ImageData,
      options.floodFillTolerance,
    )
  }

  const treatAlphaAsEmpty = options.keepAlpha || options.removeBgMode !== 'none'
  const totalCells = geom.cols * geom.rows
  const sampled: SampledCell[] = new Array(totalCells)

  const cellW = working.width / geom.cols
  const cellH = working.height / geom.rows

  for (let gy = 0; gy < geom.rows; gy += 1) {
    const y0 = gy * cellH
    const y1 = (gy + 1) * cellH
    for (let gx = 0; gx < geom.cols; gx += 1) {
      const idx = gy * geom.cols + gx
      if (options.style === 'pixel') {
        sampled[idx] = sampleCellPixelMode(working, gx, gy, geom.cols, geom.rows, treatAlphaAsEmpty)
      } else if (options.style === 'photo') {
        sampled[idx] = sampleCellPhotoMode(working, gx * cellW, y0, (gx + 1) * cellW, y1, treatAlphaAsEmpty)
      } else {
        sampled[idx] = sampleCellIllustrationMode(
          working,
          gx * cellW,
          y0,
          (gx + 1) * cellW,
          y1,
          treatAlphaAsEmpty,
        )
      }
    }
  }

  const indexed = getIndexedPalette(options.brand)
  const excludedSet = options.excludedCodes.length > 0 ? new Set(options.excludedCodes) : null
  const filtered = excludedSet
    ? indexed.filter((entry) => !excludedSet.has(entry.spec.code))
    : indexed
  const activePool = filtered.length > 0 ? filtered : indexed

  const assignment = quantizeCellsToPalette(sampled, activePool, options.maxColors)

  if (options.style !== 'pixel') {
    consolidateIsolatedStrayPixels(assignment, geom.cols, geom.rows, activePool)
  }

  const grid: BeadGrid = new Array(geom.rows)
  for (let gy = 0; gy < geom.rows; gy += 1) {
    const row = new Array<string>(geom.cols)
    for (let gx = 0; gx < geom.cols; gx += 1) {
      const poolIdx = assignment[gy * geom.cols + gx]
      row[gx] = poolIdx >= 0 ? activePool[poolIdx].spec.code : ''
    }
    grid[gy] = row
  }

  return recomputeBeadPatternStats(grid, options.brand, geom.boardSize)
}

/**
 * Extract either the full sheet (`boardIndex < 0`) or a specific pegboard slice (`0 -> A, 1 -> B, ...`)
 * with its own BOM, bead counts, and global (dx, dy) pegboard origin.
 */
export function sliceBeadBoard(result: BeadPatternResult, boardIndex: number): BeadBoardSlice {
  if (boardIndex < 0) {
    return {
      index: -1,
      label: 'ALL',
      dx: 0,
      dy: 0,
      cols: result.cols,
      rows: result.rows,
      grid: result.grid,
      bom: result.bom,
      totalBeads: result.totalBeads,
      emptyPegs: result.emptyPegs,
    }
  }

  const clampedIndex = Math.min(Math.max(0, Math.floor(boardIndex)), Math.max(0, result.boardCount - 1))
  const bx = clampedIndex % result.boardsX
  const by = Math.floor(clampedIndex / result.boardsX)
  const dx = bx * result.boardSize
  const dy = by * result.boardSize
  const cols = Math.max(0, Math.min(result.boardSize, result.cols - dx))
  const rows = Math.max(0, Math.min(result.boardSize, result.rows - dy))

  const subGrid: BeadGrid = new Array(rows)
  for (let y = 0; y < rows; y += 1) {
    subGrid[y] = result.grid[dy + y].slice(dx, dx + cols)
  }

  const { bom, totalBeads, emptyPegs } = buildBomAndCounts(subGrid, result.brand)
  return {
    index: clampedIndex,
    label: boardIndexToLabel(clampedIndex),
    dx,
    dy,
    cols,
    rows,
    grid: subGrid,
    bom,
    totalBeads,
    emptyPegs,
  }
}

/**
 * Immutably set a single peg cell `(x, y)` to `code` (`''` erases the peg).
 */
export function setBeadGridCell(grid: BeadGrid, x: number, y: number, code: string): BeadGrid {
  if (y < 0 || y >= grid.length) return grid
  const row = grid[y]
  if (!row || x < 0 || x >= row.length) return grid
  if (row[x] === code) return grid
  const nextRow = row.slice()
  nextRow[x] = code
  const nextGrid = grid.slice()
  nextGrid[y] = nextRow
  return nextGrid
}

/**
 * Immutably replace every occurrence of `fromCode` in `grid` with `toCode`.
 */
export function replaceBeadGridColor(grid: BeadGrid, fromCode: string, toCode: string): BeadGrid {
  if (fromCode === toCode) return grid
  let changed = false
  const nextGrid: BeadGrid = new Array(grid.length)

  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y]
    let rowChanged = false
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === fromCode) {
        rowChanged = true
        break
      }
    }
    if (!rowChanged) {
      nextGrid[y] = row
      continue
    }
    changed = true
    const nextRow = row.slice()
    for (let x = 0; x < nextRow.length; x += 1) {
      if (nextRow[x] === fromCode) nextRow[x] = toCode
    }
    nextGrid[y] = nextRow
  }

  return changed ? nextGrid : grid
}

/**
 * Immutably merge rare bead colors (appearing `<= maxCount` times, default 2) into the
 * perceptually closest remaining in-pattern color (OKLab distance). Returns original `grid`
 * if no rare colors exist or no colors exceed `maxCount`.
 */
export function mergeRareBeadColors(
  grid: BeadGrid,
  brand: BeadBrandId,
  maxCount = 2,
): BeadGrid {
  const threshold = Math.max(1, Math.floor(maxCount))
  const counts = new Map<string, number>()
  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y]
    for (let x = 0; x < row.length; x += 1) {
      const code = row[x]
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1)
    }
  }

  const keptCodes: string[] = []
  const rareCodes: string[] = []
  for (const [code, count] of counts.entries()) {
    if (count > threshold) {
      keptCodes.push(code)
    } else {
      rareCodes.push(code)
    }
  }

  if (rareCodes.length === 0 || keptCodes.length === 0) {
    return grid
  }

  const indexed = getIndexedPalette(brand)
  const labByCode = new Map<string, OklabColor>()
  for (let i = 0; i < indexed.length; i += 1) {
    labByCode.set(indexed[i].spec.code, indexed[i].lab)
  }

  const remap = new Map<string, string>()
  for (let i = 0; i < rareCodes.length; i += 1) {
    const rare = rareCodes[i]
    const rareLab = labByCode.get(rare)
    let bestTarget = keptCodes[0]
    let bestDist = Infinity
    if (rareLab) {
      for (let j = 0; j < keptCodes.length; j += 1) {
        const cand = keptCodes[j]
        const candLab = labByCode.get(cand)
        if (!candLab) continue
        const d = oklabBeadDistanceSq(rareLab, candLab)
        if (d < bestDist) {
          bestDist = d
          bestTarget = cand
        }
      }
    }
    remap.set(rare, bestTarget)
  }

  const nextGrid: BeadGrid = new Array(grid.length)
  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y]
    let rowChanged = false
    for (let x = 0; x < row.length; x += 1) {
      if (remap.has(row[x])) {
        rowChanged = true
        break
      }
    }
    if (!rowChanged) {
      nextGrid[y] = row
      continue
    }
    const nextRow = row.slice()
    for (let x = 0; x < nextRow.length; x += 1) {
      const target = remap.get(nextRow[x])
      if (target) nextRow[x] = target
    }
    nextGrid[y] = nextRow
  }

  return nextGrid
}

// ============================================================================
// Original Programmatic Moklu Signal-Orange Fox Mascot (<2KB, Zero Assets)
// ============================================================================

const DEMO_MASCOT_PALETTE: Readonly<Record<string, string>> = {
  K: '#1F1815', // Espresso outline & pupils
  O: '#E5541F', // Moklu Signal Orange coat
  L: '#F48A4B', // Tangerine highlight
  D: '#B83B12', // Burnt orange shade
  W: '#FFFFFF', // Crisp white cheeks, chest, eye shine, tail tip
  C: '#FDE4CE', // Warm cream inner ears
  P: '#F48BA9', // Rosy cheek blush
}

// 24x24 original clean-room Moklu pixel fox mascot (every row strictly 24 chars)
const DEMO_MASCOT_GRID: readonly string[] = [
  '........................',
  '...KK..........KK.......',
  '..KDK..........KDK......',
  '..KCKK........KKCK......',
  '..KCCOK......KOCCK......',
  '..KOCOKKKKKKKKOCOK......',
  '..KOOOLLLLLLLLOOOK......',
  '..KOOLLOOOOOOLLOOK......',
  '.KOOOOOOOOOOOOOOOOK.....',
  '.KOOOOOOOOOOOOOOOOK.....',
  '.KOOOWKOOOOOOWKOOOK.....',
  '.KOOWKKOOKKOOKKWOOK.....',
  '.KWWPWWWWKKWWWWPWWK..KK.',
  '..KWWWWWWOOOWWWWWK..KWWK',
  '...KKWWWWWWWWWWKK..KWWOK',
  '...KOOOWWWWWWOOOK..KOOWK',
  '...KOOOWWWWWWOOOK.KOOOK.',
  '...KOOOWWWWWWOOOKOOOK...',
  '...KDOOWWWWWWOOOKOOOK...',
  '...KDDDOOWWOODDKKOOK....',
  '....KKDKOOOOOKDK........',
  '....KWWK.KK.KWWK........',
  '.....KK......KK.........',
  '........................',
]

/**
 * Render an original, crisp programmatic Moklu orange pixel fox mascot on a transparent canvas.
 */
export function createOriginalDemoMascotCanvas(
  size = 256,
  customFactory?: CanvasFactory,
): CanvasLike {
  const safeSize = Math.max(24, Math.round(clampNumber(size, 24, 1024)))
  const canvas = createCanvas(safeSize, safeSize, customFactory)
  const ctx = get2dContext(canvas)
  ctx.clearRect(0, 0, safeSize, safeSize)

  const gridSize = DEMO_MASCOT_GRID.length
  const cell = safeSize / gridSize

  for (let y = 0; y < gridSize; y += 1) {
    const row = DEMO_MASCOT_GRID[y]
    const y0 = Math.floor(y * cell)
    const y1 = Math.ceil((y + 1) * cell)
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x]
      const color = DEMO_MASCOT_PALETTE[ch]
      if (!color) continue
      const x0 = Math.floor(x * cell)
      const x1 = Math.ceil((x + 1) * cell)
      ctx.fillStyle = color
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0))
    }
  }

  return canvas
}
