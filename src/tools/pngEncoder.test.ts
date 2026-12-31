import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  encodeOptimizedPng,
  qualityToPngColorCount,
  stripPngMetadataChunks,
} from './pngEncoder'
import type { ImageDataLike } from './types'

// ============================================================================
// Independent PNG Parser / Decoder & Chunk Injector Helpers for Verification
// ============================================================================

const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array, start = 0, end = bytes.byteLength): number {
  let c = 0xffffffff
  for (let i = start; i < end; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function u32be(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) | (buf[offset + 1] << 16) | (buf[offset + 2] << 8) | buf[offset + 3]) >>>
    0
  )
}

interface ParsedChunk {
  type: string
  data: Uint8Array
  crcValid: boolean
}

function parsePngChunks(bytes: Uint8Array): ParsedChunk[] {
  expect(bytes.byteLength).toBeGreaterThanOrEqual(8)
  for (let i = 0; i < 8; i += 1) {
    expect(bytes[i]).toBe(PNG_SIG[i])
  }
  const chunks: ParsedChunk[] = []
  let offset = 8
  while (offset < bytes.byteLength) {
    const length = u32be(bytes, offset)
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    )
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    const storedCrc = u32be(bytes, offset + 8 + length)
    const computedCrc = crc32(bytes, offset + 4, offset + 8 + length)
    chunks.push({ type, data, crcValid: storedCrc === computedCrc })
    offset += 12 + length
  }
  expect(offset).toBe(bytes.byteLength)
  return chunks
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

interface DecodedPng {
  width: number
  height: number
  bitDepth: number
  colorType: number
  rgba: Uint8ClampedArray
  chunks: ParsedChunk[]
}

function decodePng(bytes: Uint8Array): DecodedPng {
  const chunks = parsePngChunks(bytes)
  for (const ch of chunks) {
    expect(ch.crcValid).toBe(true)
  }

  const ihdr = chunks.find((c) => c.type === 'IHDR')
  expect(ihdr).toBeDefined()
  const width = u32be(ihdr!.data, 0)
  const height = u32be(ihdr!.data, 4)
  const bitDepth = ihdr!.data[8]
  const colorType = ihdr!.data[9]

  const plte = chunks.find((c) => c.type === 'PLTE')?.data
  const trns = chunks.find((c) => c.type === 'tRNS')?.data
  const idatParts = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data)
  const totalIdat = idatParts.reduce((s, p) => s + p.byteLength, 0)
  const idat = new Uint8Array(totalIdat)
  let off = 0
  for (const part of idatParts) {
    idat.set(part, off)
    off += part.byteLength
  }

  const raw = new Uint8Array(inflateSync(idat))
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1
  const rowBytes =
    colorType === 3 && bitDepth === 4
      ? (width + 1) >> 1
      : colorType === 3
        ? width
        : width * bpp

  expect(raw.byteLength).toBe(height * (rowBytes + 1))

  const recon = new Uint8Array(height * rowBytes)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (rowBytes + 1)]
    const srcStart = y * (rowBytes + 1) + 1
    const dstStart = y * rowBytes
    const prevStart = (y - 1) * rowBytes

    for (let i = 0; i < rowBytes; i += 1) {
      const x = raw[srcStart + i]
      const a = i >= bpp ? recon[dstStart + i - bpp] : 0
      const b = y > 0 ? recon[prevStart + i] : 0
      const c = y > 0 && i >= bpp ? recon[prevStart + i - bpp] : 0

      let val: number
      switch (filter) {
        case 0:
          val = x
          break
        case 1:
          val = (x + a) & 0xff
          break
        case 2:
          val = (x + b) & 0xff
          break
        case 3:
          val = (x + ((a + b) >> 1)) & 0xff
          break
        case 4:
          val = (x + paeth(a, b, c)) & 0xff
          break
        default:
          throw new Error(`Unexpected PNG filter byte: ${filter}`)
      }
      recon[dstStart + i] = val
    }
  }

  const rgba = new Uint8ClampedArray(width * height * 4)
  if (colorType === 6) {
    rgba.set(recon)
  } else if (colorType === 2) {
    for (let i = 0, j = 0; i < width * height; i += 1, j += 3) {
      rgba[i * 4] = recon[j]
      rgba[i * 4 + 1] = recon[j + 1]
      rgba[i * 4 + 2] = recon[j + 2]
      rgba[i * 4 + 3] = 255
    }
  } else if (colorType === 3) {
    expect(plte).toBeDefined()
    for (let y = 0; y < height; y += 1) {
      const rowOffset = y * rowBytes
      for (let x = 0; x < width; x += 1) {
        const idx =
          bitDepth === 4
            ? (x & 1) === 0
              ? recon[rowOffset + (x >> 1)] >>> 4
              : recon[rowOffset + (x >> 1)] & 0x0f
            : recon[rowOffset + x]
        const p = (y * width + x) * 4
        rgba[p] = plte![idx * 3]
        rgba[p + 1] = plte![idx * 3 + 1]
        rgba[p + 2] = plte![idx * 3 + 2]
        rgba[p + 3] = trns && idx < trns.byteLength ? trns[idx] : 255
      }
    }
  } else {
    throw new Error(`Unsupported colorType in test decoder: ${colorType}`)
  }

  return { width, height, bitDepth, colorType, rgba, chunks }
}

