/**
 * [INPUT]: depends on ImageDataLike from ./types and standard browser/Node CompressionStream, Uint8Array, DataView, and Blob APIs
 * [OUTPUT]: exports PngEncodeMode, PngEncodeOptions, PngEncodeResult, StripPngMetadataResult, qualityToPngColorCount, encodeOptimizedPng, and stripPngMetadataChunks for zero-dependency pure-TypeScript lossless/lossy PNG encoding and metadata chunk stripping
 * [POS]: pure-TypeScript PNG compression & metadata-stripping codec in src/tools; enables true lossless 24-bit RGB/indexed PNG optimization and TinyPNG-style lossy palette-quantized PNG compression with zero WASM or third-party dependencies
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ImageDataLike } from './types'

// ============================================================================
// Public Types
// ============================================================================

export type PngEncodeMode =
  | 'lossless-rgb'
  | 'lossless-rgba'
  | 'lossless-indexed'
  | 'lossy-indexed'

export interface PngEncodeOptions {
  /** Target quality in [0.05, 1]. Undefined or >= 0.995 encodes strictly lossless optimized PNG; < 0.995 encodes lossy palette-quantized indexed PNG. */
  quality?: number
  /** Optional explicit palette cap in [16, 256] for lossy indexed encoding. Overrides qualityToPngColorCount(quality). */
  maxColors?: number
  /** Optional Floyd-Steinberg error-diffusion strength in [0, 1]. Defaults to a quality-scaled value in [0.45, 0.75] with flat-region protection. */
  dither?: number
  /** Optional abort signal checked before and during encoding. */
  signal?: AbortSignal
}

export interface PngEncodeResult {
  blob: Blob
  bytes: Uint8Array
  mode: PngEncodeMode
  colorCount?: number
  strippedAlpha: boolean
}

export interface StripPngMetadataResult {
  bytes: Uint8Array
  blob: Blob
  strippedChunks: string[]
  bytesSaved: number
}

// ============================================================================
// Constants & Quality Mapping
// ============================================================================

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const LOSSLESS_QUALITY_THRESHOLD = 0.995
const LARGE_IMAGE_PIXEL_THRESHOLD = 500_000
const YIELD_ROW_INTERVAL = 192
const MAX_QUANTIZE_SAMPLES = 262_144

// Perceptual RGB(A) squared-error channel weights (consistent between quantizer and pixel mapper).
const WEIGHT_R = 3
const WEIGHT_G = 4
const WEIGHT_B = 2
const WEIGHT_A = 4

/**
 * Critical PNG chunks + essential color/rendering chunks preserved by stripPngMetadataChunks.
 * Ancillary metadata chunks (caBX, tEXt, iTXt, zTXt, eXIf, tIME, etc.) are removed losslessly.
 */
const KEPT_PNG_CHUNKS = new Set<string>([
  'IHDR',
  'PLTE',
  'IDAT',
  'IEND',
  'tRNS',
  'cHRM',
  'gAMA',
  'iCCP',
  'sBIT',
  'sRGB',
  'bKGD',
  'hIST',
  'pHYs',
  'sPLT',
])

const QUALITY_COLOR_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0.12, 16],
  [0.25, 32],
  [0.4, 64],
  [0.6, 128],
  [0.7, 192],
  [0.8, 256],
]

/**
 * Smoothly map lossy quality (0.10..0.99) to an indexed PNG palette size in [16, 256].
 * Monotonically non-decreasing across the full input domain.
 */
export function qualityToPngColorCount(quality: number): number {
  if (!Number.isFinite(quality)) return 256
  if (quality <= QUALITY_COLOR_ANCHORS[0][0]) return QUALITY_COLOR_ANCHORS[0][1]
  const lastAnchor = QUALITY_COLOR_ANCHORS[QUALITY_COLOR_ANCHORS.length - 1]
  if (quality >= lastAnchor[0]) return lastAnchor[1]

  for (let i = 0; i < QUALITY_COLOR_ANCHORS.length - 1; i += 1) {
    const [q0, c0] = QUALITY_COLOR_ANCHORS[i]
    const [q1, c1] = QUALITY_COLOR_ANCHORS[i + 1]
    if (quality >= q0 && quality <= q1) {
      const t = (quality - q0) / (q1 - q0)
      return Math.max(16, Math.min(256, Math.round(c0 + (c1 - c0) * t)))
    }
  }
  return 256
}

// ============================================================================
// Cooperative Yielding & Validation
// ============================================================================

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError')
  }
}

async function yieldToMain(signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal)
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
  throwIfAborted(signal)
}

function clampByte(value: number): number {
  if (value <= 0) return 0
  if (value >= 255) return 255
  return Math.round(value)
}

function assertValidImageData(imageData: ImageDataLike): { width: number; height: number } {
  const width = Math.floor(imageData.width)
  const height = Math.floor(imageData.height)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(`Invalid ImageData dimensions (${imageData.width}x${imageData.height}) for PNG encoding.`)
  }
  const required = width * height * 4
  if (imageData.data.byteLength < required) {
    throw new Error(
      `ImageData buffer too small for ${width}x${height} RGBA pixels (${imageData.data.byteLength} < ${required}).`,
    )
  }
  return { width, height }
}

// ============================================================================
// CRC32 & PNG Chunk Serialization
// ============================================================================

let crcTable: Uint32Array | null = null

function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  crcTable = table
  return table
}

function computeCrc32(bytes: Uint8Array, start = 0, end = bytes.byteLength): number {
  const table = getCrcTable()
  let crc = 0xffffffff
  for (let i = start; i < end; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function writeUint32BE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = (value >>> 24) & 0xff
  target[offset + 1] = (value >>> 16) & 0xff
  target[offset + 2] = (value >>> 8) & 0xff
  target[offset + 3] = value & 0xff
}

function readUint32BE(source: Uint8Array, offset: number): number {
  return (
    ((source[offset] << 24) |
      (source[offset + 1] << 16) |
      (source[offset + 2] << 8) |
      source[offset + 3]) >>>
    0
  )
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const length = data.byteLength
  const chunk = new Uint8Array(12 + length)
  writeUint32BE(chunk, 0, length)
  chunk[4] = type.charCodeAt(0)
  chunk[5] = type.charCodeAt(1)
  chunk[6] = type.charCodeAt(2)
  chunk[7] = type.charCodeAt(3)
  if (length > 0) {
    chunk.set(data, 8)
  }
  const crc = computeCrc32(chunk, 4, 8 + length)
  writeUint32BE(chunk, 8 + length, crc)
  return chunk
}

function assemblePngFile(chunks: ReadonlyArray<Uint8Array>): Uint8Array<ArrayBuffer> {
  let totalLength = PNG_SIGNATURE.byteLength
  for (const chunk of chunks) {
    totalLength += chunk.byteLength
  }
  const out = new Uint8Array(totalLength)
  out.set(PNG_SIGNATURE, 0)
  let offset = PNG_SIGNATURE.byteLength
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PNG_SIGNATURE.byteLength) return false
  for (let i = 0; i < PNG_SIGNATURE.byteLength; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false
  }
  return true
}

