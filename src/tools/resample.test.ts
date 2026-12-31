/**
 * [INPUT]: depends on vitest, ./resample, ./transformEngine, ./testHelpers, and ./types
 * [OUTPUT]: unit tests verifying Lanczos-3 kernel & downsampling accuracy/sharpness, premultiplied alpha fringe-free edges, fake-canvas fallback, smart solid/transparent margin detection, and transformEngine Lanczos-3 wiring
 * [POS]: unit test suite for src/tools/resample.ts and Lanczos-3 integration in src/tools/transformEngine.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { describe, expect, it } from 'vitest'
import {
  detectTrimMarginRect,
  drawHighQualityResized,
  lanczos3DownscaleImageData,
  lanczos3Kernel,
} from './resample'
import { createRecordingCanvasFactory, makeMockImageItem } from './testHelpers'
import { transformImage } from './transformEngine'
import type { CanvasContextLike, CanvasFactory, CanvasLike, ImageDataLike } from './types'

function parseSimpleHex(color: string): [number, number, number] | null {
  const hex = color.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ]
  }
  return null
}

/**
 * Pixel-blitting CanvasFactory that copies regions from a source RGBA buffer on drawImage,
 * fills solid hex colors on fillRect, and exposes getImageData/putImageData/createImageData.
 */
function createPixelBlitCanvasFactory(
  sourceBuffer: Uint8ClampedArray,
  sourceWidth: number,
  sourceHeight: number,
): {
  createCanvas: CanvasFactory
  buffers: Array<{ width: number; height: number; data: Uint8ClampedArray }>
  drawCalls: number[]
} {
  const buffers: Array<{ width: number; height: number; data: Uint8ClampedArray }> = []
  const drawCalls: number[] = []

  const createCanvas: CanvasFactory = (width, height): CanvasLike => {
    const buf = new Uint8ClampedArray(width * height * 4)
    const canvasIdx = buffers.length
    buffers.push({ width, height, data: buf })
    drawCalls.push(0)

    let fillStyle: string | { addColorStop(offset: number, color: string): void } = '#000000'

    const ctx: CanvasContextLike = {
      get fillStyle() {
        return fillStyle
      },
      set fillStyle(val) {
        fillStyle = val
      },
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
      imageSmoothingQuality: 'high',
      save() {},
      restore() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      arcTo() {},
      rect() {},
      clip() {},
      clearRect() {
        buf.fill(0)
      },
      fillRect(x, y, w, h) {
        if (typeof fillStyle !== 'string') return
        const rgb = parseSimpleHex(fillStyle)
        if (!rgb) return
        const x0 = Math.max(0, Math.floor(x))
        const y0 = Math.max(0, Math.floor(y))
        const x1 = Math.min(width, Math.ceil(x + w))
        const y1 = Math.min(height, Math.ceil(y + h))
        for (let py = y0; py < y1; py += 1) {
          for (let px = x0; px < x1; px += 1) {
            const idx = (py * width + px) * 4
            buf[idx] = rgb[0]
            buf[idx + 1] = rgb[1]
            buf[idx + 2] = rgb[2]
            buf[idx + 3] = 255
          }
        }
      },
      strokeRect() {},
      fill() {},
      stroke() {},
      translate() {},
      rotate() {},
      scale() {},
      createLinearGradient: () => ({ addColorStop() {} }),
      drawImage(_img, sx, sy, sw, sh, dx, dy, dw, dh) {
        drawCalls[canvasIdx] += 1
        // Nearest-neighbor blit of sourceRect into destRect to simulate raw canvas source readback.
        const outW = Math.max(1, Math.round(dw))
        const outH = Math.max(1, Math.round(dh))
        for (let row = 0; row < outH; row += 1) {
          const dstY = Math.round(dy) + row
          if (dstY < 0 || dstY >= height) continue
          const srcY = Math.min(sourceHeight - 1, Math.max(0, Math.floor(sy + (row + 0.5) * (sh / outH))))
          for (let col = 0; col < outW; col += 1) {
            const dstX = Math.round(dx) + col
            if (dstX < 0 || dstX >= width) continue
            const srcX = Math.min(sourceWidth - 1, Math.max(0, Math.floor(sx + (col + 0.5) * (sw / outW))))
            const sIdx = (srcY * sourceWidth + srcX) * 4
            const dIdx = (dstY * width + dstX) * 4
            buf[dIdx] = sourceBuffer[sIdx]
            buf[dIdx + 1] = sourceBuffer[sIdx + 1]
            buf[dIdx + 2] = sourceBuffer[sIdx + 2]
            buf[dIdx + 3] = sourceBuffer[sIdx + 3]
          }
        }
      },
      fillText() {},
      createImageData(sw, sh): ImageDataLike {
        return { width: sw, height: sh, data: new Uint8ClampedArray(sw * sh * 4) }
      },
      getImageData(sx, sy, sw, sh): ImageDataLike {
        const out = new Uint8ClampedArray(sw * sh * 4)
        for (let row = 0; row < sh; row += 1) {
          const srcY = sy + row
          if (srcY < 0 || srcY >= height) continue
          for (let col = 0; col < sw; col += 1) {
            const srcX = sx + col
            if (srcX < 0 || srcX >= width) continue
            const sIdx = (srcY * width + srcX) * 4
            const dIdx = (row * sw + col) * 4
            out[dIdx] = buf[sIdx]
            out[dIdx + 1] = buf[sIdx + 1]
            out[dIdx + 2] = buf[sIdx + 2]
            out[dIdx + 3] = buf[sIdx + 3]
          }
        }
        return { width: sw, height: sh, data: out }
      },
      putImageData(imgData, dx, dy) {
        for (let row = 0; row < imgData.height; row += 1) {
          const dstY = dy + row
          if (dstY < 0 || dstY >= height) continue
          for (let col = 0; col < imgData.width; col += 1) {
            const dstX = dx + col
            if (dstX < 0 || dstX >= width) continue
            const sIdx = (row * imgData.width + col) * 4
            const dIdx = (dstY * width + dstX) * 4
            buf[dIdx] = imgData.data[sIdx]
            buf[dIdx + 1] = imgData.data[sIdx + 1]
            buf[dIdx + 2] = imgData.data[sIdx + 2]
            buf[dIdx + 3] = imgData.data[sIdx + 3]
          }
        }
      },
    }

    return {
      width,
      height,
      getContext: (id) => (id === '2d' ? ctx : null),
      convertToBlob: async (opts) => new Blob([new Uint8Array(128)], { type: opts?.type ?? 'image/png' }),
    }
  }

  return { createCanvas, buffers, drawCalls }
}