function makeChunk(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + payload.byteLength)
  const view = new DataView(out.buffer)
  view.setUint32(0, payload.byteLength, false)
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i)
  out.set(payload, 8)
  view.setUint32(8 + payload.byteLength, crc32(out, 4, 8 + payload.byteLength), false)
  return out
}

function injectChunksAfterIhdr(pngBytes: Uint8Array, extraChunks: Uint8Array[]): Uint8Array {
  const ihdrLen = u32be(pngBytes, 8)
  const splitAt = 8 + 12 + ihdrLen
  const extraSize = extraChunks.reduce((s, c) => s + c.byteLength, 0)
  const out = new Uint8Array(pngBytes.byteLength + extraSize)
  out.set(pngBytes.subarray(0, splitAt), 0)
  let offset = splitAt
  for (const chunk of extraChunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  out.set(pngBytes.subarray(splitAt), offset)
  return out
}

function makePhotoGradient(width: number, height: number, withAlpha = false): ImageDataLike {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4
      const fx = x / Math.max(1, width - 1)
      const fy = y / Math.max(1, height - 1)
      const wave = Math.sin(x * 0.17) * Math.cos(y * 0.13) * 28
      data[i] = Math.max(0, Math.min(255, Math.round(fx * 220 + wave + 20)))
      data[i + 1] = Math.max(0, Math.min(255, Math.round(fy * 210 - wave * 0.6 + 25)))
      data[i + 2] = Math.max(0, Math.min(255, Math.round((1 - fx * 0.5) * 190 + fy * 50)))
      if (withAlpha) {
        if (x < 8 && y < 8) {
          data[i + 3] = 0
        } else if (x < 24) {
          data[i + 3] = Math.round((x / 24) * 255)
        } else {
          data[i + 3] = 255
        }
      } else {
        data[i + 3] = 255
      }
    }
  }
  return { width, height, data }
}

function computeMeanAbsError(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0
  for (let i = 0; i < a.length; i += 1) {
    sum += Math.abs(a[i] - b[i])
  }
  return sum / a.length
}

// ============================================================================
// Tests
// ============================================================================

describe('qualityToPngColorCount', () => {
  it('maps anchor qualities cleanly and stays monotonically non-decreasing in [16, 256]', () => {
    expect(qualityToPngColorCount(0.05)).toBe(16)
    expect(qualityToPngColorCount(0.12)).toBe(16)
    expect(qualityToPngColorCount(0.25)).toBe(32)
    expect(qualityToPngColorCount(0.4)).toBe(64)
    expect(qualityToPngColorCount(0.6)).toBe(128)
    expect(qualityToPngColorCount(0.7)).toBe(192)
    expect(qualityToPngColorCount(0.8)).toBe(256)
    expect(qualityToPngColorCount(0.95)).toBe(256)
    expect(qualityToPngColorCount(Number.NaN)).toBe(256)

    let prev = 0
    for (let step = 1; step <= 100; step += 1) {
      const q = step / 100
      const count = qualityToPngColorCount(q)
      expect(Number.isInteger(count)).toBe(true)
      expect(count).toBeGreaterThanOrEqual(16)
      expect(count).toBeLessThanOrEqual(256)
      expect(count).toBeGreaterThanOrEqual(prev)
      prev = count
    }
  })
})