function isAsciiLetter(code: number): boolean {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
}

// ============================================================================
// Zero-Re-Encode Lossless Metadata Stripper
// ============================================================================

/**
 * Losslessly strip ancillary metadata chunks (caBX, tEXt, iTXt, zTXt, eXIf, tIME, etc.)
 * from a PNG byte buffer without touching or re-encoding IDAT pixel data.
 * Returns null if the input is not a valid PNG or contains no strippable chunks.
 */
export function stripPngMetadataChunks(bytes: Uint8Array): StripPngMetadataResult | null {
  if (!hasPngSignature(bytes) || bytes.byteLength < 8 + 12 + 12) {
    return null
  }

  const keptSlices: Array<{ start: number; end: number }> = []
  const strippedChunks: string[] = []
  let keptTotalBytes = PNG_SIGNATURE.byteLength
  let offset = PNG_SIGNATURE.byteLength
  let chunkIndex = 0
  let sawIHDR = false
  let sawIDAT = false
  let sawIEND = false

  while (offset < bytes.byteLength) {
    if (offset + 12 > bytes.byteLength) {
      return null
    }
    const dataLength = readUint32BE(bytes, offset)
    if (dataLength > 0x7fffffff) {
      return null
    }
    const chunkEnd = offset + 12 + dataLength
    if (chunkEnd > bytes.byteLength) {
      return null
    }

    const b0 = bytes[offset + 4]
    const b1 = bytes[offset + 5]
    const b2 = bytes[offset + 6]
    const b3 = bytes[offset + 7]
    if (!isAsciiLetter(b0) || !isAsciiLetter(b1) || !isAsciiLetter(b2) || !isAsciiLetter(b3)) {
      return null
    }

    const expectedCrc = readUint32BE(bytes, offset + 8 + dataLength)
    const actualCrc = computeCrc32(bytes, offset + 4, offset + 8 + dataLength)
    if (expectedCrc !== actualCrc) {
      return null
    }

    const type = String.fromCharCode(b0, b1, b2, b3)
    if (chunkIndex === 0) {
      if (type !== 'IHDR' || dataLength !== 13) return null
      sawIHDR = true
    } else if (type === 'IHDR') {
      return null
    }

    if (type === 'IDAT') sawIDAT = true
    if (type === 'IEND') {
      if (dataLength !== 0) return null
      sawIEND = true
    }

    // Never strip critical chunks (uppercase first byte) or essential color/rendering chunks.
    const isCritical = (b0 & 0x20) === 0
    if (isCritical || KEPT_PNG_CHUNKS.has(type)) {
      keptSlices.push({ start: offset, end: chunkEnd })
      keptTotalBytes += chunkEnd - offset
    } else {
      strippedChunks.push(type)
    }

    offset = chunkEnd
    chunkIndex += 1
    if (sawIEND) break
  }

  if (!sawIHDR || !sawIDAT || !sawIEND) {
    return null
  }
  if (strippedChunks.length === 0) {
    return null
  }

  const out = new Uint8Array(keptTotalBytes)
  out.set(PNG_SIGNATURE, 0)
  let writeOffset = PNG_SIGNATURE.byteLength
  for (const slice of keptSlices) {
    out.set(bytes.subarray(slice.start, slice.end), writeOffset)
    writeOffset += slice.end - slice.start
  }

  const bytesSaved = bytes.byteLength - out.byteLength
  if (bytesSaved <= 0) {
    return null
  }

  return {
    bytes: out,
    blob: new Blob([out], { type: 'image/png' }),
    strippedChunks,
    bytesSaved,
  }
}

// ============================================================================
// Zlib Deflate Compression (Native CompressionStream + Pure-TS Fallback)
// ============================================================================

function computeAdler32(data: Uint8Array): number {
  const MOD_ADLER = 65521
  let s1 = 1
  let s2 = 0
  let i = 0
  const len = data.byteLength

  while (i < len) {
    const chunkEnd = Math.min(len, i + 5552)
    while (i < chunkEnd) {
      s1 += data[i]
      s2 += s1
      i += 1
    }
    s1 %= MOD_ADLER
    s2 %= MOD_ADLER
  }

  return ((s2 << 16) | s1) >>> 0
}

/**
 * RFC 1950 / RFC 1951 valid zlib stored-block encoder used only if native CompressionStream is unavailable.
 */
function encodeZlibStoredFallback(raw: Uint8Array): Uint8Array<ArrayBuffer> {
  const MAX_BLOCK = 65535
  const blockCount = Math.max(1, Math.ceil(raw.byteLength / MAX_BLOCK))
  const totalLength = 2 + blockCount * 5 + raw.byteLength + 4
  const out = new Uint8Array(totalLength)

  // Standard zlib header: CMF=0x78 (deflate, 32K window), FLG=0x01 (FCHECK valid: 0x7801 % 31 === 0)
  out[0] = 0x78
  out[1] = 0x01

  let inOffset = 0
  let outOffset = 2
  for (let b = 0; b < blockCount; b += 1) {
    const isFinal = b === blockCount - 1
    const blockLen = Math.min(MAX_BLOCK, raw.byteLength - inOffset)
    const nlen = ~blockLen & 0xffff

    out[outOffset] = isFinal ? 0x01 : 0x00
    out[outOffset + 1] = blockLen & 0xff
    out[outOffset + 2] = (blockLen >>> 8) & 0xff
    out[outOffset + 3] = nlen & 0xff
    out[outOffset + 4] = (nlen >>> 8) & 0xff
    outOffset += 5

    if (blockLen > 0) {
      out.set(raw.subarray(inOffset, inOffset + blockLen), outOffset)
      inOffset += blockLen
      outOffset += blockLen
    }
  }

  const adler = computeAdler32(raw)
  writeUint32BE(out, outOffset, adler)
  return out
}

async function readStreamChunks(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<Uint8Array<ArrayBuffer>> {
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value && value.byteLength > 0) {
      chunks.push(value)
      total += value.byteLength
    }
  }
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return merged
}

async function compressZlib(raw: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new CompressionStream('deflate')
      const writer = stream.writable.getWriter()
      const reader = stream.readable.getReader()
      // Drain readable concurrently with writing to avoid backpressure deadlocks on multi-MB buffers.
      const writePromise = (async () => {
        await writer.write(raw)
        await writer.close()
      })()
      const [, compressed] = await Promise.all([writePromise, readStreamChunks(reader)])
      if (compressed.byteLength >= 6) {
        return compressed
      }
    } catch {
      // Fall back to pure-TS stored zlib stream below.
    }
  }
  return encodeZlibStoredFallback(raw)
}

// ============================================================================
// Adaptive PNG Scanline Filtering (None / Sub / Up / Average / Paeth)
// ============================================================================

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = p >= a ? p - a : a - p
  const pb = p >= b ? p - b : b - p
  const pc = p >= c ? p - c : c - p
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