describe('lanczos3Kernel', () => {
  it('evaluates exact center, symmetry, zero crossings, lobes, and compact support', () => {
    expect(lanczos3Kernel(0)).toBe(1)
    expect(lanczos3Kernel(0.5)).toBeCloseTo(lanczos3Kernel(-0.5), 10)
    expect(lanczos3Kernel(1.5)).toBeCloseTo(lanczos3Kernel(-1.5), 10)
    expect(Math.abs(lanczos3Kernel(1))).toBeLessThan(1e-12)
    expect(Math.abs(lanczos3Kernel(2))).toBeLessThan(1e-12)
    expect(lanczos3Kernel(3)).toBe(0)
    expect(lanczos3Kernel(-3)).toBe(0)
    expect(lanczos3Kernel(4.2)).toBe(0)
    expect(lanczos3Kernel(Number.NaN)).toBe(0)

    // Negative first side lobe (1 < |x| < 2) and positive second lobe (2 < |x| < 3)
    expect(lanczos3Kernel(1.5)).toBeLessThan(0)
    expect(lanczos3Kernel(2.5)).toBeGreaterThan(0)
  })
})

describe('lanczos3DownscaleImageData', () => {
  it('preserves uniform solid RGBA colors exactly across arbitrary downscale factors', async () => {
    const srcW = 64
    const srcH = 48
    const data = new Uint8ClampedArray(srcW * srcH * 4)
    for (let i = 0; i < srcW * srcH; i += 1) {
      data[i * 4] = 42
      data[i * 4 + 1] = 173
      data[i * 4 + 2] = 229
      data[i * 4 + 3] = 255
    }

    const out = await lanczos3DownscaleImageData({ width: srcW, height: srcH, data }, 19, 13)
    expect(out.width).toBe(19)
    expect(out.height).toBe(13)
    for (let i = 0; i < 19 * 13; i += 1) {
      expect(out.data[i * 4]).toBe(42)
      expect(out.data[i * 4 + 1]).toBe(173)
      expect(out.data[i * 4 + 2]).toBe(229)
      expect(out.data[i * 4 + 3]).toBe(255)
    }
  })

  it('avoids aliasing on fine high-frequency stripes and preserves sharper step edges than naive sampling', async () => {
    // 1) Alternating 2px black / 2px white vertical stripes (64x16 -> 16x4):
    // Naive point sampling at pixel centers hits only one phase (all 0 or all 255),
    // whereas Lanczos-3 low-pass anti-aliasing converges smoothly near mid-gray (~128).
    const stripeW = 64
    const stripeH = 16
    const stripes = new Uint8ClampedArray(stripeW * stripeH * 4)
    for (let y = 0; y < stripeH; y += 1) {
      for (let x = 0; x < stripeW; x += 1) {
        const v = (x >> 1) % 2 === 0 ? 0 : 255
        const idx = (y * stripeW + x) * 4
        stripes[idx] = v
        stripes[idx + 1] = v
        stripes[idx + 2] = v
        stripes[idx + 3] = 255
      }
    }

    const downStripes = await lanczos3DownscaleImageData(
      { width: stripeW, height: stripeH, data: stripes },
      16,
      4,
    )
    let interiorSum = 0
    let interiorCount = 0
    for (let x = 3; x < 13; x += 1) {
      const lum = downStripes.data[(2 * 16 + x) * 4]
      expect(lum).toBeGreaterThan(100)
      expect(lum).toBeLessThan(155)
      interiorSum += lum
      interiorCount += 1
    }
    expect(interiorSum / interiorCount).toBeCloseTo(127.5, -1)

    // 2) Crisp vertical step edge (left half 20, right half 235) downscaled 4x (80x16 -> 20x4):
    // Verify high edge gradient right across the boundary x=9 -> x=10.
    const edgeW = 80
    const edgeH = 16
    const edgeData = new Uint8ClampedArray(edgeW * edgeH * 4)
    for (let y = 0; y < edgeH; y += 1) {
      for (let x = 0; x < edgeW; x += 1) {
        const v = x < 40 ? 20 : 235
        const idx = (y * edgeW + x) * 4
        edgeData[idx] = v
        edgeData[idx + 1] = v
        edgeData[idx + 2] = v
        edgeData[idx + 3] = 255
      }
    }

    const downEdge = await lanczos3DownscaleImageData(
      { width: edgeW, height: edgeH, data: edgeData },
      20,
      4,
    )
    const leftVal = downEdge.data[(2 * 20 + 9) * 4]
    const rightVal = downEdge.data[(2 * 20 + 10) * 4]
    expect(leftVal).toBeLessThan(40)
    expect(rightVal).toBeGreaterThan(215)
    expect(rightVal - leftVal).toBeGreaterThan(180)
  })

  it('uses premultiplied alpha so bright or mid-tone sprites on transparent black never develop dark fringes', async () => {
    const srcW = 64
    const srcH = 64
    const rgba = new Uint8ClampedArray(srcW * srcH * 4)

    // Centered opaque coral-red square (240, 80, 40, 255) over transparent black (0, 0, 0, 0)
    for (let y = 17; y <= 46; y += 1) {
      for (let x = 17; x <= 46; x += 1) {
        const idx = (y * srcW + x) * 4
        rgba[idx] = 240
        rgba[idx + 1] = 80
        rgba[idx + 2] = 40
        rgba[idx + 3] = 255
      }
    }

    const down = await lanczos3DownscaleImageData({ width: srcW, height: srcH, data: rgba }, 24, 24)
    let sawSemiTransparent = false

    for (let i = 0; i < 24 * 24; i += 1) {
      const idx = i * 4
      const r = down.data[idx]
      const g = down.data[idx + 1]
      const b = down.data[idx + 2]
      const a = down.data[idx + 3]

      if (a === 0) {
        expect(r).toBe(0)
        expect(g).toBe(0)
        expect(b).toBe(0)
      } else {
        if (a < 255) sawSemiTransparent = true
        // Without premultiplication, semi-transparent edges would darken toward (0,0,0).
        expect(r).toBeGreaterThanOrEqual(235)
        expect(r).toBeLessThanOrEqual(245)
        expect(g).toBeGreaterThanOrEqual(75)
        expect(g).toBeLessThanOrEqual(85)
        expect(b).toBeGreaterThanOrEqual(35)
        expect(b).toBeLessThanOrEqual(45)
      }
    }

    expect(sawSemiTransparent).toBe(true)
  })

  it('honors AbortSignal and handles large yielding buffers (> 500_000 px)', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      lanczos3DownscaleImageData(
        { width: 16, height: 16, data: new Uint8ClampedArray(16 * 16 * 4) },
        8,
        8,
        { signal: controller.signal },
      ),
    ).rejects.toThrow(/abort/i)

    // 800x700 = 560,000 px (> 500,000 threshold) exercises the async yielding loop cleanly
    const bigW = 800
    const bigH = 700
    const bigData = new Uint8ClampedArray(bigW * bigH * 4)
    for (let i = 0; i < bigW * bigH; i += 1) {
      bigData[i * 4] = 90
      bigData[i * 4 + 1] = 180
      bigData[i * 4 + 2] = 60
      bigData[i * 4 + 3] = 255
    }
    const bigOut = await lanczos3DownscaleImageData({ width: bigW, height: bigH, data: bigData }, 40, 35)
    expect(bigOut.width).toBe(40)
    expect(bigOut.height).toBe(35)
    expect(bigOut.data[0]).toBe(90)
    expect(bigOut.data[1]).toBe(180)
    expect(bigOut.data[2]).toBe(60)
    expect(bigOut.data[3]).toBe(255)
  })
})

