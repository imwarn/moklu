/**
 * [INPUT]: depends on vitest, jszip, ./compressEngine, ./transformEngine, ./idCardEngine, ./webpEncoder, and ./testHelpers
 * [OUTPUT]: unit tests verifying batch compression savings, Safari WASM WebP and JPEG fallback encoding, target-KB binary-search compression and auto-downscaling, resize/crop/pad geometry, local solid-backdrop removal, A4 ID-1 card scaling, watermarks, and ZIP output
 * [POS]: unit test suite for compressEngine.ts, transformEngine.ts, and idCardEngine.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import JSZip from 'jszip'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compressImage, compressImages, computeCompressedDimensions } from './compressEngine'
import {
  A4_DIMENSIONS,
  ID1_CARD_DIMENSIONS,
  composeIdCardSheet,
  computeIdCardSheetLayout,
} from './idCardEngine'
import { createRecordingCanvasFactory, makeMockImageItem } from './testHelpers'
import {
  computeCropGeometry,
  computePadGeometry,
  computeResizeGeometry,
  transformImage,
  transformImages,
} from './transformEngine'
import type { CanvasContextLike, CanvasFactory, CanvasLike } from './types'
import { resetWebpWasmEncoderCache, setWebpWasmEncoderOverride } from './webpEncoder'

describe('compressEngine', () => {
  afterEach(() => {
    resetWebpWasmEncoderCache()
    vi.restoreAllMocks()
  })

  it('downscales only when exceeding maxWidth/maxHeight and never upscales', () => {
    const down = computeCompressedDimensions({ width: 4000, height: 2000 }, 1600, 1200)
    expect(down.width).toBe(1600)
    expect(down.height).toBe(800)

    const small = computeCompressedDimensions({ width: 800, height: 600 }, 1920, 1080)
    expect(small.width).toBe(800)
    expect(small.height).toBe(600)
    expect(small.clamped).toBe(false)
  })

  it('batch compresses images, fills JPEG opaque background, computes savedRatio, and builds ZIP', async () => {
    const { createCanvas, canvases } = createRecordingCanvasFactory({
      blobSizeFor: (format) => (format === 'image/jpeg' ? 40_000 : 50_000),
    })

    const items = [
      makeMockImageItem({ id: '1', name: 'hero.png', width: 2000, height: 1000, originalBytes: 100_000 }),
      makeMockImageItem({ id: '2', name: 'detail.png', width: 1000, height: 1000, originalBytes: 100_000 }),
    ]

    const result = await compressImages(items, {
      format: 'image/jpeg',
      quality: 0.75,
      maxWidth: 1000,
      background: '#ffffff',
      includeZip: true,
      createCanvas,
    })

    expect(result.items).toHaveLength(2)
    expect(result.items[0].width).toBe(1000)
    expect(result.items[0].height).toBe(500)
    expect(result.items[0].filename).toBe('hero.jpg')
    expect(result.items[0].savedBytes).toBe(60_000)
    expect(result.items[0].savedRatio).toBeCloseTo(0.6, 5)
    expect(result.totalOriginalBytes).toBe(200_000)
    expect(result.totalOutputBytes).toBe(80_000)
    expect(result.totalSavedRatio).toBeCloseTo(0.6, 5)

    // JPEG opaque backdrop filled before drawing image
    expect(canvases[0].fillRects).toHaveLength(1)
    expect(canvases[0].fillRects[0].fillStyle).toBe('#ffffff')
    expect(canvases[0].encodedQuality).toBe(0.75)

    expect(result.zipBlob).toBeDefined()
    const archive = await JSZip.loadAsync(await result.zipBlob!.arrayBuffer())
    expect(Object.keys(archive.files)).toEqual(['hero.jpg', 'detail.jpg'])
  })

  it('binary-searches quality to find the highest lossy quality meeting targetBytes without downscaling', async () => {
    // Monotonic synthetic encoder: size scales linearly with area and quality
    const { createCanvas } = createRecordingCanvasFactory({
      blobSizeFor: (_format, quality = 0.8, w = 1000, h = 1000) =>
        Math.round((w * h * (0.1 + 0.9 * quality)) / 10),
    })

    // At 1000x1000, size(q) = 100_000 * (0.1 + 0.9 * q) -> target 60_000 => optimal q ≈ 0.555
    const item = makeMockImageItem({ id: 't1', name: 'banner.png', width: 1000, height: 1000, originalBytes: 300_000 })
    const res = await compressImage(item, {
      format: 'image/webp',
      targetBytes: 60_000,
      createCanvas,
    })

    expect(res.targetBytesMet).toBe(true)
    expect(res.autoDownscaled).toBe(false)
    expect(res.width).toBe(1000)
    expect(res.height).toBe(1000)
    expect(res.outputBytes).toBeLessThanOrEqual(60_000)
    expect(res.appliedQuality).toBeGreaterThan(0.53)
    expect(res.appliedQuality).toBeLessThanOrEqual(0.56)
  })

  it('auto-downscales when quality=0.05 still exceeds targetBytes unless preserveOriginalDimensions is set', async () => {
    // At 2000x1000 (2M px), even q=0.05 produces 2_000_000 * 0.145 = 290_000 bytes > target 80_000
    const { createCanvas } = createRecordingCanvasFactory({
      blobSizeFor: (_format, quality = 0.8, w = 1000, h = 1000) =>
        Math.round(w * h * (0.1 + 0.9 * quality)),
    })

    const item = makeMockImageItem({ id: 'big', name: 'raw.jpg', width: 2000, height: 1000, originalBytes: 1_500_000 })

    const scaled = await compressImage(item, {
      format: 'image/jpeg',
      targetBytes: 80_000,
      createCanvas,
    })
    expect(scaled.targetBytesMet).toBe(true)
    expect(scaled.autoDownscaled).toBe(true)
    expect(scaled.width).toBeLessThan(2000)
    expect(scaled.width).toBeGreaterThanOrEqual(320)
    expect(scaled.outputBytes).toBeLessThanOrEqual(80_000)

    const preserved = await compressImage(item, {
      format: 'image/jpeg',
      targetBytes: 80_000,
      preserveOriginalDimensions: true,
      createCanvas,
    })
    expect(preserved.targetBytesMet).toBe(false)
    expect(preserved.autoDownscaled).toBe(false)
    expect(preserved.width).toBe(2000)
    expect(preserved.height).toBe(1000)
    expect(preserved.appliedQuality).toBe(0.05)

    // Extreme tiny target still respects 320px width floor
    const floored = await compressImage(item, {
      format: 'image/webp',
      targetBytes: 100,
      createCanvas,
    })
    expect(floored.autoDownscaled).toBe(true)
    expect(floored.width).toBeGreaterThanOrEqual(320)
    expect(floored.targetBytesMet).toBe(false)
  })

  it('encodes real image/webp via WASM and preserves alpha when WebKit canvas has getImageData', async () => {
    const wasmSpy = vi.fn(async (_img, opts: { quality: number }) => {
      const bytes = Math.round(350_000 * (opts.quality / 100))
      return new Uint8Array(bytes).buffer
    })
    setWebpWasmEncoderOverride(wasmSpy)

    const { createCanvas: baseFactory, canvases } = createRecordingCanvasFactory()
    const safariWithPixelsFactory = (width: number, height: number) => {
      const base = baseFactory(width, height)
      const baseCtx = base.getContext('2d')!
      const ctxWithPixels = Object.assign(baseCtx, {
        getImageData: (_sx: number, _sy: number, sw: number, sh: number) => ({
          width: sw,
          height: sh,
          data: new Uint8ClampedArray(sw * sh * 4),
        }),
      })
      return {
        ...base,
        getContext: (id: '2d') => (id === '2d' ? ctxWithPixels : null),
        convertToBlob: undefined,
        toBlob(cb: (blob: Blob | null) => void, type = 'image/png') {
          if (type === 'image/webp') {
            cb(new Blob([new Uint8Array(9_870_000)], { type: 'image/png' }))
            return
          }
          cb(new Blob([new Uint8Array(410_000)], { type: 'image/jpeg' }))
        },
      }
    }

    const item = makeMockImageItem({
      id: 'heic-wasm',
      name: 'IMG_7220.HEIC',
      width: 64,
      height: 48,
      originalBytes: 2_050_000,
    })

    const res = await compressImage(item, {
      format: 'image/webp',
      quality: 0.82,
      createCanvas: safariWithPixelsFactory,
    })

    expect(wasmSpy).toHaveBeenCalledTimes(1)
    expect(res.format).toBe('image/webp')
    expect(res.filename).toBe('IMG_7220.webp')
    expect(res.outputBytes).toBe(287_000)
    expect(res.savedRatio).toBeGreaterThan(0.85)
    // Alpha transparency is preserved for WebP (no forced #ffffff backdrop fill).
    expect(canvases[0].fillRects).toHaveLength(0)
  })

  it('syncs result format and .jpg extension when WebKit canvas lacks getImageData and falls back to image/jpeg', async () => {
    const { createCanvas: baseFactory } = createRecordingCanvasFactory()
    const safariFactory = (width: number, height: number) => {
      const base = baseFactory(width, height)
      return {
        ...base,
        convertToBlob: undefined,
        toBlob(cb: (blob: Blob | null) => void, type = 'image/png', quality = 0.82) {
          if (type === 'image/webp') {
            cb(new Blob([new Uint8Array(9_870_000)], { type: 'image/png' }))
            return
          }
          const size = Math.round(500_000 * quality)
          cb(new Blob([new Uint8Array(size)], { type: 'image/jpeg' }))
        },
      }
    }

    const item = makeMockImageItem({
      id: 'heic-1',
      name: 'IMG_7220.HEIC',
      width: 2316,
      height: 3088,
      originalBytes: 2_050_000,
    })

    const res = await compressImage(item, {
      format: 'image/webp',
      quality: 0.82,
      createCanvas: safariFactory,
    })
    expect(res.format).toBe('image/jpeg')
    expect(res.filename).toBe('IMG_7220.jpg')
    expect(res.outputBytes).toBe(410_000)
    expect(res.savedRatio).toBeGreaterThan(0.75)
  })

  it('caps the longer edge proportionally with maxEdge on landscape and portrait images without upscaling', () => {
    const landscape = computeCompressedDimensions({ width: 4000, height: 2000 }, undefined, undefined, 1600)
    expect(landscape.width).toBe(1600)
    expect(landscape.height).toBe(800)
    expect(landscape.clamped).toBe(true)

    const portrait = computeCompressedDimensions({ width: 2000, height: 4000 }, undefined, undefined, 1600)
    expect(portrait.width).toBe(800)
    expect(portrait.height).toBe(1600)
    expect(portrait.clamped).toBe(true)

    const small = computeCompressedDimensions({ width: 800, height: 600 }, undefined, undefined, 1600)
    expect(small.width).toBe(800)
    expect(small.height).toBe(600)
    expect(small.clamped).toBe(false)

    // Coexists with maxWidth/maxHeight, picking the tightest proportional cap
    const combined = computeCompressedDimensions({ width: 3000, height: 1500 }, 2000, 2000, 1000)
    expect(combined.width).toBe(1000)
    expect(combined.height).toBe(500)
  })

  it('encodes lossless vs lossy palette-quantized PNG via quality slider and supports PNG targetBytes binary search + auto-downscale', async () => {
    const createPixelCanvasFactory = (
      srcRgba: Uint8ClampedArray,
      srcW: number,
      srcH: number,
    ): CanvasFactory => {
      return (cw, ch): CanvasLike => {
        const buf = new Uint8ClampedArray(cw * ch * 4)
        const ctx: CanvasContextLike = {
          fillStyle: '#000000',
          strokeStyle: '#000000',
          lineWidth: 1,
          globalAlpha: 1,
          font: '10px sans-serif',
          textAlign: 'start',
          textBaseline: 'alphabetic',
          filter: 'none',
          shadowColor: 'rgba(0,0,0,0)',
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          imageSmoothingEnabled: true,
          save() {},
          restore() {},
          beginPath() {},
          closePath() {},
          moveTo() {},
          lineTo() {},
          arcTo() {},
          rect() {},
          clip() {},
          clearRect() {},
          fillRect() {},
          strokeRect() {},
          fill() {},
          stroke() {},
          translate() {},
          rotate() {},
          scale() {},
          createLinearGradient: () => ({ addColorStop() {} }),
          drawImage(_img, sx, sy, sw, sh, dx, dy, dw, dh) {
            const outW = Math.max(1, Math.round(dw))
            const outH = Math.max(1, Math.round(dh))
            for (let y = 0; y < outH; y += 1) {
              const dstY = Math.round(dy) + y
              if (dstY < 0 || dstY >= ch) continue
              const sampleY = Math.min(srcH - 1, Math.max(0, Math.floor(sy + (y * sh) / outH)))
              for (let x = 0; x < outW; x += 1) {
                const dstX = Math.round(dx) + x
                if (dstX < 0 || dstX >= cw) continue
                const sampleX = Math.min(srcW - 1, Math.max(0, Math.floor(sx + (x * sw) / outW)))
                const sIdx = (sampleY * srcW + sampleX) * 4
                const dIdx = (dstY * cw + dstX) * 4
                buf[dIdx] = srcRgba[sIdx]
                buf[dIdx + 1] = srcRgba[sIdx + 1]
                buf[dIdx + 2] = srcRgba[sIdx + 2]
                buf[dIdx + 3] = srcRgba[sIdx + 3]
              }
            }
          },
          fillText() {},
          createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
          getImageData: (_sx, _sy, sw, sh) => ({
            width: sw,
            height: sh,
            data: new Uint8ClampedArray(buf),
          }),
          putImageData: (imgData) => {
            buf.set(imgData.data)
          },
        }
        return {
          width: cw,
          height: ch,
          getContext: (id) => (id === '2d' ? ctx : null),
          convertToBlob: async (opts) => new Blob([new Uint8Array(64)], { type: opts?.type ?? 'image/png' }),
        }
      }
    }

    // Build a deterministic colorful pseudo-photo RGBA buffer (>256 unique colors)
    const makeColorfulRgba = (w: number, h: number): Uint8ClampedArray => {
      const data = new Uint8ClampedArray(w * h * 4)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0
          data[p] = ((x * 3 + (hash & 31)) & 255)
          data[p + 1] = ((y * 3 + ((hash >>> 5) & 31)) & 255)
          data[p + 2] = (((x + y) * 2 + ((hash >>> 10) & 63)) & 255)
          data[p + 3] = 255
        }
      }
      return data
    }

    const w = 96
    const h = 96
    const rgba = makeColorfulRgba(w, h)
    const createCanvas = createPixelCanvasFactory(rgba, w, h)
    const item = makeMockImageItem({ id: 'png-q', name: 'colorful.png', width: w, height: h, originalBytes: 60_000 })

    const lossless = await compressImage(item, { format: 'image/png', quality: 1, createCanvas })
    expect(lossless.pngMode).toBe('lossless-rgb')
    expect(lossless.appliedQuality).toBe(1)
    const losslessHeader = new Uint8Array(await lossless.blob.arrayBuffer()).slice(0, 8)
    expect(Array.from(losslessHeader)).toEqual([137, 80, 78, 71, 13, 10, 26, 10])

    const lossy80 = await compressImage(item, { format: 'image/png', quality: 0.8, createCanvas })
    expect(lossy80.pngMode).toBe('lossy-indexed')
    expect(lossy80.pngColorCount).toBeGreaterThan(0)
    expect(lossy80.pngColorCount!).toBeLessThanOrEqual(256)
    expect(lossy80.appliedQuality).toBe(0.8)
    expect(lossy80.outputBytes).toBeLessThan(lossless.outputBytes)

    // Generous targetBytes keeps lossless PNG
    const generousTarget = await compressImage(item, {
      format: 'image/png',
      targetBytes: lossless.outputBytes + 4096,
      createCanvas,
    })
    expect(generousTarget.targetBytesMet).toBe(true)
    expect(generousTarget.autoDownscaled).toBe(false)
    expect(generousTarget.pngMode).toBe('lossless-rgb')
    expect(generousTarget.appliedQuality).toBe(1)

    // Mid targetBytes triggers binary search on lossy PNG palette without downscaling
    const floorSample = await compressImage(item, { format: 'image/png', quality: 0.1, createCanvas })
    const midTargetBytes = Math.round((floorSample.outputBytes + lossless.outputBytes) / 2)
    const midTarget = await compressImage(item, {
      format: 'image/png',
      targetBytes: midTargetBytes,
      createCanvas,
    })
    expect(midTarget.targetBytesMet).toBe(true)
    expect(midTarget.autoDownscaled).toBe(false)
    expect(midTarget.pngMode).toBe('lossy-indexed')
    expect(midTarget.outputBytes).toBeLessThanOrEqual(midTargetBytes)

    // Large image (>320px wide) with tight targetBytes auto-downscales unless preserveOriginalDimensions is set
    const bigW = 420
    const bigH = 210
    const bigRgba = makeColorfulRgba(bigW, bigH)
    const bigCreateCanvas = createPixelCanvasFactory(bigRgba, bigW, bigH)
    const bigItem = makeMockImageItem({
      id: 'png-big',
      name: 'poster.png',
      width: bigW,
      height: bigH,
      originalBytes: 250_000,
    })
    const bigFloor = await compressImage(bigItem, {
      format: 'image/png',
      quality: 0.1,
      createCanvas: bigCreateCanvas,
    })
    const tightTarget = Math.max(2048, Math.floor(bigFloor.outputBytes * 0.6))

    const downscaledPng = await compressImage(bigItem, {
      format: 'image/png',
      targetBytes: tightTarget,
      createCanvas: bigCreateCanvas,
    })
    expect(downscaledPng.autoDownscaled).toBe(true)
    expect(downscaledPng.width).toBeLessThan(bigW)
    expect(downscaledPng.width).toBeGreaterThanOrEqual(320)

    const preservedPng = await compressImage(bigItem, {
      format: 'image/png',
      targetBytes: tightTarget,
      preserveOriginalDimensions: true,
      createCanvas: bigCreateCanvas,
    })
    expect(preservedPng.autoDownscaled).toBe(false)
    expect(preservedPng.width).toBe(bigW)
    expect(preservedPng.targetBytesMet).toBe(false)
  })

  it('enforces anti-bloat safeguard: keeps original when larger, strips PNG metadata chunks, and respects forceReencode', async () => {
    const { createCanvas } = createRecordingCanvasFactory({
      blobSizeFor: () => 25_000,
    })

    // 1. JPEG (image/jpg normalized to image/jpeg) keeps original when re-encoded output is larger
    const origJpegBlob = new Blob([new Uint8Array(12_000)], { type: 'image/jpeg' })
    const jpegItem = {
      ...makeMockImageItem({
        id: 'tiny-jpg',
        name: 'already-optimized.jpg',
        width: 800,
        height: 600,
        originalBytes: 12_000,
        mimeType: 'image/jpg',
      }),
      originalBlob: origJpegBlob,
    }
    const keptRes = await compressImage(jpegItem, {
      format: 'image/jpeg',
      quality: 0.85,
      createCanvas,
    })
    expect(keptRes.keptOriginal).toBe(true)
    expect(keptRes.blob).toBe(origJpegBlob)
    expect(keptRes.outputBytes).toBe(12_000)
    expect(keptRes.savedBytes).toBe(0)

    // 2. forceReencode: true (EXIF / remove-exif) bypasses anti-bloat and never returns untouched bytes
    const forcedRes = await compressImage(jpegItem, {
      format: 'image/jpeg',
      quality: 0.85,
      forceReencode: true,
      createCanvas,
    })
    expect(forcedRes.keptOriginal).toBeUndefined()
    expect(forcedRes.blob).not.toBe(origJpegBlob)
    expect(forcedRes.outputBytes).toBe(25_000)

    // 3. PNG with ancillary tEXt metadata chunk triggers lossless metadata strip when re-encode >= original
    const buildChunk = (type: string, data: Uint8Array): Uint8Array => {
      const table = new Uint32Array(256)
      for (let n = 0; n < 256; n += 1) {
        let c = n
        for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        table[n] = c >>> 0
      }
      const chunk = new Uint8Array(12 + data.byteLength)
      const dv = new DataView(chunk.buffer)
      dv.setUint32(0, data.byteLength, false)
      for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i)
      chunk.set(data, 8)
      let crc = 0xffffffff
      for (let i = 4; i < 8 + data.byteLength; i += 1) {
        crc = table[(crc ^ chunk[i]) & 0xff] ^ (crc >>> 8)
      }
      dv.setUint32(8 + data.byteLength, (crc ^ 0xffffffff) >>> 0, false)
      return chunk
    }
    const { encodeOptimizedPng } = await import('./pngEncoder')
    const basePng = await encodeOptimizedPng({
      width: 8,
      height: 8,
      data: new Uint8ClampedArray(8 * 8 * 4).fill(200),
    })
    const metaPayload = new Uint8Array(2048).fill(65)
    const textChunk = buildChunk('tEXt', metaPayload)
    // Insert tEXt chunk right before the 12-byte IEND chunk
    const iendOffset = basePng.bytes.byteLength - 12
    const pngWithMeta = new Uint8Array(basePng.bytes.byteLength + textChunk.byteLength)
    pngWithMeta.set(basePng.bytes.subarray(0, iendOffset), 0)
    pngWithMeta.set(textChunk, iendOffset)
    pngWithMeta.set(basePng.bytes.subarray(iendOffset), iendOffset + textChunk.byteLength)

    const pngMetaBlob = new Blob([pngWithMeta], { type: 'image/png' })
    const pngMetaItem = {
      ...makeMockImageItem({
        id: 'meta-png',
        name: 'ai-gen.png',
        width: 8,
        height: 8,
        originalBytes: pngMetaBlob.size,
        mimeType: 'image/png',
      }),
      originalBlob: pngMetaBlob,
    }
    const strippedRes = await compressImage(pngMetaItem, {
      format: 'image/png',
      quality: 1,
      createCanvas,
    })
    expect(strippedRes.metadataStripped).toBe(true)
    expect(strippedRes.keptOriginal).toBe(false)
    expect(strippedRes.outputBytes).toBe(basePng.bytes.byteLength)
    expect(strippedRes.outputBytes).toBeLessThan(pngMetaBlob.size)

    // 4. Clean PNG with no strippable chunks keeps original verbatim when re-encode is larger
    const cleanPngItem = {
      ...makeMockImageItem({
        id: 'clean-png',
        name: 'clean.png',
        width: 8,
        height: 8,
        originalBytes: basePng.blob.size,
        mimeType: 'image/png',
      }),
      originalBlob: basePng.blob,
    }
    const cleanKept = await compressImage(cleanPngItem, {
      format: 'image/png',
      quality: 1,
      createCanvas,
    })
    expect(cleanKept.keptOriginal).toBe(true)
    expect(cleanKept.metadataStripped).toBeUndefined()
    expect(cleanKept.blob).toBe(basePng.blob)
  })

  it('detects uniform outer margins and trims margins before resizing when trimMargins is enabled', async () => {
    const srcW = 200
    const srcH = 200
    const rgba = new Uint8ClampedArray(srcW * srcH * 4)
    // Solid white outer margin with centered 60x40 dark blue subject at x=[70..129], y=[80..119]
    for (let y = 0; y < srcH; y += 1) {
      for (let x = 0; x < srcW; x += 1) {
        const p = (y * srcW + x) * 4
        const inSubject = x >= 70 && x <= 129 && y >= 80 && y <= 119
        rgba[p] = inSubject ? 20 : 255
        rgba[p + 1] = inSubject ? 60 : 255
        rgba[p + 2] = inSubject ? 180 : 255
        rgba[p + 3] = 255
      }
    }

    const createBlitFactory = (): CanvasFactory => (cw, ch): CanvasLike => {
      const buf = new Uint8ClampedArray(cw * ch * 4)
      const ctx: CanvasContextLike = {
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1,
        font: '10px sans-serif',
        textAlign: 'start',
        textBaseline: 'alphabetic',
        filter: 'none',
        shadowColor: 'rgba(0,0,0,0)',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        imageSmoothingEnabled: true,
        save() {},
        restore() {},
        beginPath() {},
        closePath() {},
        moveTo() {},
        lineTo() {},
        arcTo() {},
        rect() {},
        clip() {},
        clearRect() {},
        fillRect() {},
        strokeRect() {},
        fill() {},
        stroke() {},
        translate() {},
        rotate() {},
        scale() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        drawImage(_img, sx, sy, sw, sh, dx, dy, dw, dh) {
          const outW = Math.max(1, Math.round(dw))
          const outH = Math.max(1, Math.round(dh))
          for (let y = 0; y < outH; y += 1) {
            const dstY = Math.round(dy) + y
            if (dstY < 0 || dstY >= ch) continue
            const sampleY = Math.min(srcH - 1, Math.max(0, Math.floor(sy + (y * sh) / outH)))
            for (let x = 0; x < outW; x += 1) {
              const dstX = Math.round(dx) + x
              if (dstX < 0 || dstX >= cw) continue
              const sampleX = Math.min(srcW - 1, Math.max(0, Math.floor(sx + (x * sw) / outW)))
              const sIdx = (sampleY * srcW + sampleX) * 4
              const dIdx = (dstY * cw + dstX) * 4
              buf[dIdx] = rgba[sIdx]
              buf[dIdx + 1] = rgba[sIdx + 1]
              buf[dIdx + 2] = rgba[sIdx + 2]
              buf[dIdx + 3] = rgba[sIdx + 3]
            }
          }
        },
        fillText() {},
        createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
        getImageData: (_sx, _sy, sw, sh) => ({
          width: sw,
          height: sh,
          data: new Uint8ClampedArray(buf),
        }),
        putImageData: (imgData) => {
          buf.set(imgData.data)
        },
      }
      return {
        width: cw,
        height: ch,
        getContext: (id) => (id === '2d' ? ctx : null),
        convertToBlob: async (opts) => new Blob([new Uint8Array(256)], { type: opts?.type ?? 'image/png' }),
      }
    }

    const item = makeMockImageItem({ id: 'padded', name: 'logo.png', width: srcW, height: srcH, originalBytes: 20_000 })

    // Without trimMargins: reports significant margins without cropping
    const detected = await compressImage(item, {
      format: 'image/png',
      quality: 1,
      createCanvas: createBlitFactory(),
    })
    expect(detected.trimmed).toBeUndefined()
    expect(detected.marginAreaRatio).toBeGreaterThan(0.75)
    expect(detected.hasSignificantMargins).toBe(true)
    expect(detected.width).toBe(200)
    expect(detected.height).toBe(200)

    // With trimMargins + maxEdge=40: trims to ~62x42 first, then scales long edge to 40x27
    const trimmedAndScaled = await compressImage(item, {
      format: 'image/png',
      quality: 1,
      trimMargins: true,
      maxEdge: 40,
      createCanvas: createBlitFactory(),
    })
    expect(trimmedAndScaled.trimmed).toBe(true)
    expect(trimmedAndScaled.trimRect).toBeDefined()
    expect(trimmedAndScaled.trimRect!.width).toBeGreaterThanOrEqual(60)
    expect(trimmedAndScaled.trimRect!.width).toBeLessThanOrEqual(66)
    expect(trimmedAndScaled.trimRect!.height).toBeGreaterThanOrEqual(40)
    expect(trimmedAndScaled.trimRect!.height).toBeLessThanOrEqual(46)
    expect(trimmedAndScaled.width).toBe(40)
    expect(trimmedAndScaled.height).toBeLessThan(32)
    expect(trimmedAndScaled.hasSignificantMargins).toBe(true)
  })
})

describe('transformEngine', () => {
  it('computes resize geometry for px, scale factor, and aspect lock', () => {
    const lockedW = computeResizeGeometry({ width: 1600, height: 800 }, { width: 800, lockAspect: true })
    expect(lockedW.outputWidth).toBe(800)
    expect(lockedW.outputHeight).toBe(400)

    const unlocked = computeResizeGeometry(
      { width: 1600, height: 800 },
      { width: 500, height: 500, lockAspect: false },
    )
    expect(unlocked.outputWidth).toBe(500)
    expect(unlocked.outputHeight).toBe(500)

    const scaled = computeResizeGeometry({ width: 1000, height: 500 }, { scale: 0.5 })
    expect(scaled.outputWidth).toBe(500)
    expect(scaled.outputHeight).toBe(250)
  })

  it('computes normalized crop rects and centered aspect presets', () => {
    const norm = computeCropGeometry(
      { width: 1000, height: 800 },
      { rect: { x: 0.1, y: 0.25, width: 0.5, height: 0.5 } },
    )
    expect(norm.sourceRect).toEqual({ x: 100, y: 200, width: 500, height: 400 })
    expect(norm.outputWidth).toBe(500)
    expect(norm.outputHeight).toBe(400)

    const preset = computeCropGeometry({ width: 1600, height: 900 }, { aspect: '1:1' })
    expect(preset.sourceRect).toEqual({ x: 350, y: 0, width: 900, height: 900 })
    expect(preset.outputWidth).toBe(900)
    expect(preset.outputHeight).toBe(900)
  })

  it('pads images into target aspect ratios without cropping, with rounded corners and shadow', async () => {
    const geom = computePadGeometry(
      { width: 1000, height: 500 },
      { aspect: '1:1', border: 50, borderRadius: 24, shadow: true },
    )
    // Minimum square containing 1000x500 + 50px border on each side -> 1100x1100
    expect(geom.outputWidth).toBe(1100)
    expect(geom.outputHeight).toBe(1100)
    expect(geom.sourceRect).toEqual({ x: 0, y: 0, width: 1000, height: 500 })
    expect(geom.destRect).toEqual({ x: 50, y: 300, width: 1000, height: 500 })

    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const item = makeMockImageItem({ id: 'card', name: 'shot.png', width: 1000, height: 500 })
    const batch = await transformImages([item], {
      mode: 'pad',
      pad: {
        aspect: '4:5',
        border: 40,
        borderRadius: 20,
        shadow: true,
        background: {
          type: 'linear',
          angle: 120,
          stops: [
            { offset: 0, color: '#6366f1' },
            { offset: 1, color: '#ec4899' },
          ],
        },
      },
      format: 'image/png',
      createCanvas,
    })

    expect(batch.items).toHaveLength(1)
    expect(canvases[0].gradients).toHaveLength(1)
    expect(canvases[0].shadowFills).toBe(1)
    expect(canvases[0].clipCount).toBe(1)
    expect(batch.zipBlob).toBeDefined()
  })

  it('removes outer solid backdrop to transparent PNG while preserving opaque subject, enclosed white detail, and existing alpha', async () => {
    const w = 32
    const h = 32
    const sourcePixels = new Uint8ClampedArray(w * h * 4)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = (y * w + x) * 4
        const inSubject = x >= 8 && x <= 23 && y >= 8 && y <= 23
        const inWhiteEye = x >= 14 && x <= 17 && y >= 14 && y <= 17
        if (inWhiteEye) {
          sourcePixels[p] = 255
          sourcePixels[p + 1] = 255
          sourcePixels[p + 2] = 255
          sourcePixels[p + 3] = 255
        } else if (inSubject) {
          sourcePixels[p] = 30
          sourcePixels[p + 1] = 80
          sourcePixels[p + 2] = 220
          // Keep one interior semi-transparent pixel to verify existing alpha preservation
          sourcePixels[p + 3] = x === 11 && y === 11 ? 128 : 255
        } else {
          // Solid white outer backdrop
          sourcePixels[p] = 255
          sourcePixels[p + 1] = 255
          sourcePixels[p + 2] = 255
          sourcePixels[p + 3] = 255
        }
      }
    }

    const createBlitCanvasFactory = (pixelsIn: Uint8ClampedArray): {
      createCanvas: CanvasFactory
      buffers: Uint8ClampedArray[]
    } => {
      const buffers: Uint8ClampedArray[] = []
      const createCanvas: CanvasFactory = (cw, ch): CanvasLike => {
        const buf = new Uint8ClampedArray(cw * ch * 4)
        buffers.push(buf)
        const ctx: CanvasContextLike = {
          fillStyle: '#000000',
          strokeStyle: '#000000',
          lineWidth: 1,
          globalAlpha: 1,
          font: '10px sans-serif',
          textAlign: 'start',
          textBaseline: 'alphabetic',
          filter: 'none',
          shadowColor: 'rgba(0,0,0,0)',
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          imageSmoothingEnabled: true,
          save() {},
          restore() {},
          beginPath() {},
          closePath() {},
          moveTo() {},
          lineTo() {},
          arcTo() {},
          rect() {},
          clip() {},
          clearRect() {},
          fillRect() {},
          strokeRect() {},
          fill() {},
          stroke() {},
          translate() {},
          rotate() {},
          scale() {},
          createLinearGradient: () => ({ addColorStop() {} }),
          drawImage() {
            buf.set(pixelsIn)
          },
          fillText() {},
          getImageData: (_sx, _sy, sw, sh) => ({
            width: sw,
            height: sh,
            data: new Uint8ClampedArray(buf),
          }),
          putImageData: (imgData) => {
            buf.set(imgData.data)
          },
        }
        return {
          width: cw,
          height: ch,
          getContext: (id) => (id === '2d' ? ctx : null),
          convertToBlob: async (opts) => new Blob([new Uint8Array(128)], { type: opts?.type ?? 'image/png' }),
        }
      }
      return { createCanvas, buffers }
    }

    const pngHarness = createBlitCanvasFactory(sourcePixels)
    const item = makeMockImageItem({ id: 'emoji', name: 'sticker.png', width: w, height: h })

    const pngResult = await transformImage(item, {
      mode: 'resize',
      resize: { width: w, height: h },
      format: 'image/png',
      removeSolidBackdrop: true,
      createCanvas: pngHarness.createCanvas,
    })
    expect(pngResult.format).toBe('image/png')
    const out = pngHarness.buffers[0]

    // Solid white outer corners & border become transparent
    expect(out[(0 * w + 0) * 4 + 3]).toBeLessThan(10)
    expect(out[(0 * w + (w - 1)) * 4 + 3]).toBeLessThan(10)
    expect(out[((h - 1) * w + 0) * 4 + 3]).toBeLessThan(10)
    expect(out[((h - 1) * w + (w - 1)) * 4 + 3]).toBeLessThan(10)

    // Opaque blue subject center stays opaque
    expect(out[(12 * w + 12) * 4 + 3]).toBeGreaterThanOrEqual(250)
    // Enclosed white interior highlight stays opaque (protected by border-connected flood fill)
    expect(out[(15 * w + 15) * 4 + 3]).toBeGreaterThanOrEqual(250)
    // Pre-existing semi-transparent pixel preserves its reduced alpha
    expect(out[(11 * w + 11) * 4 + 3]).toBeGreaterThanOrEqual(120)
    expect(out[(11 * w + 11) * 4 + 3]).toBeLessThanOrEqual(136)

    // JPEG export skips backdrop removal so outer border stays opaque
    const jpgHarness = createBlitCanvasFactory(sourcePixels)
    await transformImage(item, {
      mode: 'resize',
      resize: { width: w, height: h },
      format: 'image/jpeg',
      removeSolidBackdrop: true,
      createCanvas: jpgHarness.createCanvas,
    })
    expect(jpgHarness.buffers[0][(0 * w + 0) * 4 + 3]).toBe(255)

    // Already-transparent PNG border is preserved without eroding a dark subject
    const alreadyTransparent = new Uint8ClampedArray(w * h * 4)
    for (let y = 10; y <= 21; y += 1) {
      for (let x = 10; x <= 21; x += 1) {
        const p = (y * w + x) * 4
        alreadyTransparent[p] = 10
        alreadyTransparent[p + 1] = 10
        alreadyTransparent[p + 2] = 10
        alreadyTransparent[p + 3] = 255
      }
    }
    const transHarness = createBlitCanvasFactory(alreadyTransparent)
    await transformImage(item, {
      mode: 'resize',
      resize: { width: w, height: h },
      format: 'image/png',
      removeSolidBackdrop: true,
      createCanvas: transHarness.createCanvas,
    })
    expect(transHarness.buffers[0][(0 * w + 0) * 4 + 3]).toBe(0)
    expect(transHarness.buffers[0][(15 * w + 15) * 4 + 3]).toBe(255)

    // Node fake canvas lacking getImageData/putImageData succeeds without crashing
    const fakeFactory = createRecordingCanvasFactory()
    const safeRes = await transformImage(item, {
      mode: 'resize',
      resize: { width: 128, height: 128 },
      format: 'image/png',
      removeSolidBackdrop: true,
      createCanvas: fakeFactory.createCanvas,
    })
    expect(safeRes.width).toBe(128)
    expect(safeRes.height).toBe(128)
  })
})

describe('idCardEngine', () => {
  it('enforces exact A4 and ISO/IEC 7810 ID-1 physical proportions at 300 DPI and 150 DPI', () => {
    expect(A4_DIMENSIONS[300]).toEqual({ width: 2480, height: 3508 })
    expect(A4_DIMENSIONS[150]).toEqual({ width: 1240, height: 1754 })
    expect(ID1_CARD_DIMENSIONS[300]).toEqual({ width: 1011, height: 638 })
    expect(ID1_CARD_DIMENSIONS[150]).toEqual({ width: 506, height: 319 })

    const layout300 = computeIdCardSheetLayout(
      [
        { width: 1600, height: 1000 },
        { width: 1600, height: 1000 },
      ],
      { dpi: 300, cardGap: 180 },
    )
    expect(layout300.pageWidth).toBe(2480)
    expect(layout300.pageHeight).toBe(3508)
    expect(layout300.slots).toHaveLength(2)

    const [front, back] = layout300.slots
    // Horizontally centered on A4
    expect(front.cardRect.x).toBe(Math.round((2480 - 1011) / 2))
    expect(back.cardRect.x).toBe(front.cardRect.x)
    // Exact 180px gap between front bottom and back top
    expect(back.cardRect.y - (front.cardRect.y + front.cardRect.height)).toBe(180)
    // Vertically centered stack on A4
    const topMargin = front.cardRect.y
    const bottomMargin = layout300.pageHeight - (back.cardRect.y + back.cardRect.height)
    expect(Math.abs(topMargin - bottomMargin)).toBeLessThanOrEqual(1)
  })

  it('rejects 0 or >2 images cleanly', () => {
    expect(() => computeIdCardSheetLayout([])).toThrow(/1 or 2/)
    expect(() =>
      computeIdCardSheetLayout([
        { width: 100, height: 60 },
        { width: 100, height: 60 },
        { width: 100, height: 60 },
      ]),
    ).toThrow(/1 or 2/)
  })

  it('renders photocopy grayscale filter and tiled anti-fraud watermark 100% locally', async () => {
    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const front = makeMockImageItem({ id: 'front', name: 'id-front.jpg', width: 1500, height: 950 })
    const back = makeMockImageItem({ id: 'back', name: 'id-back.jpg', width: 1500, height: 950 })

    const result = await composeIdCardSheet([front, back], {
      dpi: 300,
      grayscale: true,
      watermark: {
        text: '仅供办理银行开户使用 他用无效',
        opacity: 0.25,
        color: '#1e293b',
        fontSize: 38,
        angle: -30,
        mode: 'tiled',
      },
      createCanvas,
    })

    expect(result.width).toBe(2480)
    expect(result.height).toBe(3508)
    expect(result.dpi).toBe(300)
    expect(result.filename).toBe('id-card-a4-300dpi.png')
    expect(result.layout.watermarks.length).toBeGreaterThan(10)

    const canvas = canvases[0]
    expect(canvas.draws).toHaveLength(2)
    expect(canvas.draws[0].filter).toContain('grayscale(100%)')
    expect(canvas.strokeCount).toBe(2)
    expect(canvas.texts.length).toBe(result.layout.watermarks.length)
    expect(canvas.texts[0].text).toBe('仅供办理银行开户使用 他用无效')
    expect(canvas.texts[0].alpha).toBeCloseTo(0.25, 5)
    expect(canvas.texts[0].rotation).toBeCloseTo((-30 * Math.PI) / 180, 5)
  })

  it('supports across-card watermark mode clipped strictly to each card slot at 150 DPI', async () => {
    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const single = makeMockImageItem({ id: 'passport', width: 1000, height: 630 })

    const result = await composeIdCardSheet([single], {
      dpi: 150,
      watermark: {
        text: 'FOR VERIFICATION ONLY',
        mode: 'across-card',
        opacity: 0.3,
        angle: -25,
      },
      createCanvas,
    })

    expect(result.width).toBe(1240)
    expect(result.height).toBe(1754)
    expect(result.layout.slots).toHaveLength(1)
    expect(result.layout.watermarks).toHaveLength(3)
    expect(result.layout.watermarks.every((w) => w.slotIndex === 0)).toBe(true)
    // 1 card clip + 3 watermark slot clips = 4 clips total
    expect(canvases[0].clipCount).toBe(4)
    expect(canvases[0].texts).toHaveLength(3)
  })
})