async function filterScanlinesAdaptive(
  width: number,
  height: number,
  rowBytes: number,
  bpp: number,
  fillRow: (y: number, targetRow: Uint8Array) => void,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  const stride = rowBytes + 1
  const output = new Uint8Array(height * stride)
  const shouldYield = width * height > LARGE_IMAGE_PIXEL_THRESHOLD

  let curRow = new Uint8Array(rowBytes)
  let prevRow = new Uint8Array(rowBytes)
  const candSub = new Uint8Array(rowBytes)
  const candUp = new Uint8Array(rowBytes)
  const candAvg = new Uint8Array(rowBytes)
  const candPaeth = new Uint8Array(rowBytes)

  for (let y = 0; y < height; y += 1) {
    if (shouldYield && y > 0 && y % YIELD_ROW_INTERVAL === 0) {
      await yieldToMain(signal)
    }

    fillRow(y, curRow)

    // Filter 0: None
    let bestFilter = 0
    let bestScore = 0
    let bestBuf: Uint8Array = curRow
    for (let i = 0; i < rowBytes; i += 1) {
      const v = curRow[i]
      bestScore += v < 128 ? v : 256 - v
    }

    // Filter 1: Sub
    {
      let score = 0
      for (let i = 0; i < rowBytes; i += 1) {
        const a = i >= bpp ? curRow[i - bpp] : 0
        const v = (curRow[i] - a) & 0xff
        candSub[i] = v
        score += v < 128 ? v : 256 - v
        if (score >= bestScore) break
      }
      if (score < bestScore) {
        bestScore = score
        bestFilter = 1
        bestBuf = candSub
      }
    }

    // Filter 2: Up
    if (y > 0) {
      let score = 0
      for (let i = 0; i < rowBytes; i += 1) {
        const v = (curRow[i] - prevRow[i]) & 0xff
        candUp[i] = v
        score += v < 128 ? v : 256 - v
        if (score >= bestScore) break
      }
      if (score < bestScore) {
        bestScore = score
        bestFilter = 2
        bestBuf = candUp
      }
    }

    // Filter 3: Average
    {
      let score = 0
      for (let i = 0; i < rowBytes; i += 1) {
        const a = i >= bpp ? curRow[i - bpp] : 0
        const b = y > 0 ? prevRow[i] : 0
        const v = (curRow[i] - ((a + b) >> 1)) & 0xff
        candAvg[i] = v
        score += v < 128 ? v : 256 - v
        if (score >= bestScore) break
      }
      if (score < bestScore) {
        bestScore = score
        bestFilter = 3
        bestBuf = candAvg
      }
    }

    // Filter 4: Paeth
    if (y > 0) {
      let score = 0
      for (let i = 0; i < rowBytes; i += 1) {
        const a = i >= bpp ? curRow[i - bpp] : 0
        const b = prevRow[i]
        const c = i >= bpp ? prevRow[i - bpp] : 0
        const v = (curRow[i] - paethPredictor(a, b, c)) & 0xff
        candPaeth[i] = v
        score += v < 128 ? v : 256 - v
        if (score >= bestScore) break
      }
      if (score < bestScore) {
        bestFilter = 4
        bestBuf = candPaeth
      }
    }

    const rowOutOffset = y * stride
    output[rowOutOffset] = bestFilter
    output.set(bestBuf, rowOutOffset + 1)

    const swap = prevRow
    prevRow = curRow
    curRow = swap
  }

  return output
}

// ============================================================================
// Single-Pass Opacity & Unique Color Scan
// ============================================================================

interface ImageScanResult {
  isOpaque: boolean
  hasTransparent: boolean
  /** Exact unique RGBA keys mapped to sequential IDs if <= 256 unique colors exist; null if > 256. */
  uniqueColorMap: Map<number, number> | null
}

function packRgbaKey(r: number, g: number, b: number, a: number): number {
  return (((r << 24) | (g << 16) | (b << 8) | a) >>> 0)
}

function scanImagePixels(data: Uint8ClampedArray, pixelCount: number): ImageScanResult {
  let isOpaque = true
  let hasTransparent = false
  let uniqueColorMap: Map<number, number> | null = new Map<number, number>()
  const totalBytes = pixelCount * 4

  for (let i = 0; i < totalBytes; i += 4) {
    const a = data[i + 3]
    if (a !== 255) {
      isOpaque = false
      if (a === 0) hasTransparent = true
    }

    if (uniqueColorMap !== null) {
      const key = packRgbaKey(data[i], data[i + 1], data[i + 2], a)
      if (!uniqueColorMap.has(key)) {
        if (uniqueColorMap.size >= 256) {
          uniqueColorMap = null
        } else {
          uniqueColorMap.set(key, uniqueColorMap.size)
        }
      }
    } else if (!isOpaque && hasTransparent) {
      // Already know there are > 256 unique colors, non-opaque pixels, and alpha=0 pixels.
      break
    }
  }

  return { isOpaque, hasTransparent, uniqueColorMap }
}

// ============================================================================
// Palette Struct & Ordering for Better DEFLATE Compression
// ============================================================================

interface PaletteEntry {
  r: number
  g: number
  b: number
  a: number
}

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

/**
 * Order palette entries so transparent/translucent entries appear first (minimizing tRNS length)
 * and opaque colors follow a smooth luminance order (improving PNG scanline delta compressibility).
 */
function sortPaletteEntries(entries: PaletteEntry[]): PaletteEntry[] {
  return [...entries].sort((p, q) => {
    const pOpaque = p.a === 255 ? 1 : 0
    const qOpaque = q.a === 255 ? 1 : 0
    if (pOpaque !== qOpaque) return pOpaque - qOpaque
    if (p.a !== q.a) return p.a - q.a
    const lumDiff = luminance(p.r, p.g, p.b) - luminance(q.r, q.g, q.b)
    if (Math.abs(lumDiff) > 1e-6) return lumDiff
    if (p.r !== q.r) return p.r - q.r
    if (p.g !== q.g) return p.g - q.g
    return p.b - q.b
  })
}

function deduplicatePalette(entries: PaletteEntry[]): PaletteEntry[] {
  const seen = new Set<number>()
  const unique: PaletteEntry[] = []
  for (const entry of entries) {
    const key = packRgbaKey(entry.r, entry.g, entry.b, entry.a)
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(entry)
    }
  }
  return unique
}

// ============================================================================
// Variance-Weighted Median-Cut (Wu Optimal 1D Split) + Histogram Lloyd Polish
// ============================================================================

interface ColorBin {
  count: number
  sumR: number
  sumG: number
  sumB: number
  sumA: number
  meanR: number
  meanG: number
  meanB: number
  meanA: number
}

interface QuantBox {
  start: number
  end: number
  count: number
  sumR: number
  sumG: number
  sumB: number
  sumA: number
  sse: number
  splitAxis: 0 | 1 | 2 | 3
}