describe('drawHighQualityResized', () => {
  it('downscales via Lanczos-3 on pixel-capable canvases and composites transparent edges cleanly over solid backgrounds', async () => {
    const srcW = 64
    const srcH = 64
    const sourcePixels = new Uint8ClampedArray(srcW * srcH * 4)

    // Red foreground square on transparent canvas
    for (let y = 16; y < 48; y += 1) {
      for (let x = 16; x < 48; x += 1) {
        const idx = (y * srcW + x) * 4
        sourcePixels[idx] = 220
        sourcePixels[idx + 1] = 20
        sourcePixels[idx + 2] = 20
        sourcePixels[idx + 3] = 255
      }
    }

    const harness = createPixelBlitCanvasFactory(sourcePixels, srcW, srcH)
    const mockSource = { width: srcW, height: srcH, label: 'sprite.png' }

    const outCanvas = await drawHighQualityResized(
      mockSource,
      { x: 0, y: 0, width: srcW, height: srcH },
      16,
      16,
      {
        createCanvas: harness.createCanvas,
        background: '#ffffff',
      },
    )

    expect(outCanvas.width).toBe(16)
    expect(outCanvas.height).toBe(16)
    // Target canvas (index 0) received putImageData (not fallback drawImage); temp canvas (index 1) blitted source
    expect(harness.drawCalls[0]).toBe(0)
    expect(harness.drawCalls[1]).toBe(1)

    const outBuf = harness.buffers[0].data
    // Outer corner is pure opaque white from background fill
    expect(outBuf[0]).toBe(255)
    expect(outBuf[1]).toBe(255)
    expect(outBuf[2]).toBe(255)
    expect(outBuf[3]).toBe(255)

    // Center pixel is crisp red foreground
    const centerIdx = (8 * 16 + 8) * 4
    expect(outBuf[centerIdx]).toBeGreaterThanOrEqual(215)
    expect(outBuf[centerIdx + 1]).toBeLessThanOrEqual(25)
    expect(outBuf[centerIdx + 2]).toBeLessThanOrEqual(25)
    expect(outBuf[centerIdx + 3]).toBe(255)
  })

  it('gracefully falls back to standard drawImage when canvases lack pixel APIs, return empty data, or do not downscale', async () => {
    // 1) Lightweight fake canvas lacking getImageData/putImageData
    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const source = { width: 400, height: 200, label: 'photo.png' }

    const resized = await drawHighQualityResized(
      source,
      { x: 0, y: 0, width: 400, height: 200 },
      100,
      50,
      { createCanvas, forceOpaqueFallback: '#ffffff' },
    )
    expect(resized.width).toBe(100)
    expect(resized.height).toBe(50)
    expect(canvases).toHaveLength(1)
    expect(canvases[0].fillRects).toHaveLength(1)
    expect(canvases[0].draws).toHaveLength(1)

    // 2) Fake canvas whose getImageData returns an empty buffer
    const emptyPixelBase = createRecordingCanvasFactory()
    const emptyDataFactory: CanvasFactory = (w, h) => {
      const base = emptyPixelBase.createCanvas(w, h)
      const baseCtx = base.getContext('2d')!
      const wrappedCtx: CanvasContextLike = Object.assign(baseCtx, {
        getImageData: () => ({ width: 0, height: 0, data: new Uint8ClampedArray(0) }),
        putImageData: () => {},
      })
      return {
        ...base,
        getContext: (id: '2d') => (id === '2d' ? wrappedCtx : null),
      }
    }

    const fallbackCanvas = await drawHighQualityResized(
      source,
      { x: 0, y: 0, width: 400, height: 200 },
      100,
      50,
      { createCanvas: emptyDataFactory },
    )
    expect(fallbackCanvas.width).toBe(100)
    expect(fallbackCanvas.height).toBe(50)
    expect(emptyPixelBase.canvases[0].draws).toHaveLength(1)

    // 3) Upscaling on pixel-capable canvas skips Lanczos-3 temp canvas and calls drawImage directly
    const srcBuf = new Uint8ClampedArray(16 * 16 * 4)
    const upscaleHarness = createPixelBlitCanvasFactory(srcBuf, 16, 16)
    await drawHighQualityResized(
      { width: 16, height: 16, label: 'icon.png' },
      { x: 0, y: 0, width: 16, height: 16 },
      32,
      32,
      { createCanvas: upscaleHarness.createCanvas },
    )
    expect(upscaleHarness.buffers).toHaveLength(1)
    expect(upscaleHarness.drawCalls[0]).toBe(1)
  })

  it('wires Lanczos-3 into transformImage for downscaling resize and crop modes while preserving removeSolidBackdrop', async () => {
    const srcW = 64
    const srcH = 64
    const whiteBgWithBlueSubject = new Uint8ClampedArray(srcW * srcH * 4)
    for (let y = 0; y < srcH; y += 1) {
      for (let x = 0; x < srcW; x += 1) {
        const idx = (y * srcW + x) * 4
        const inSubject = x >= 16 && x < 48 && y >= 16 && y < 48
        whiteBgWithBlueSubject[idx] = inSubject ? 20 : 255
        whiteBgWithBlueSubject[idx + 1] = inSubject ? 90 : 255
        whiteBgWithBlueSubject[idx + 2] = inSubject ? 230 : 255
        whiteBgWithBlueSubject[idx + 3] = 255
      }
    }

    const resizeHarness = createPixelBlitCanvasFactory(whiteBgWithBlueSubject, srcW, srcH)
    const item = makeMockImageItem({ id: 'hero', name: 'hero.png', width: srcW, height: srcH })

    const resized = await transformImage(item, {
      mode: 'resize',
      resize: { width: 32, height: 32 },
      format: 'image/png',
      removeSolidBackdrop: true,
      createCanvas: resizeHarness.createCanvas,
    })

    expect(resized.width).toBe(32)
    expect(resized.height).toBe(32)
    // Lanczos-3 path used (target canvas received putImageData, not direct drawImage)
    expect(resizeHarness.drawCalls[0]).toBe(0)
    expect(resizeHarness.drawCalls[1]).toBe(1)
    // removeSolidBackdrop still cleared the white outer corners to transparent while keeping subject opaque
    const out = resizeHarness.buffers[0].data
    expect(out[3]).toBeLessThan(10)
    expect(out[(16 * 32 + 16) * 4 + 3]).toBeGreaterThanOrEqual(250)

    // Crop + downscale also takes the Lanczos-3 path cleanly
    const cropHarness = createPixelBlitCanvasFactory(whiteBgWithBlueSubject, srcW, srcH)
    const cropped = await transformImage(item, {
      mode: 'crop',
      crop: {
        rect: { x: 0.25, y: 0.25, width: 0.5, height: 0.5 },
        outputWidth: 16,
        outputHeight: 16,
      },
      format: 'image/jpeg',
      createCanvas: cropHarness.createCanvas,
    })
    expect(cropped.width).toBe(16)
    expect(cropped.height).toBe(16)
    expect(cropHarness.drawCalls[0]).toBe(0)
    expect(cropHarness.drawCalls[1]).toBe(1)
    const cropCenter = (8 * 16 + 8) * 4
    expect(cropHarness.buffers[0].data[cropCenter]).toBeLessThan(30)
    expect(cropHarness.buffers[0].data[cropCenter + 2]).toBeGreaterThan(220)
  })
})