describe('encodeOptimizedPng — lossless modes', () => {
  it('encodes opaque >256-color images as lossless 24-bit RGB (colorType=2) with pixel-exact round-trip', async () => {
    const img = makePhotoGradient(96, 64, false)
    const res = await encodeOptimizedPng(img)

    expect(res.mode).toBe('lossless-rgb')
    expect(res.strippedAlpha).toBe(true)
    expect(res.colorCount).toBeUndefined()
    expect(res.blob.type).toBe('image/png')
    expect(res.blob.size).toBe(res.bytes.byteLength)

    const decoded = decodePng(res.bytes)
    expect(decoded.width).toBe(96)
    expect(decoded.height).toBe(64)
    expect(decoded.bitDepth).toBe(8)
    expect(decoded.colorType).toBe(2)
    expect(decoded.rgba).toEqual(img.data)
  })

  it('encodes translucent >256-color images as lossless 32-bit RGBA (colorType=6) with pixel-exact round-trip', async () => {
    const img = makePhotoGradient(80, 60, true)
    const res = await encodeOptimizedPng(img, { quality: 1 })

    expect(res.mode).toBe('lossless-rgba')
    expect(res.strippedAlpha).toBe(false)
    expect(res.colorCount).toBeUndefined()

    const decoded = decodePng(res.bytes)
    expect(decoded.colorType).toBe(6)
    expect(decoded.bitDepth).toBe(8)
    expect(decoded.rgba).toEqual(img.data)
  })

  it('encodes <=16-color images as lossless 4-bit indexed PNG even on odd widths', async () => {
    const width = 17
    const height = 13
    const palette: Array<[number, number, number, number]> = [
      [255, 255, 255, 255],
      [20, 30, 40, 255],
      [249, 115, 22, 255],
      [16, 185, 129, 255],
      [59, 130, 246, 255],
      [239, 68, 68, 255],
    ]
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const c = palette[(x + y * 2) % palette.length]
        const p = (y * width + x) * 4
        data[p] = c[0]
        data[p + 1] = c[1]
        data[p + 2] = c[2]
        data[p + 3] = c[3]
      }
    }

    const res = await encodeOptimizedPng({ width, height, data })
    expect(res.mode).toBe('lossless-indexed')
    expect(res.colorCount).toBe(6)
    expect(res.strippedAlpha).toBe(true)

    const decoded = decodePng(res.bytes)
    expect(decoded.colorType).toBe(3)
    expect(decoded.bitDepth).toBe(4)
    expect(decoded.chunks.some((c) => c.type === 'tRNS')).toBe(false)
    expect(decoded.rgba).toEqual(data)
  })

  it('encodes translucent <=256-color images as lossless 8-bit indexed PNG with tRNS', async () => {
    const width = 40
    const height = 20
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = (y * width + x) * 4
        const idx = x % 30
        data[p] = idx * 8
        data[p + 1] = (29 - idx) * 8
        data[p + 2] = 128
        data[p + 3] = idx === 0 ? 0 : idx < 5 ? idx * 45 : 255
      }
    }

    const res = await encodeOptimizedPng({ width, height, data }, { quality: 0.995 })
    expect(res.mode).toBe('lossless-indexed')
    expect(res.colorCount).toBe(30)
    expect(res.strippedAlpha).toBe(false)

    const decoded = decodePng(res.bytes)
    expect(decoded.colorType).toBe(3)
    expect(decoded.bitDepth).toBe(8)
    expect(decoded.chunks.some((c) => c.type === 'tRNS')).toBe(true)
    expect(decoded.rgba).toEqual(data)
  })
})