function buildQuantBox(bins: ColorBin[], start: number, end: number, isOpaque: boolean): QuantBox {
  let count = 0
  let sumR = 0
  let sumG = 0
  let sumB = 0
  let sumA = 0

  for (let i = start; i < end; i += 1) {
    const bin = bins[i]
    count += bin.count
    sumR += bin.sumR
    sumG += bin.sumG
    sumB += bin.sumB
    sumA += bin.sumA
  }

  if (count === 0 || end - start <= 1) {
    return { start, end, count, sumR, sumG, sumB, sumA, sse: 0, splitAxis: 0 }
  }

  const meanR = sumR / count
  const meanG = sumG / count
  const meanB = sumB / count
  const meanA = sumA / count

  let sseR = 0
  let sseG = 0
  let sseB = 0
  let sseA = 0

  for (let i = start; i < end; i += 1) {
    const bin = bins[i]
    const w = bin.count
    const dr = bin.meanR - meanR
    const dg = bin.meanG - meanG
    const db = bin.meanB - meanB
    sseR += w * dr * dr
    sseG += w * dg * dg
    sseB += w * db * db
    if (!isOpaque) {
      const da = bin.meanA - meanA
      sseA += w * da * da
    }
  }

  const wSseR = WEIGHT_R * sseR
  const wSseG = WEIGHT_G * sseG
  const wSseB = WEIGHT_B * sseB
  const wSseA = isOpaque ? 0 : WEIGHT_A * sseA

  let splitAxis: 0 | 1 | 2 | 3 = 0
  let maxAxisSse = wSseR
  if (wSseG > maxAxisSse) {
    maxAxisSse = wSseG
    splitAxis = 1
  }
  if (wSseB > maxAxisSse) {
    maxAxisSse = wSseB
    splitAxis = 2
  }
  if (wSseA > maxAxisSse) {
    splitAxis = 3
  }

  return {
    start,
    end,
    count,
    sumR,
    sumG,
    sumB,
    sumA,
    sse: wSseR + wSseG + wSseB + wSseA,
    splitAxis,
  }
}

function getBinAxisValue(bin: ColorBin, axis: 0 | 1 | 2 | 3): number {
  switch (axis) {
    case 0:
      return bin.meanR
    case 1:
      return bin.meanG
    case 2:
      return bin.meanB
    case 3:
      return bin.meanA
  }
}

function splitQuantBox(
  bins: ColorBin[],
  box: QuantBox,
  isOpaque: boolean,
): [QuantBox, QuantBox] | null {
  const len = box.end - box.start
  if (len <= 1 || box.sse <= 0) return null

  const axis = box.splitAxis
  const slice = bins.slice(box.start, box.end)
  slice.sort((a, b) => getBinAxisValue(a, axis) - getBinAxisValue(b, axis))
  for (let i = 0; i < len; i += 1) {
    bins[box.start + i] = slice[i]
  }

  const totalW = box.count
  const totalR = box.sumR
  const totalG = box.sumG
  const totalB = box.sumB
  const totalA = box.sumA
  const wA = isOpaque ? 0 : WEIGHT_A

  let leftW = 0
  let leftR = 0
  let leftG = 0
  let leftB = 0
  let leftA = 0

  let bestIndex = box.start + 1
  let bestScore = -1

  for (let i = box.start; i < box.end - 1; i += 1) {
    const bin = bins[i]
    leftW += bin.count
    leftR += bin.sumR
    leftG += bin.sumG
    leftB += bin.sumB
    leftA += bin.sumA

    const rightW = totalW - leftW
    if (leftW <= 0 || rightW <= 0) continue

    const rightR = totalR - leftR
    const rightG = totalG - leftG
    const rightB = totalB - leftB
    const rightA = totalA - leftA

    // Maximizing ||S_L||^2 / W_L + ||S_R||^2 / W_R strictly minimizes SSE_L + SSE_R.
    const leftTerm =
      (WEIGHT_R * leftR * leftR +
        WEIGHT_G * leftG * leftG +
        WEIGHT_B * leftB * leftB +
        wA * leftA * leftA) /
      leftW
    const rightTerm =
      (WEIGHT_R * rightR * rightR +
        WEIGHT_G * rightG * rightG +
        WEIGHT_B * rightB * rightB +
        wA * rightA * rightA) /
      rightW
    const score = leftTerm + rightTerm

    if (score > bestScore) {
      bestScore = score
      bestIndex = i + 1
    }
  }

  if (bestIndex <= box.start || bestIndex >= box.end) {
    bestIndex = box.start + (len >> 1)
  }

  return [
    buildQuantBox(bins, box.start, bestIndex, isOpaque),
    buildQuantBox(bins, bestIndex, box.end, isOpaque),
  ]
}

function refinePaletteOnBins(
  bins: ColorBin[],
  centroids: PaletteEntry[],
  isOpaque: boolean,
  iterations: number,
): PaletteEntry[] {
  const k = centroids.length
  if (k <= 1 || bins.length <= k || iterations <= 0) return centroids

  const cR = new Float64Array(k)
  const cG = new Float64Array(k)
  const cB = new Float64Array(k)
  const cA = new Float64Array(k)
  for (let j = 0; j < k; j += 1) {
    cR[j] = centroids[j].r
    cG[j] = centroids[j].g
    cB[j] = centroids[j].b
    cA[j] = centroids[j].a
  }

  const accW = new Float64Array(k)
  const accR = new Float64Array(k)
  const accG = new Float64Array(k)
  const accB = new Float64Array(k)
  const accA = new Float64Array(k)

  for (let iter = 0; iter < iterations; iter += 1) {
    accW.fill(0)
    accR.fill(0)
    accG.fill(0)
    accB.fill(0)
    accA.fill(0)

    for (let i = 0; i < bins.length; i += 1) {
      const bin = bins[i]
      const r = bin.meanR
      const g = bin.meanG
      const b = bin.meanB
      const a = bin.meanA

      let bestIdx = 0
      let bestDist = Infinity
      if (isOpaque) {
        for (let j = 0; j < k; j += 1) {
          const dr = r - cR[j]
          const dg = g - cG[j]
          const db = b - cB[j]
          const d = WEIGHT_R * dr * dr + WEIGHT_G * dg * dg + WEIGHT_B * db * db
          if (d < bestDist) {
            bestDist = d
            bestIdx = j
          }
        }
      } else {
        for (let j = 0; j < k; j += 1) {
          const dr = r - cR[j]
          const dg = g - cG[j]
          const db = b - cB[j]
          const da = a - cA[j]
          const d = WEIGHT_R * dr * dr + WEIGHT_G * dg * dg + WEIGHT_B * db * db + WEIGHT_A * da * da
          if (d < bestDist) {
            bestDist = d
            bestIdx = j
          }
        }
      }

      accW[bestIdx] += bin.count
      accR[bestIdx] += bin.sumR
      accG[bestIdx] += bin.sumG
      accB[bestIdx] += bin.sumB
      accA[bestIdx] += bin.sumA
    }

    for (let j = 0; j < k; j += 1) {
      if (accW[j] > 0) {
        cR[j] = accR[j] / accW[j]
        cG[j] = accG[j] / accW[j]
        cB[j] = accB[j] / accW[j]
        cA[j] = isOpaque ? 255 : accA[j] / accW[j]
      }
    }
  }

  const refined: PaletteEntry[] = new Array(k)
  for (let j = 0; j < k; j += 1) {
    refined[j] = {
      r: clampByte(cR[j]),
      g: clampByte(cG[j]),
      b: clampByte(cB[j]),
      a: isOpaque ? 255 : clampByte(cA[j]),
    }
  }
  return refined
}