describe('detectTrimMarginRect', () => {
  it('detects significant white margins around a centered 20%-width subject with exact breathing padding', () => {
    const w = 1000
    const h = 1000
    const rgba = new Uint8ClampedArray(w * h * 4)

    // Fill pure white backdrop
    for (let i = 0; i < w * h; i += 1) {
      rgba[i * 4] = 255
      rgba[i * 4 + 1] = 255
      rgba[i * 4 + 2] = 255
      rgba[i * 4 + 3] = 255
    }

    // Centered 20% width (200px) x 50% height (500px) subject (e.g. ancient_soldier proportions)
    for (let y = 250; y < 750; y += 1) {
      for (let x = 400; x < 600; x += 1) {
        const idx = (y * w + x) * 4
        rgba[idx] = 65
        rgba[idx + 1] = 52
        rgba[idx + 2] = 44
        rgba[idx + 3] = 255
      }
    }

    const analysis = detectTrimMarginRect(rgba, w, h)
    // pad = round(max(200, 500) * 0.02) = 10
    expect(analysis.changed).toBe(true)
    expect(analysis.marginKind).toBe('solid')
    expect(analysis.hasSignificantMargins).toBe(true)
    expect(analysis.originalWidth).toBe(1000)
    expect(analysis.originalHeight).toBe(1000)
    expect(analysis.trimRect).toEqual({ x: 390, y: 240, width: 220, height: 520 })
    expect(analysis.marginAreaRatio).toBeCloseTo(1 - (220 * 520) / 1_000_000, 6)
  })

  it('detects transparent outer margins on RGBA sprites and clamps breathing padding to image bounds', () => {
    const w = 200
    const h = 200
    const rgba = new Uint8ClampedArray(w * h * 4)

    // Subject placed close to top edge (y=2..81, x=60..139) so top padding clamps cleanly to 0
    for (let y = 2; y <= 81; y += 1) {
      for (let x = 60; x <= 139; x += 1) {
        const idx = (y * w + x) * 4
        rgba[idx] = 30
        rgba[idx + 1] = 160
        rgba[idx + 2] = 240
        rgba[idx + 3] = 255
      }
    }

    const analysis = detectTrimMarginRect(rgba, w, h, { paddingRatio: 0.05 })
    // subjectW = 80, subjectH = 80 -> pad = round(80 * 0.05) = 4
    // trimY = max(0, 2 - 4) = 0, trimBottom = min(200, 82 + 4) = 86
    // trimX = 60 - 4 = 56, trimRight = 140 + 4 = 144 -> width = 88
    expect(analysis.changed).toBe(true)
    expect(analysis.marginKind).toBe('transparent')
    expect(analysis.hasSignificantMargins).toBe(true)
    expect(analysis.trimRect).toEqual({ x: 56, y: 0, width: 88, height: 86 })
  })

  it('does NOT trim full-bleed gradient or noisy photos', () => {
    const w = 160
    const h = 120

    // 1) Smooth RGB gradient across full frame
    const gradient = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const idx = (y * w + x) * 4
        gradient[idx] = Math.round((x / (w - 1)) * 255)
        gradient[idx + 1] = Math.round((y / (h - 1)) * 255)
        gradient[idx + 2] = 128
        gradient[idx + 3] = 255
      }
    }
    const gradRes = detectTrimMarginRect(gradient, w, h)
    expect(gradRes).toEqual({
      trimRect: { x: 0, y: 0, width: w, height: h },
      originalWidth: w,
      originalHeight: h,
      marginAreaRatio: 0,
      hasSignificantMargins: false,
      marginKind: 'none',
      changed: false,
    })

    // 2) Deterministic pseudo-random noisy photo
    const noisy = new Uint8ClampedArray(w * h * 4)
    let seed = 1337
    const nextByte = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      return (seed >>> 16) & 0xff
    }
    for (let i = 0; i < w * h; i += 1) {
      noisy[i * 4] = nextByte()
      noisy[i * 4 + 1] = nextByte()
      noisy[i * 4 + 2] = nextByte()
      noisy[i * 4 + 3] = 255
    }
    const noisyRes = detectTrimMarginRect(noisy, w, h)
    expect(noisyRes.changed).toBe(false)
    expect(noisyRes.marginKind).toBe('none')
    expect(noisyRes.hasSignificantMargins).toBe(false)
    expect(noisyRes.trimRect).toEqual({ x: 0, y: 0, width: w, height: h })
  })

  it('guards against blank frames, tiny specks (< 8px or < 1% area), and distinguishes minor vs significant margins', () => {
    const w = 200
    const h = 200

    // Blank white canvas -> unchanged
    const blank = new Uint8ClampedArray(w * h * 4).fill(255)
    expect(detectTrimMarginRect(blank, w, h).changed).toBe(false)

    // Tiny 5x5 speck (< 8px) -> unchanged
    const tinySpeck = new Uint8ClampedArray(blank)
    for (let y = 98; y < 103; y += 1) {
      for (let x = 98; x < 103; x += 1) {
        const idx = (y * w + x) * 4
        tinySpeck[idx] = 0
        tinySpeck[idx + 1] = 0
        tinySpeck[idx + 2] = 0
      }
    }
    expect(detectTrimMarginRect(tinySpeck, w, h).changed).toBe(false)

    // 10x10 subject on 200x200 = 100 / 40,000 = 0.25% (< 1% area guard) -> unchanged
    const subOnePercent = new Uint8ClampedArray(blank)
    for (let y = 95; y < 105; y += 1) {
      for (let x = 95; x < 105; x += 1) {
        const idx = (y * w + x) * 4
        subOnePercent[idx] = 20
        subOnePercent[idx + 1] = 20
        subOnePercent[idx + 2] = 20
      }
    }
    expect(detectTrimMarginRect(subOnePercent, w, h).changed).toBe(false)

    // Small 10px margin around 180x180 subject -> changed=true, hasSignificantMargins=false (< 0.35)
    const smallMargin = new Uint8ClampedArray(blank)
    for (let y = 10; y < 190; y += 1) {
      for (let x = 10; x < 190; x += 1) {
        const idx = (y * w + x) * 4
        smallMargin[idx] = 40
        smallMargin[idx + 1] = 100
        smallMargin[idx + 2] = 180
      }
    }
    const minorRes = detectTrimMarginRect(smallMargin, w, h)
    expect(minorRes.changed).toBe(true)
    expect(minorRes.marginKind).toBe('solid')
    expect(minorRes.hasSignificantMargins).toBe(false)
    expect(minorRes.marginAreaRatio).toBeGreaterThan(0)
    expect(minorRes.marginAreaRatio).toBeLessThan(0.35)
  })
})