describe('encodeOptimizedPng — lossy indexed quantization & protected dithering', () => {
  it('compresses rich photographic images sharply vs lossless while staying visually faithful', async () => {
    const img = makePhotoGradient(180, 120, false)
    const lossless = await encodeOptimizedPng(img, { quality: 1 })
    const lossyHigh = await encodeOptimizedPng(img, { quality: 0.8 })
    const lossyLow = await encodeOptimizedPng(img, { quality: 0.3 })

    expect(lossless.mode).toBe('lossless-rgb')
    expect(lossyHigh.mode).toBe('lossy-indexed')
    expect(lossyLow.mode).toBe('lossy-indexed')
    expect(lossyHigh.strippedAlpha).toBe(true)
    expect(lossyHigh.colorCount).toBeLessThanOrEqual(256)
    expect(lossyLow.colorCount).toBeLessThanOrEqual(45)

    // Lossy indexed PNG should be significantly smaller than lossless RGB on continuous gradients
    expect(lossyHigh.bytes.byteLength).toBeLessThan(lossless.bytes.byteLength * 0.75)
    expect(lossyLow.bytes.byteLength).toBeLessThan(lossyHigh.bytes.byteLength)

    const decodedHigh = decodePng(lossyHigh.bytes)
    expect(decodedHigh.colorType).toBe(3)
    expect(decodedHigh.bitDepth).toBe(8)
    const mae = computeMeanAbsError(img.data, decodedHigh.rgba)
    expect(mae).toBeLessThan(6)
  })

  it('uses 4-bit depth when lossy palette is capped at 16 colors', async () => {
    const img = makePhotoGradient(64, 48, false)
    const res = await encodeOptimizedPng(img, { quality: 0.12 })
    expect(res.mode).toBe('lossy-indexed')
    expect(res.colorCount).toBeLessThanOrEqual(16)

    const decoded = decodePng(res.bytes)
    expect(decoded.colorType).toBe(3)
    expect(decoded.bitDepth).toBe(4)
  })

  it('preserves exact pure white (255,255,255) borders with zero dither speckles next to colorful content', async () => {
    const width = 128
    const height = 128
    const border = 16
    const data = new Uint8ClampedArray(width * height * 4)

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4
        const inBorder =
          x < border || x >= width - border || y < border || y >= height - border
        if (inBorder) {
          data[i] = 255
          data[i + 1] = 255
          data[i + 2] = 255
          data[i + 3] = 255
        } else {
          // Rich noisy inner photo with >4000 unique colors
          const ix = x - border
          const iy = y - border
          data[i] = (ix * 3 + iy * 2) % 240
          data[i + 1] = (iy * 4 + ((ix * iy) % 47)) % 240
          data[i + 2] = (230 - ix * 2 + ((ix * 7 + iy * 5) % 31)) % 240
          data[i + 3] = 255
        }
      }
    }

    const res = await encodeOptimizedPng({ width, height, data }, { quality: 0.75 })
    expect(res.mode).toBe('lossy-indexed')
    const decoded = decodePng(res.bytes)

    let nonWhiteBorderPixels = 0
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const inBorder =
          x < border || x >= width - border || y < border || y >= height - border
        if (!inBorder) continue
        const p = (y * width + x) * 4
        if (
          decoded.rgba[p] !== 255 ||
          decoded.rgba[p + 1] !== 255 ||
          decoded.rgba[p + 2] !== 255 ||
          decoded.rgba[p + 3] !== 255
        ) {
          nonWhiteBorderPixels += 1
        }
      }
    }
    expect(nonWhiteBorderPixels).toBe(0)
  })

  it('preserves fully transparent pixels cleanly in lossy translucent mode', async () => {
    const img = makePhotoGradient(96, 64, true)
    const res = await encodeOptimizedPng(img, { quality: 0.7 })

    expect(res.mode).toBe('lossy-indexed')
    expect(res.strippedAlpha).toBe(false)

    const decoded = decodePng(res.bytes)
    expect(decoded.colorType).toBe(3)
    expect(decoded.chunks.some((c) => c.type === 'tRNS')).toBe(true)

    // Verify the 8x8 fully transparent corner remains strictly alpha=0
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const p = (y * 96 + x) * 4
        expect(decoded.rgba[p + 3]).toBe(0)
      }
    }
  })

  it('promotes to lossless-indexed when lossy is requested on an image with <= targetColors unique colors', async () => {
    const width = 32
    const height = 16
    const data = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i += 1) {
      const c = (i % 10) * 25
      data[i * 4] = c
      data[i * 4 + 1] = 255 - c
      data[i * 4 + 2] = 100
      data[i * 4 + 3] = 255
    }
    const res = await encodeOptimizedPng({ width, height, data }, { quality: 0.6 })
    expect(res.mode).toBe('lossless-indexed')
    expect(res.colorCount).toBe(10)
    const decoded = decodePng(res.bytes)
    expect(decoded.rgba).toEqual(data)
  })
})