function quantizePalette(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  targetColors: number,
  isOpaque: boolean,
  hasTransparent: boolean,
): PaletteEntry[] {
  const pixelCount = width * height
  // Deterministic 2D grid subsampling when pixel count exceeds 262,144 so 2560x1440 stays < 40ms.
  let stepX = 1
  let stepY = 1
  if (pixelCount > MAX_QUANTIZE_SAMPLES) {
    const scale = Math.sqrt(pixelCount / MAX_QUANTIZE_SAMPLES)
    stepX = Math.max(1, Math.round(scale))
    stepY = Math.max(1, Math.ceil(pixelCount / (MAX_QUANTIZE_SAMPLES * stepX)))
  }

  const bucketCount = isOpaque ? 32768 : 65536
  const counts = new Uint32Array(bucketCount)
  const sumR = new Float64Array(bucketCount)
  const sumG = new Float64Array(bucketCount)
  const sumB = new Float64Array(bucketCount)
  const sumA = isOpaque ? null : new Float64Array(bucketCount)

  let sampledOpaqueCount = 0
  let pureWhiteCount = 0
  let pureBlackCount = 0

  for (let y = 0; y < height; y += stepY) {
    const rowBase = y * width * 4
    for (let x = 0; x < width; x += stepX) {
      const idx = rowBase + x * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      const a = data[idx + 3]

      if (a === 0) {
        continue
      }
      if (a === 255) {
        sampledOpaqueCount += 1
        if (r === 255 && g === 255 && b === 255) {
          pureWhiteCount += 1
        } else if (r === 0 && g === 0 && b === 0) {
          pureBlackCount += 1
        }
      }

      const key = isOpaque
        ? ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
        : ((r >> 4) << 12) | ((g >> 4) << 8) | ((b >> 4) << 4) | (a >> 4)
      counts[key] += 1
      sumR[key] += r
      sumG[key] += g
      sumB[key] += b
      if (sumA) sumA[key] += a
    }
  }

  const reserved: PaletteEntry[] = []
  if (hasTransparent) {
    reserved.push({ r: 0, g: 0, b: 0, a: 0 })
  }

  // Reserve exact pure white / pure black when prominent so solid borders and text never drift off-white/off-black.
  const extremeThreshold = Math.max(8, Math.floor(sampledOpaqueCount * 0.003))
  const reserveWhite = pureWhiteCount >= extremeThreshold && reserved.length < targetColors
  const reserveBlack = pureBlackCount >= extremeThreshold && reserved.length + (reserveWhite ? 1 : 0) < targetColors

  if (reserveWhite) {
    reserved.push({ r: 255, g: 255, b: 255, a: 255 })
    const whiteKey = isOpaque ? (31 << 10) | (31 << 5) | 31 : (15 << 12) | (15 << 8) | (15 << 4) | 15
    if (counts[whiteKey] >= pureWhiteCount) {
      counts[whiteKey] -= pureWhiteCount
      sumR[whiteKey] -= pureWhiteCount * 255
      sumG[whiteKey] -= pureWhiteCount * 255
      sumB[whiteKey] -= pureWhiteCount * 255
      if (sumA) sumA[whiteKey] -= pureWhiteCount * 255
    }
  }

  if (reserveBlack) {
    reserved.push({ r: 0, g: 0, b: 0, a: 255 })
    const blackKey = isOpaque ? 0 : 15
    if (counts[blackKey] >= pureBlackCount) {
      counts[blackKey] -= pureBlackCount
      if (sumA) sumA[blackKey] -= pureBlackCount * 255
    }
  }

  const bins: ColorBin[] = []
  for (let key = 0; key < bucketCount; key += 1) {
    const c = counts[key]
    if (c === 0) continue
    const sR = sumR[key]
    const sG = sumG[key]
    const sB = sumB[key]
    const sA = sumA ? sumA[key] : c * 255
    bins.push({
      count: c,
      sumR: sR,
      sumG: sG,
      sumB: sB,
      sumA: sA,
      meanR: sR / c,
      meanG: sG / c,
      meanB: sB / c,
      meanA: sA / c,
    })
  }

  const availableSlots = Math.max(0, targetColors - reserved.length)
  let quantized: PaletteEntry[] = []

  if (availableSlots > 0 && bins.length > 0) {
    if (bins.length <= availableSlots) {
      quantized = bins.map((bin) => ({
        r: clampByte(bin.meanR),
        g: clampByte(bin.meanG),
        b: clampByte(bin.meanB),
        a: isOpaque ? 255 : clampByte(bin.meanA),
      }))
    } else {
      const boxes: QuantBox[] = [buildQuantBox(bins, 0, bins.length, isOpaque)]
      while (boxes.length < availableSlots) {
        let bestBoxIndex = -1
        let maxSse = 0
        for (let i = 0; i < boxes.length; i += 1) {
          const candidate = boxes[i]
          if (candidate.end - candidate.start > 1 && candidate.sse > maxSse) {
            maxSse = candidate.sse
            bestBoxIndex = i
          }
        }
        if (bestBoxIndex < 0) break

        const splitResult = splitQuantBox(bins, boxes[bestBoxIndex], isOpaque)
        if (!splitResult) break
        boxes[bestBoxIndex] = splitResult[0]
        boxes.push(splitResult[1])
      }

      quantized = boxes.map((box) => ({
        r: clampByte(box.sumR / box.count),
        g: clampByte(box.sumG / box.count),
        b: clampByte(box.sumB / box.count),
        a: isOpaque ? 255 : clampByte(box.sumA / box.count),
      }))

      // 1-2 fast Lloyd refinement passes on the compact bin histogram improve visual fidelity with minimal CPU cost.
      const refineIters = bins.length <= 6144 ? 2 : bins.length <= 16384 ? 1 : 0
      if (refineIters > 0) {
        quantized = refinePaletteOnBins(bins, quantized, isOpaque, refineIters)
      }
    }
  }

  const combined = deduplicatePalette([...reserved, ...quantized])
  if (combined.length === 0) {
    combined.push({ r: 0, g: 0, b: 0, a: isOpaque ? 255 : 0 })
  }
  return sortPaletteEntries(combined).slice(0, targetColors)
}

// ============================================================================
// Fast Quantized Palette Lookup + Protected Floyd-Steinberg Dithering
// ============================================================================

interface PaletteLookup {
  palR: Uint8Array
  palG: Uint8Array
  palB: Uint8Array
  palA: Uint8Array
  transparentIdx: number
  whiteIdx: number
  blackIdx: number
  findNearest(r: number, g: number, b: number, a: number): number
}

function createPaletteLookup(palette: ReadonlyArray<PaletteEntry>, isOpaque: boolean): PaletteLookup {
  const n = palette.length
  const palR = new Uint8Array(n)
  const palG = new Uint8Array(n)
  const palB = new Uint8Array(n)
  const palA = new Uint8Array(n)

  let transparentIdx = -1
  let whiteIdx = -1
  let blackIdx = -1

  for (let i = 0; i < n; i += 1) {
    const entry = palette[i]
    palR[i] = entry.r
    palG[i] = entry.g
    palB[i] = entry.b
    palA[i] = entry.a
    if (transparentIdx < 0 && entry.a === 0) transparentIdx = i
    if (whiteIdx < 0 && entry.r === 255 && entry.g === 255 && entry.b === 255 && entry.a === 255) {
      whiteIdx = i
    }
    if (blackIdx < 0 && entry.r === 0 && entry.g === 0 && entry.b === 0 && entry.a === 255) {
      blackIdx = i
    }
  }

  // 6-6-6 RGB lookup cache for opaque colors (262,144 entries = 512KB); (63<<2)|(63>>4) === 255 and 0 === 0.
  const opaqueCache = new Int16Array(262144)
  opaqueCache.fill(-1)

  // 4-4-4-4 RGBA lookup cache for semi-transparent colors (65,536 entries = 128KB).
  const alphaCache = isOpaque ? null : new Int16Array(65536)
  if (alphaCache) alphaCache.fill(-1)

  function searchOpaque(r: number, g: number, b: number): number {
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < n; i += 1) {
      const dr = r - palR[i]
      const dg = g - palG[i]
      const db = b - palB[i]
      const da = isOpaque ? 0 : 255 - palA[i]
      const dist = WEIGHT_R * dr * dr + WEIGHT_G * dg * dg + WEIGHT_B * db * db + WEIGHT_A * da * da
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
        if (dist === 0) break
      }
    }
    return bestIdx
  }

  function searchAlpha(r: number, g: number, b: number, a: number): number {
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < n; i += 1) {
      const dr = r - palR[i]
      const dg = g - palG[i]
      const db = b - palB[i]
      const da = a - palA[i]
      const dist = WEIGHT_R * dr * dr + WEIGHT_G * dg * dg + WEIGHT_B * db * db + WEIGHT_A * da * da
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
        if (dist === 0) break
      }
    }
    return bestIdx
  }

  function findNearest(r: number, g: number, b: number, a: number): number {
    if (!isOpaque && a === 0 && transparentIdx >= 0) {
      return transparentIdx
    }
    if (isOpaque || a === 255) {
      if (whiteIdx >= 0 && r === 255 && g === 255 && b === 255) return whiteIdx
      if (blackIdx >= 0 && r === 0 && g === 0 && b === 0) return blackIdx
      const r6 = r >> 2
      const g6 = g >> 2
      const b6 = b >> 2
      const key = (r6 << 12) | (g6 << 6) | b6
      const cached = opaqueCache[key]
      if (cached >= 0) return cached
      const repR = (r6 << 2) | (r6 >> 4)
      const repG = (g6 << 2) | (g6 >> 4)
      const repB = (b6 << 2) | (b6 >> 4)
      const found = searchOpaque(repR, repG, repB)
      opaqueCache[key] = found
      return found
    }

    const r4 = r >> 4
    const g4 = g >> 4
    const b4 = b >> 4
    const a4 = a >> 4
    const key = (r4 << 12) | (g4 << 8) | (b4 << 4) | a4
    const cached = alphaCache![key]
    if (cached >= 0) return cached
    const repR = (r4 << 4) | r4
    const repG = (g4 << 4) | g4
    const repB = (b4 << 4) | b4
    const repA = (a4 << 4) | a4
    const found = searchAlpha(repR, repG, repB, repA)
    alphaCache![key] = found
    return found
  }

  return {
    palR,
    palG,
    palB,
    palA,
    transparentIdx,
    whiteIdx,
    blackIdx,
    findNearest,
  }
}

function clampError(err: number): number {
  if (err > 32) return 32
  if (err < -32) return -32
  return err
}

function defaultDitherStrength(quality: number): number {
  const clamped = Math.max(0.05, Math.min(LOSSLESS_QUALITY_THRESHOLD, quality))
  const t = (clamped - 0.05) / (LOSSLESS_QUALITY_THRESHOLD - 0.05)
  return 0.45 + 0.3 * t
}