describe('encodeOptimizedPng — abort & fallback behavior', () => {
  it('rejects immediately with AbortError when signal is already aborted', async () => {
    const controller = new AbortController()
    controller.abort()
    const img = makePhotoGradient(32, 32, false)

    await expect(
      encodeOptimizedPng(img, { quality: 0.8, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('falls back cleanly to pure-TS zlib stored blocks if CompressionStream is unavailable', async () => {
    const original = globalThis.CompressionStream
    try {
      // @ts-expect-error simulating environment without CompressionStream
      globalThis.CompressionStream = undefined
      const img = makePhotoGradient(40, 30, false)
      const res = await encodeOptimizedPng(img, { quality: 1 })
      expect(res.mode).toBe('lossless-rgb')

      const decoded = decodePng(res.bytes)
      expect(decoded.rgba).toEqual(img.data)
    } finally {
      globalThis.CompressionStream = original
    }
  })
})

describe('stripPngMetadataChunks', () => {
  it('strips caBX, tEXt, iTXt, and eXIf chunks without altering IDAT or essential color chunks', async () => {
    const img = makePhotoGradient(48, 32, false)
    const base = await encodeOptimizedPng(img, { quality: 1 })
    const baseChunks = parsePngChunks(base.bytes)
    const originalIdat = baseChunks.find((c) => c.type === 'IDAT')!.data

    const srgbChunk = makeChunk('sRGB', new Uint8Array([0]))
    const physChunk = makeChunk('pHYs', new Uint8Array([0, 0, 11, 19, 0, 0, 11, 19, 1]))
    const cabxChunk = makeChunk('caBX', new Uint8Array(2048).fill(0x5a))
    const textChunk = makeChunk('tEXt', new TextEncoder().encode('Software\0TestSuite'))
    const exifChunk = makeChunk('eXIf', new Uint8Array([0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08]))

    const bloated = injectChunksAfterIhdr(base.bytes, [
      srgbChunk,
      cabxChunk,
      physChunk,
      textChunk,
      exifChunk,
    ])

    const stripped = stripPngMetadataChunks(bloated)
    expect(stripped).not.toBeNull()
    expect(stripped!.strippedChunks).toEqual(['caBX', 'tEXt', 'eXIf'])
    expect(stripped!.bytesSaved).toBe(
      cabxChunk.byteLength + textChunk.byteLength + exifChunk.byteLength,
    )
    expect(stripped!.blob.type).toBe('image/png')
    expect(stripped!.blob.size).toBe(stripped!.bytes.byteLength)

    const outChunks = parsePngChunks(stripped!.bytes)
    expect(outChunks.map((c) => c.type)).toEqual(['IHDR', 'sRGB', 'pHYs', 'IDAT', 'IEND'])
    expect(outChunks.find((c) => c.type === 'IDAT')!.data).toEqual(originalIdat)

    const decoded = decodePng(stripped!.bytes)
    expect(decoded.rgba).toEqual(img.data)
  })

  it('returns null when PNG has no strippable ancillary chunks', async () => {
    const img = makePhotoGradient(24, 24, false)
    const clean = await encodeOptimizedPng(img, { quality: 1 })
    expect(stripPngMetadataChunks(clean.bytes)).toBeNull()
  })

  it('returns null on invalid signatures, truncated data, or corrupted chunk CRCs', async () => {
    expect(stripPngMetadataChunks(new Uint8Array([1, 2, 3, 4]))).toBeNull()

    const img = makePhotoGradient(24, 24, false)
    const base = await encodeOptimizedPng(img, { quality: 1 })
    const withText = injectChunksAfterIhdr(base.bytes, [
      makeChunk('tEXt', new TextEncoder().encode('Author\0Test')),
    ])

    // Truncated input
    expect(stripPngMetadataChunks(withText.subarray(0, withText.byteLength - 5))).toBeNull()

    // Flip a byte inside the tEXt chunk payload so CRC fails
    const corrupted = new Uint8Array(withText)
    const textChunkOffset = 8 + 12 + 13 // right after IHDR
    corrupted[textChunkOffset + 8] ^= 0xff
    expect(stripPngMetadataChunks(corrupted)).toBeNull()
  })
})