async function mapPixelsToPalette(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  palette: ReadonlyArray<PaletteEntry>,
  isOpaque: boolean,
  ditherStrength: number,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  const lookup = createPaletteLookup(palette, isOpaque)
  const { palR, palG, palB, palA } = lookup
  const indices = new Uint8Array(width * height)
  const shouldYield = width * height > LARGE_IMAGE_PIXEL_THRESHOLD

  if (ditherStrength <= 0) {
    for (let y = 0; y < height; y += 1) {
      if (shouldYield && y > 0 && y % YIELD_ROW_INTERVAL === 0) {
        await yieldToMain(signal)
      }
      const rowPixelOffset = y * width
      const rowByteOffset = rowPixelOffset * 4
      for (let x = 0; x < width; x += 1) {
        const p = rowByteOffset + x * 4
        indices[rowPixelOffset + x] = lookup.findNearest(data[p], data[p + 1], data[p + 2], data[p + 3])
      }
    }
    return indices
  }

  const rowStride = width * 4
  let errCurR = new Float32Array(width + 2)
  let errCurG = new Float32Array(width + 2)
  let errCurB = new Float32Array(width + 2)
  let errCurA = isOpaque ? null : new Float32Array(width + 2)

  let errNextR = new Float32Array(width + 2)
  let errNextG = new Float32Array(width + 2)
  let errNextB = new Float32Array(width + 2)
  let errNextA = isOpaque ? null : new Float32Array(width + 2)

  const wRight = (7 / 16) * ditherStrength
  const wDownLeft = (3 / 16) * ditherStrength
  const wDown = (5 / 16) * ditherStrength
  const wDownRight = (1 / 16) * ditherStrength

  for (let y = 0; y < height; y += 1) {
    if (shouldYield && y > 0 && y % YIELD_ROW_INTERVAL === 0) {
      await yieldToMain(signal)
    }

    errNextR.fill(0)
    errNextG.fill(0)
    errNextB.fill(0)
    if (errNextA) errNextA.fill(0)

    const rowPixelOffset = y * width
    const rowByteOffset = rowPixelOffset * 4
    const hasUp = y > 0
    const hasDown = y < height - 1

    for (let x = 0; x < width; x += 1) {
      const p = rowByteOffset + x * 4
      const r0 = data[p]
      const g0 = data[p + 1]
      const b0 = data[p + 2]
      const a0 = data[p + 3]

      // Keep fully transparent pixels untouched so alpha=0 regions never receive color bleed.
      if (!isOpaque && a0 === 0 && lookup.transparentIdx >= 0) {
        indices[rowPixelOffset + x] = lookup.transparentIdx
        continue
      }

      // Measure immediate 4-neighbor gradient on the original image to protect flat uniform regions.
      let maxNeighborDiff = 0
      let uniformNeighbors = 0
      let totalNeighbors = 0

      if (x > 0) {
        const q = p - 4
        const d = Math.max(
          Math.abs(r0 - data[q]),
          Math.abs(g0 - data[q + 1]),
          Math.abs(b0 - data[q + 2]),
          isOpaque ? 0 : Math.abs(a0 - data[q + 3]),
        )
        if (d > maxNeighborDiff) maxNeighborDiff = d
        if (d <= 1) uniformNeighbors += 1
        totalNeighbors += 1
      }
      if (x < width - 1) {
        const q = p + 4
        const d = Math.max(
          Math.abs(r0 - data[q]),
          Math.abs(g0 - data[q + 1]),
          Math.abs(b0 - data[q + 2]),
          isOpaque ? 0 : Math.abs(a0 - data[q + 3]),
        )
        if (d > maxNeighborDiff) maxNeighborDiff = d
        if (d <= 1) uniformNeighbors += 1
        totalNeighbors += 1
      }
      if (hasUp) {
        const q = p - rowStride
        const d = Math.max(
          Math.abs(r0 - data[q]),
          Math.abs(g0 - data[q + 1]),
          Math.abs(b0 - data[q + 2]),
          isOpaque ? 0 : Math.abs(a0 - data[q + 3]),
        )
        if (d > maxNeighborDiff) maxNeighborDiff = d
        if (d <= 1) uniformNeighbors += 1
        totalNeighbors += 1
      }
      if (hasDown) {
        const q = p + rowStride
        const d = Math.max(
          Math.abs(r0 - data[q]),
          Math.abs(g0 - data[q + 1]),
          Math.abs(b0 - data[q + 2]),
          isOpaque ? 0 : Math.abs(a0 - data[q + 3]),
        )
        if (d > maxNeighborDiff) maxNeighborDiff = d
        if (d <= 1) uniformNeighbors += 1
        totalNeighbors += 1
      }

      // Suppress error diffusion on strictly flat uniform pixels (zero speckles on solid backgrounds).
      const isFlatInterior = totalNeighbors > 0 && maxNeighborDiff === 0
      if (isFlatInterior) {
        indices[rowPixelOffset + x] = lookup.findNearest(r0, g0, b0, a0)
        continue
      }

      // Also guard solid border edge pixels that already have an exact palette match (e.g. pure white borders touching a photo).
      if (maxNeighborDiff > 16 && uniformNeighbors >= 2) {
        const directIdx = lookup.findNearest(r0, g0, b0, a0)
        if (
          palR[directIdx] === r0 &&
          palG[directIdx] === g0 &&
          palB[directIdx] === b0 &&
          (isOpaque || palA[directIdx] === a0)
        ) {
          indices[rowPixelOffset + x] = directIdx
          continue
        }
      }

      const ex = x + 1
      const tr = clampByte(r0 + clampError(errCurR[ex]))
      const tg = clampByte(g0 + clampError(errCurG[ex]))
      const tb = clampByte(b0 + clampError(errCurB[ex]))
      const ta = isOpaque ? 255 : clampByte(a0 + clampError(errCurA![ex]))

      const bestIdx = lookup.findNearest(tr, tg, tb, ta)
      indices[rowPixelOffset + x] = bestIdx

      const eR = clampError(tr - palR[bestIdx])
      const eG = clampError(tg - palG[bestIdx])
      const eB = clampError(tb - palB[bestIdx])
      const eA = isOpaque ? 0 : clampError(ta - palA[bestIdx])

      errCurR[ex + 1] += eR * wRight
      errCurG[ex + 1] += eG * wRight
      errCurB[ex + 1] += eB * wRight

      errNextR[ex - 1] += eR * wDownLeft
      errNextG[ex - 1] += eG * wDownLeft
      errNextB[ex - 1] += eB * wDownLeft

      errNextR[ex] += eR * wDown
      errNextG[ex] += eG * wDown
      errNextB[ex] += eB * wDown

      errNextR[ex + 1] += eR * wDownRight
      errNextG[ex + 1] += eG * wDownRight
      errNextB[ex + 1] += eB * wDownRight

      if (!isOpaque && errCurA && errNextA) {
        errCurA[ex + 1] += eA * wRight
        errNextA[ex - 1] += eA * wDownLeft
        errNextA[ex] += eA * wDown
        errNextA[ex + 1] += eA * wDownRight
      }
    }

    const tmpR = errCurR
    errCurR = errNextR
    errNextR = tmpR

    const tmpG = errCurG
    errCurG = errNextG
    errNextG = tmpG

    const tmpB = errCurB
    errCurB = errNextB
    errNextB = tmpB

    if (!isOpaque && errCurA && errNextA) {
      const tmpA = errCurA
      errCurA = errNextA
      errNextA = tmpA
    }
  }

  return indices
}

// ============================================================================
// PNG Assembly Helpers (Indexed / RGB / RGBA)
// ============================================================================

function buildIhdrData(
  width: number,
  height: number,
  bitDepth: 4 | 8,
  colorType: 2 | 3 | 6,
): Uint8Array<ArrayBuffer> {
  const ihdr = new Uint8Array(13)
  writeUint32BE(ihdr, 0, width)
  writeUint32BE(ihdr, 4, height)
  ihdr[8] = bitDepth
  ihdr[9] = colorType
  ihdr[10] = 0 // compression method: deflate
  ihdr[11] = 0 // filter method: adaptive
  ihdr[12] = 0 // interlace method: none
  return ihdr
}

async function encodeIndexedPngBytes(
  width: number,
  height: number,
  palette: ReadonlyArray<PaletteEntry>,
  indices: Uint8Array,
  isOpaque: boolean,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  const bitDepth: 4 | 8 = palette.length <= 16 ? 4 : 8
  const rowBytes = bitDepth === 4 ? (width + 1) >> 1 : width

  const filtered = await filterScanlinesAdaptive(
    width,
    height,
    rowBytes,
    1,
    (y, targetRow) => {
      const rowOffset = y * width
      if (bitDepth === 8) {
        targetRow.set(indices.subarray(rowOffset, rowOffset + width))
      } else {
        for (let x = 0; x < width; x += 2) {
          const hi = indices[rowOffset + x] & 0x0f
          const lo = x + 1 < width ? indices[rowOffset + x + 1] & 0x0f : 0
          targetRow[x >> 1] = (hi << 4) | lo
        }
      }
    },
    signal,
  )

  throwIfAborted(signal)
  const idatPayload = await compressZlib(filtered)
  throwIfAborted(signal)

  const plteData = new Uint8Array(palette.length * 3)
  let lastTranslucentIndex = -1
  for (let i = 0; i < palette.length; i += 1) {
    plteData[i * 3] = palette[i].r
    plteData[i * 3 + 1] = palette[i].g
    plteData[i * 3 + 2] = palette[i].b
    if (palette[i].a < 255) {
      lastTranslucentIndex = i
    }
  }

  const chunks: Uint8Array[] = [
    buildPngChunk('IHDR', buildIhdrData(width, height, bitDepth, 3)),
    buildPngChunk('PLTE', plteData),
  ]

  if (!isOpaque && lastTranslucentIndex >= 0) {
    const trnsData = new Uint8Array(lastTranslucentIndex + 1)
    for (let i = 0; i <= lastTranslucentIndex; i += 1) {
      trnsData[i] = palette[i].a
    }
    chunks.push(buildPngChunk('tRNS', trnsData))
  }

  chunks.push(buildPngChunk('IDAT', idatPayload))
  chunks.push(buildPngChunk('IEND', new Uint8Array(0)))
  return assemblePngFile(chunks)
}

async function encodeTruecolorPngBytes(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  isOpaque: boolean,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  const bpp = isOpaque ? 3 : 4
  const rowBytes = width * bpp
  const colorType: 2 | 6 = isOpaque ? 2 : 6

  const filtered = await filterScanlinesAdaptive(
    width,
    height,
    rowBytes,
    bpp,
    (y, targetRow) => {
      const srcRowStart = y * width * 4
      if (isOpaque) {
        let dst = 0
        for (let x = 0; x < width; x += 1) {
          const src = srcRowStart + x * 4
          targetRow[dst] = data[src]
          targetRow[dst + 1] = data[src + 1]
          targetRow[dst + 2] = data[src + 2]
          dst += 3
        }
      } else {
        targetRow.set(data.subarray(srcRowStart, srcRowStart + rowBytes))
      }
    },
    signal,
  )

  throwIfAborted(signal)
  const idatPayload = await compressZlib(filtered)
  throwIfAborted(signal)

  return assemblePngFile([
    buildPngChunk('IHDR', buildIhdrData(width, height, 8, colorType)),
    buildPngChunk('IDAT', idatPayload),
    buildPngChunk('IEND', new Uint8Array(0)),
  ])
}

async function encodeLosslessIndexedFromScan(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  uniqueColorMap: Map<number, number>,
  isOpaque: boolean,
  signal?: AbortSignal,
): Promise<PngEncodeResult> {
  const rawEntries: PaletteEntry[] = []
  for (const key of uniqueColorMap.keys()) {
    rawEntries.push({
      r: (key >>> 24) & 0xff,
      g: (key >>> 16) & 0xff,
      b: (key >>> 8) & 0xff,
      a: key & 0xff,
    })
  }
  const palette = sortPaletteEntries(rawEntries)
  const keyToSortedIndex = new Map<number, number>()
  for (let i = 0; i < palette.length; i += 1) {
    const p = palette[i]
    keyToSortedIndex.set(packRgbaKey(p.r, p.g, p.b, p.a), i)
  }

  const pixelCount = width * height
  const indices = new Uint8Array(pixelCount)
  const shouldYield = pixelCount > LARGE_IMAGE_PIXEL_THRESHOLD

  for (let y = 0; y < height; y += 1) {
    if (shouldYield && y > 0 && y % YIELD_ROW_INTERVAL === 0) {
      await yieldToMain(signal)
    }
    const rowPixelOffset = y * width
    const rowByteOffset = rowPixelOffset * 4
    for (let x = 0; x < width; x += 1) {
      const p = rowByteOffset + x * 4
      const key = packRgbaKey(data[p], data[p + 1], data[p + 2], data[p + 3])
      indices[rowPixelOffset + x] = keyToSortedIndex.get(key) ?? 0
    }
  }

  const bytes = await encodeIndexedPngBytes(width, height, palette, indices, isOpaque, signal)
  return {
    blob: new Blob([bytes], { type: 'image/png' }),
    bytes,
    mode: 'lossless-indexed',
    colorCount: palette.length,
    strippedAlpha: isOpaque,
  }
}

// ============================================================================
// Main Public Encoder Entry Point
// ============================================================================

/**
 * Encode RGBA ImageData into an optimized standards-compliant PNG.
 * - `quality === undefined || quality >= 0.995`: strictly lossless (indexed <= 256 colors, 24-bit RGB if opaque, or 32-bit RGBA).
 * - `quality < 0.995`: TinyPNG-style lossy palette-quantized indexed PNG with protected Floyd-Steinberg dithering and adaptive scanline filtering.
 */
export async function encodeOptimizedPng(
  imageData: ImageDataLike,
  options?: PngEncodeOptions,
): Promise<PngEncodeResult> {
  const signal = options?.signal
  throwIfAborted(signal)

  const { width, height } = assertValidImageData(imageData)
  const data = imageData.data
  const pixelCount = width * height

  const { isOpaque, hasTransparent, uniqueColorMap } = scanImagePixels(data, pixelCount)
  throwIfAborted(signal)

  const isLosslessRequested =
    options?.quality === undefined ||
    !Number.isFinite(options.quality) ||
    options.quality >= LOSSLESS_QUALITY_THRESHOLD

  if (isLosslessRequested) {
    if (uniqueColorMap !== null) {
      return encodeLosslessIndexedFromScan(data, width, height, uniqueColorMap, isOpaque, signal)
    }

    const bytes = await encodeTruecolorPngBytes(data, width, height, isOpaque, signal)
    return {
      blob: new Blob([bytes], { type: 'image/png' }),
      bytes,
      mode: isOpaque ? 'lossless-rgb' : 'lossless-rgba',
      strippedAlpha: isOpaque,
    }
  }

  const clampedQuality = Math.max(0.05, Math.min(1, options.quality!))
  const rawTargetColors =
    options.maxColors !== undefined && Number.isFinite(options.maxColors)
      ? Math.round(options.maxColors)
      : qualityToPngColorCount(clampedQuality)
  const targetColors = Math.max(16, Math.min(256, rawTargetColors))

  // Zero-loss shortcut when image already fits within target palette count.
  if (uniqueColorMap !== null && uniqueColorMap.size <= targetColors) {
    return encodeLosslessIndexedFromScan(data, width, height, uniqueColorMap, isOpaque, signal)
  }

  const palette = quantizePalette(data, width, height, targetColors, isOpaque, hasTransparent)
  if (pixelCount > LARGE_IMAGE_PIXEL_THRESHOLD) {
    await yieldToMain(signal)
  } else {
    throwIfAborted(signal)
  }

  const ditherStrength =
    options.dither !== undefined && Number.isFinite(options.dither)
      ? Math.max(0, Math.min(1, options.dither))
      : defaultDitherStrength(clampedQuality)

  const indices = await mapPixelsToPalette(
    data,
    width,
    height,
    palette,
    isOpaque,
    ditherStrength,
    signal,
  )

  const bytes = await encodeIndexedPngBytes(width, height, palette, indices, isOpaque, signal)
  return {
    blob: new Blob([bytes], { type: 'image/png' }),
    bytes,
    mode: 'lossy-indexed',
    colorCount: palette.length,
    strippedAlpha: isOpaque,
  }
}
