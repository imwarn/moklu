/**
 * [INPUT]: depends on vitest, jszip, ./idPhotoSpecs, ./portraitMatting, ./portraitMattingMath, ./idPhotoBoundaryRefine, ./idPhotoEngine, and ./testHelpers
 * [OUTPUT]: verifies ID photo presets, O(N) Guided Filter, exact O(N) 2D Euclidean Distance Transform (edt2D), Exclusion-Band background estimation, scene-linear ridge color decontamination, border-connected studio backdrop matting, white-to-red anti-halo compositing, portrait framing/cropping, exact-dimension exam target-KB binary search, trio ZIP, and 300 DPI 4R & A4 print sheets
 * [POS]: unit test suite for the ID photo & portrait matting engine in src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import JSZip from 'jszip'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildLocalBackgroundGrid,
  refineCroppedBoundaryMatte,
  sampleLocalBackgroundRgb,
} from './idPhotoBoundaryRefine'
import {
  composeIdPhotoPrintSheet,
  composeIdPhotoTrioZip,
  computeIdPhotoCropSourceRect,
  computeIdPhotoSheetLayout,
  detectPortraitFramingFromAlpha,
  renderIdPhoto,
} from './idPhotoEngine'
import {
  ID_PHOTO_BACKGROUNDS,
  ID_PHOTO_SPECS,
  findIdPhotoSpec,
  getOrderedIdPhotoSpecs,
  mmToPixels,
} from './idPhotoSpecs'
import {
  computePureBackdropAlpha,
  decontaminatePixelRgb,
  estimateOuterBackgroundRgb,
  extractPortraitMatte,
  guidedFilterAlpha,
  resetPortraitMattingCache,
  setPortraitMattingOverride,
} from './portraitMatting'
import {
  adaptiveGuidedFilterAlpha,
  computeExclusionBandRadius,
  edt2D,
  linearToSrgbByte,
  srgbByteToLinear,
} from './portraitMattingMath'
import { createRecordingCanvasFactory, makeMockImageItem } from './testHelpers'
import type { PortraitMatteData } from './types'

afterEach(() => {
  resetPortraitMattingCache()
})

function buildSyntheticStudioPortrait(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4)

  // Fill pure white studio backdrop (#FFFFFF)
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4
    rgba[idx] = 255
    rgba[idx + 1] = 255
    rgba[idx + 2] = 255
    rgba[idx + 3] = 255
  }

  const cx = width * 0.5
  const headCy = height * 0.34
  const headRx = width * 0.16
  const headRy = height * 0.17

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4

      // Dark shoulders touching bottom edge (middle 60%)
      const inShoulders = y >= height * 0.62 && Math.abs(x - cx) <= width * 0.32
      // Head ellipse (skin tone)
      const dx = (x - cx) / headRx
      const dy = (y - headCy) / headRy
      const inHead = dx * dx + dy * dy <= 1

      if (inShoulders) {
        rgba[idx] = 35
        rgba[idx + 1] = 42
        rgba[idx + 2] = 56
      }
      if (inHead) {
        rgba[idx] = 215
        rgba[idx + 1] = 168
        rgba[idx + 2] = 142
      }

      // Interior white shirt collar surrounded by dark blazer (must stay opaque!)
      const inCollar =
        y >= Math.round(height * 0.72) &&
        y <= Math.round(height * 0.84) &&
        Math.abs(x - cx) <= Math.round(width * 0.06)
      if (inCollar) {
        rgba[idx] = 255
        rgba[idx + 1] = 255
        rgba[idx + 2] = 255
      }

      // Interior white sclera inside face (must stay opaque!)
      const inLeftEye =
        Math.abs(y - Math.round(headCy - height * 0.02)) <= 2 &&
        Math.abs(x - Math.round(cx - width * 0.05)) <= 3
      if (inLeftEye) {
        rgba[idx] = 254
        rgba[idx + 1] = 254
        rgba[idx + 2] = 254
      }
    }
  }

  return rgba
}

describe('idPhotoSpecs', () => {
  it('converts millimeters to 300 DPI pixels accurately', () => {
    expect(mmToPixels(25, 300)).toBe(295)
    expect(mmToPixels(35, 300)).toBe(413)
    expect(mmToPixels(49, 300)).toBe(579)
    expect(mmToPixels(30, 300)).toBe(354)
    expect(mmToPixels(40, 300)).toBe(472)
  })

  it('exposes all 13 canonical presets and orders them by locale', () => {
    const expectedIds = [
      'cn-1inch',
      'cn-2inch',
      'cn-small-1inch',
      'cn-exam',
      'cn-passport',
      'us-passport',
      'schengen-visa',
      'uk-passport',
      'jp-rirekisho',
      'jp-mynumber',
      'kr-passport',
      'kr-resume',
      'resume-headshot',
    ]

    expect(ID_PHOTO_SPECS.length).toBe(expectedIds.length)
    for (const id of expectedIds) {
      expect(findIdPhotoSpec(id)?.id).toBe(id)
    }
    expect(findIdPhotoSpec('cn-exam')?.recommendedMaxKb).toBe(30)
    expect(findIdPhotoSpec('us-passport')?.widthPx).toBe(600)
    expect(findIdPhotoSpec('us-passport')?.heightPx).toBe(600)

    expect(getOrderedIdPhotoSpecs('zh')[0].id).toBe('cn-1inch')
    expect(getOrderedIdPhotoSpecs('en')[0].id).toBe('us-passport')
    expect(getOrderedIdPhotoSpecs('ja')[0].id).toBe('jp-rirekisho')
    expect(getOrderedIdPhotoSpecs('ko')[0].id).toBe('kr-passport')
    expect(ID_PHOTO_BACKGROUNDS.length).toBeGreaterThanOrEqual(6)
  })
})

describe('portraitMatting & edt2D exclusion-band math', () => {
  it('edt2D computes exact squared 2D Euclidean distances and Voronoi nearest-seed indices in O(N) time', () => {
    const w = 17
    const h = 15
    const seeds = new Uint8Array(w * h)
    const seedCoords: ReadonlyArray<readonly [number, number]> = [
      [2, 3],
      [13, 2],
      [8, 11],
      [14, 13],
    ]
    for (const [sx, sy] of seedCoords) {
      seeds[sy * w + sx] = 1
    }

    const { distSq, nearestIdx } = edt2D(seeds, w, h)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x
        let bruteMin = Number.POSITIVE_INFINITY
        for (const [sx, sy] of seedCoords) {
          const d2 = (x - sx) * (x - sx) + (y - sy) * (y - sy)
          if (d2 < bruteMin) bruteMin = d2
        }
        expect(distSq[i]).toBe(bruteMin)

        const ni = nearestIdx[i]
        expect(ni).toBeGreaterThanOrEqual(0)
        expect(seeds[ni]).toBe(1)
        const nx = ni % w
        const ny = (ni - nx) / w
        expect((x - nx) * (x - nx) + (y - ny) * (y - ny)).toBe(bruteMin)
      }
    }

    // Degenerate empty-seed guard returns +Infinity and -1
    const empty = edt2D(new Uint8Array(12), 4, 3)
    expect(empty.distSq[0]).toBe(Number.POSITIVE_INFINITY)
    expect(empty.nearestIdx[0]).toBe(-1)
    expect(computeExclusionBandRadius(2048, 1536)).toBe(13)
    expect(computeExclusionBandRadius(64, 64)).toBe(2)
  })

  it('Exclusion Band shields estimateOuterBackgroundRgb and buildLocalBackgroundGrid from dark stray-hair spill', () => {
    const w = 96
    const h = 96
    const rgba = new Uint8ClampedArray(w * h * 4)
    const alpha = new Float32Array(w * h)

    // True clean studio wall is pure bright ivory [244, 242, 238].
    // Portrait core occupies [30..65, 28..95] with dark hair [28, 24, 22].
    // A 4px wispy upsampled hair-spill halo just outside the contour (distance 1..4px) has
    // low alpha = 0.012 (< 0.025!) yet dark contaminated RGB [92, 88, 86].
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x
        const p = i * 4
        const inCore = x >= 30 && x <= 65 && y >= 28
        const inSpillRing = !inCore && x >= 25 && x <= 70 && y >= 23

        if (inCore) {
          rgba[p] = 28
          rgba[p + 1] = 24
          rgba[p + 2] = 22
          alpha[i] = 1
        } else if (inSpillRing) {
          rgba[p] = 92
          rgba[p + 1] = 88
          rgba[p + 2] = 86
          alpha[i] = 0.012
        } else {
          rgba[p] = 244
          rgba[p + 1] = 242
          rgba[p + 2] = 238
          alpha[i] = 0
        }
        rgba[p + 3] = 255
      }
    }

    // With 6px Exclusion Band, contaminated alpha=0.012 spill ring is completely excluded
    const cleanEst = estimateOuterBackgroundRgb(rgba, w, h, alpha, 6)
    expect(cleanEst).toEqual([244, 242, 238])

    const gridWithBand = buildLocalBackgroundGrid(rgba, alpha, w, h, 12, 12, 6)
    const gridNoBand = buildLocalBackgroundGrid(rgba, alpha, w, h, 12, 12, 0)

    // Sample right at the left hair contour (x = 27 / 96 = 0.28, y = 0.5)
    const sampledWithBand = sampleLocalBackgroundRgb(gridWithBand, 27 / w, 0.5)
    const sampledNoBand = sampleLocalBackgroundRgb(gridNoBand, 27 / w, 0.5)

    // Exclusion Band preserves the true ~244 wall brightness; 0px band gets dragged down by dark hair spill
    expect(sampledWithBand[0]).toBeGreaterThanOrEqual(242)
    expect(sampledWithBand[0] - sampledNoBand[0]).toBeGreaterThan(20)
  })

  it('recovers true dark hair color from scene-linear optical sensor blends without gamma-curve gray halos', () => {
    // Exact 8-bit round-trip LUT accuracy check
    for (let c = 0; c <= 255; c += 1) {
      expect(Math.round(linearToSrgbByte(srgbByteToLinear(c)))).toBe(c)
    }

    // True optical camera mix in linear radiance:
    // Dark hair F_srgb = [36, 30, 28], bright white wall B_srgb = [255, 255, 255], true coverage alpha = 0.5.
    // Because of Gamma 2.2, 50% linear radiance encodes to sRGB ~[189, 189, 188] (NOT sRGB 146!).
    const trueHair: readonly [number, number, number] = [36, 30, 28]
    const whiteWall: readonly [number, number, number] = [255, 255, 255]
    const alpha = 0.5

    const exactSensor = trueHair.map((c, idx) =>
      linearToSrgbByte(alpha * srgbByteToLinear(c) + (1 - alpha) * srgbByteToLinear(whiteWall[idx])),
    )
    const exactRecovered = decontaminatePixelRgb(
      exactSensor[0],
      exactSensor[1],
      exactSensor[2],
      alpha,
      whiteWall,
      1,
      trueHair,
    )
    expect(exactRecovered[0]).toBeCloseTo(trueHair[0], 2)
    expect(exactRecovered[1]).toBeCloseTo(trueHair[1], 2)
    expect(exactRecovered[2]).toBeCloseTo(trueHair[2], 2)

    // With 8-bit rounded JPEG bytes [189, 189, 188]:
    const sensorR = Math.round(exactSensor[0])
    const sensorG = Math.round(exactSensor[1])
    const sensorB = Math.round(exactSensor[2])
    expect(sensorR).toBeGreaterThanOrEqual(188)

    // Naive gamma-space unmixing yields (189 - 127.5) / 0.5 = 123 (an ~87-level bright gray halo!).
    const naiveGammaR = (sensorR - (1 - alpha) * whiteWall[0]) / alpha
    expect(naiveGammaR).toBeGreaterThan(120)

    // Scene-linear unmixing stays strictly dark within 8-bit shadow slope tolerance (<= 10 vs ~90 halo):
    const [unmixedR, unmixedG, unmixedB] = decontaminatePixelRgb(
      sensorR,
      sensorG,
      sensorB,
      alpha,
      whiteWall,
      1,
      trueHair,
    )
    expect(Math.abs(unmixedR - trueHair[0])).toBeLessThanOrEqual(10)
    expect(Math.abs(unmixedG - trueHair[1])).toBeLessThanOrEqual(10)
    expect(Math.abs(unmixedB - trueHair[2])).toBeLessThanOrEqual(10)
    expect(naiveGammaR - unmixedR).toBeGreaterThan(80)

    // Low-alpha wispy tip (alpha = 0.12) with ridge prior stays anchored to true hair without noise blow-up
    const noisyTipR = Math.min(255, Math.round(exactSensor[0]) + 45)
    const [tipR] = decontaminatePixelRgb(noisyTipR, noisyTipR, noisyTipR, 0.12, whiteWall, 1, trueHair)
    expect(tipR).toBeLessThan(65)
  })

  it('guidedFilterAlpha snaps blurred boundary alpha cleanly to sharp luminance edges in O(N) time', () => {
    const w = 128
    const h = 128
    const guide = new Uint8ClampedArray(w * h * 4)
    const noisyAlpha = new Float32Array(w * h)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const idx = (y * w + x) * 4
        const isHair = x >= 64
        guide[idx] = isHair ? 30 : 250
        guide[idx + 1] = isHair ? 28 : 250
        guide[idx + 2] = isHair ? 26 : 250
        guide[idx + 3] = 255

        // Soft blurry raw alpha spanning 10px around x=64
        const t = Math.max(0, Math.min(1, (x - 59) / 10))
        noisyAlpha[y * w + x] = t
      }
    }

    const startMs = performance.now()
    const refined = guidedFilterAlpha(guide, noisyAlpha, w, h, 4, 1e-3)
    const elapsedMs = performance.now() - startMs

    expect(elapsedMs).toBeLessThan(150)
    // Sharp edge snapping directly across the luminance jump at x=63 (backdrop) -> x=64 (hair)
    expect(refined[64 * w + 63]).toBeLessThan(noisyAlpha[64 * w + 63] - 0.15)
    expect(refined[64 * w + 64]).toBeGreaterThan(noisyAlpha[64 * w + 64] + 0.15)
    expect(refined[64 * w + 64] - refined[64 * w + 63]).toBeGreaterThan(0.4)
    // Pure regions stay clean
    expect(refined[64 * w + 10]).toBeLessThan(0.01)
    expect(refined[64 * w + 110]).toBeGreaterThan(0.99)
  })

  it('computePureBackdropAlpha removes outer white backdrop while preserving interior white eyes and collar', () => {
    const w = 120
    const h = 160
    const rgba = buildSyntheticStudioPortrait(w, h)

    const bgRgb = estimateOuterBackgroundRgb(rgba, w, h)
    expect(bgRgb[0]).toBeGreaterThanOrEqual(250)
    expect(bgRgb[1]).toBeGreaterThanOrEqual(250)
    expect(bgRgb[2]).toBeGreaterThanOrEqual(250)

    const alpha = computePureBackdropAlpha(rgba, w, h)

    // Top-left corner backdrop must be transparent
    expect(alpha[4 * w + 4]).toBeLessThan(0.05)
    // Top-right corner backdrop must be transparent
    expect(alpha[4 * w + (w - 5)]).toBeLessThan(0.05)
    // Interior white shirt collar surrounded by dark shoulders must stay opaque
    const collarY = Math.round(h * 0.78)
    const collarX = Math.round(w * 0.5)
    expect(alpha[collarY * w + collarX]).toBeGreaterThan(0.92)
    // Interior white sclera inside skin face must stay opaque
    const eyeY = Math.round(h * 0.34 - h * 0.02)
    const eyeX = Math.round(w * 0.5 - w * 0.05)
    expect(alpha[eyeY * w + eyeX]).toBeGreaterThan(0.92)
  })

  it('decontaminates white halo fringe so dark hair composited onto red (#D92B2B) has zero bright white border', async () => {
    const w = 40
    const h = 40
    const sourceRgba = new Uint8ClampedArray(w * h * 4)
    const guidedAlpha = new Float32Array(w * h)

    // Left half: white backdrop [255,255,255] (alpha 0)
    // Column x=20: 50% hair fringe blended with white backdrop
    // Right half: dark hair [36,30,28] (alpha 1)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x
        const idx = i * 4
        if (x < 20) {
          sourceRgba[idx] = 255
          sourceRgba[idx + 1] = 255
          sourceRgba[idx + 2] = 255
          guidedAlpha[i] = 0
        } else if (x === 20) {
          sourceRgba[idx] = 146
          sourceRgba[idx + 1] = 143
          sourceRgba[idx + 2] = 142
          guidedAlpha[i] = 0.5
        } else {
          sourceRgba[idx] = 36
          sourceRgba[idx + 1] = 30
          sourceRgba[idx + 2] = 28
          guidedAlpha[i] = 1
        }
        sourceRgba[idx + 3] = 255
      }
    }

    const [dr, dg, db] = decontaminatePixelRgb(146, 143, 142, 0.5, [255, 255, 255], 0.9)
    expect(dr).toBeLessThan(60)
    expect(dg).toBeLessThan(55)
    expect(db).toBeLessThan(55)

    const matte: PortraitMatteData = {
      width: w,
      height: h,
      sourceRgba,
      guidedAlpha,
      estimatedBgRgb: [255, 255, 255],
      modeUsed: 'ai',
      framing: { centerX: 0.5, centerY: 0.5, zoom: 1, headTopRatio: 0.1, headHeightRatio: 0.6 },
    }

    const decontamFactory = createRecordingCanvasFactory({ pixelBacked: true })
    await renderIdPhoto({
      matte,
      widthPx: w,
      heightPx: h,
      background: '#D92B2B',
      crop: { centerX: 0.5, centerY: 0.5, zoom: 1 },
      decontaminate: 0.92,
      createCanvas: decontamFactory.createCanvas,
    })

    const rawFactory = createRecordingCanvasFactory({ pixelBacked: true })
    await renderIdPhoto({
      matte,
      widthPx: w,
      heightPx: h,
      background: '#D92B2B',
      crop: { centerX: 0.5, centerY: 0.5, zoom: 1 },
      decontaminate: 0,
      createCanvas: rawFactory.createCanvas,
    })

    const edgeIdx = (20 * w + 20) * 4
    const cleanPixels = decontamFactory.canvases[0].pixels!
    const haloPixels = rawFactory.canvases[0].pixels!

    // Without decontamination, green/blue channels spike into a visible pink-white halo (~93)
    expect(haloPixels[edgeIdx + 1]).toBeGreaterThan(85)
    expect(haloPixels[edgeIdx + 2]).toBeGreaterThan(85)
    // With decontamination, green/blue channels stay dark & clean right on the red backdrop (<52)
    expect(cleanPixels[edgeIdx + 1]).toBeLessThan(52)
    expect(cleanPixels[edgeIdx + 2]).toBeLessThan(52)
  })
})

describe('idPhotoEngine', () => {
  it('detects portrait framing from alpha and clamps aspect-locked crop rects', () => {
    const w = 200
    const h = 250
    const alpha = new Float32Array(w * h)

    // Head ellipse centered at (110, 88) with width ~60px, height ~76px, plus wider shoulders below y=145
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const dx = (x - 110) / 30
        const dy = (y - 88) / 38
        const inHead = dx * dx + dy * dy <= 1
        const inNeck = y >= 124 && y < 145 && Math.abs(x - 110) <= 14
        const inShoulders = y >= 145 && Math.abs(x - 110) <= 68
        if (inHead || inNeck || inShoulders) {
          alpha[y * w + x] = 1
        }
      }
    }

    const framing = detectPortraitFramingFromAlpha(alpha, w, h)
    expect(framing.centerX).toBeGreaterThan(0.5)
    expect(framing.centerX).toBeLessThan(0.6)
    expect(framing.headTopRatio).toBeCloseTo(50 / 250, 1)
    expect(framing.zoom).toBeGreaterThan(1.2)

    // Uniform fallback
    const fallback = detectPortraitFramingFromAlpha(new Float32Array(w * h).fill(1), w, h)
    expect(fallback.centerX).toBe(0.5)
    expect(fallback.zoom).toBe(1)

    // Aspect-locked clamped crop rect
    const crop = computeIdPhotoCropSourceRect(800, 1000, 295, 413, {
      centerX: 0.99,
      centerY: 0.01,
      zoom: 1.5,
    })
    expect(crop.x).toBeGreaterThanOrEqual(0)
    expect(crop.y).toBeGreaterThanOrEqual(0)
    expect(crop.x + crop.width).toBeLessThanOrEqual(800.01)
    expect(crop.y + crop.height).toBeLessThanOrEqual(1000.01)
    expect(crop.width / crop.height).toBeCloseTo(295 / 413, 4)
  })

  it('extracts matte with override, hits targetSizeKb without changing pixel dimensions, and exports trio ZIP', async () => {
    const stages: string[] = []
    setPortraitMattingOverride(async (_rgba, width, height) => {
      const out = new Float32Array(width * height)
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          out[y * width + x] = x > width * 0.25 && x < width * 0.75 && y > height * 0.15 ? 1 : 0
        }
      }
      return out
    })

    const factory = createRecordingCanvasFactory({
      blobSizeFor: (format, quality) => {
        if (format === 'image/jpeg') {
          return Math.round(8_000 + (quality ?? 0.92) * 52_000)
        }
        return 90_000
      },
    })

    const mockImage = makeMockImageItem({ width: 120, height: 160, name: 'portrait.jpg' })
    const matte = await extractPortraitMatte(mockImage, {
      mode: 'ai',
      createCanvas: factory.createCanvas,
      onProgress: (stage) => stages.push(stage),
    })

    expect(matte.modeUsed).toBe('ai')
    expect(matte.width).toBe(120)
    expect(matte.height).toBe(160)
    expect(stages).toContain('inferring')
    expect(stages).toContain('refining')

    const rendered = await renderIdPhoto({
      matte,
      widthPx: 295,
      heightPx: 413,
      background: '#438EDB',
      targetSizeKb: 30,
      includeForegroundPng: true,
      filenameStem: 'exam-photo',
      createCanvas: factory.createCanvas,
    })

    expect(rendered.width).toBe(295)
    expect(rendered.height).toBe(413)
    expect(rendered.format).toBe('image/jpeg')
    expect(rendered.filename).toBe('exam-photo.jpg')
    expect(rendered.targetBytesMet).toBe(true)
    expect(rendered.outputBytes).toBeLessThanOrEqual(30 * 1024)
    expect(rendered.appliedQuality).toBeDefined()
    expect(rendered.foregroundPngBlob?.type).toBe('image/png')

    const trio = await composeIdPhotoTrioZip({
      matte,
      widthPx: 295,
      heightPx: 413,
      filenameStem: 'cn-1inch',
      createCanvas: factory.createCanvas,
    })

    expect(trio.items).toHaveLength(3)
    expect(trio.items.map((item) => item.filename)).toEqual([
      'cn-1inch-white.jpg',
      'cn-1inch-blue.jpg',
      'cn-1inch-red.jpg',
    ])

    const zip = await JSZip.loadAsync(await trio.zipBlob.arrayBuffer())
    expect(Object.keys(zip.files).sort()).toEqual([
      'cn-1inch-blue.jpg',
      'cn-1inch-red.jpg',
      'cn-1inch-white.jpg',
    ])
  })

  it('computes 6-inch (4R) and A4 300 DPI print sheets and exports PNG and PDF 1.4', async () => {
    const layout4r = computeIdPhotoSheetLayout(295, 413, '4r-6inch')
    expect(layout4r.paperWidthPx).toBe(1800)
    expect(layout4r.paperHeightPx).toBe(1200)
    expect(layout4r.count).toBeGreaterThanOrEqual(8)
    expect(layout4r.slots).toHaveLength(layout4r.count)

    const layoutA4 = computeIdPhotoSheetLayout(295, 413, 'a4')
    expect(layoutA4.paperWidthPx).toBe(2480)
    expect(layoutA4.paperHeightPx).toBe(3508)
    expect(layoutA4.count).toBe(49)

    const factory = createRecordingCanvasFactory()
    const photoDrawable = { width: 295, height: 413, label: 'id-photo' }

    const pngSheet = await composeIdPhotoPrintSheet({
      photoDrawable,
      photoWidthPx: 295,
      photoHeightPx: 413,
      paper: '4r-6inch',
      cropMarks: true,
      format: 'image/png',
      filenameStem: 'sheet-4r',
      createCanvas: factory.createCanvas,
    })

    expect(pngSheet.format).toBe('image/png')
    expect(pngSheet.filename).toBe('sheet-4r.png')
    expect(pngSheet.count).toBe(layout4r.count)
    expect(factory.canvases[0].draws).toHaveLength(layout4r.count)
    expect(factory.canvases[0].strokeCount).toBe(layout4r.count)

    const pdfSheet = await composeIdPhotoPrintSheet({
      photoDrawable,
      photoWidthPx: 295,
      photoHeightPx: 413,
      paper: 'a4',
      cropMarks: true,
      format: 'application/pdf',
      filenameStem: 'sheet-a4',
      createCanvas: factory.createCanvas,
    })

    expect(pdfSheet.format).toBe('application/pdf')
    expect(pdfSheet.filename).toBe('sheet-a4.pdf')
    expect(pdfSheet.width).toBe(2480)
    expect(pdfSheet.height).toBe(3508)
    expect(pdfSheet.count).toBe(49)

    const pdfText = new TextDecoder().decode(new Uint8Array(await pdfSheet.blob.arrayBuffer()))
    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true)
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(pdfSheet.tightFit).toBe(false)
  })

  it('auto-tiles US 2x2" (600x600px) onto 4R 3x2 tight-fit (6 copies) with interior cut lines and JPEG export, while honoring safe-margin', async () => {
    const autoLayout = computeIdPhotoSheetLayout(600, 600, '4r-6inch')
    expect(autoLayout.paperWidthPx).toBe(1800)
    expect(autoLayout.paperHeightPx).toBe(1200)
    expect(autoLayout.columns).toBe(3)
    expect(autoLayout.rows).toBe(2)
    expect(autoLayout.count).toBe(6)
    expect(autoLayout.tightFit).toBe(true)
    expect(autoLayout.slots[0]).toEqual({ x: 0, y: 0, width: 600, height: 600 })
    expect(autoLayout.slots[5]).toEqual({ x: 1200, y: 600, width: 600, height: 600 })

    const tightLayout = computeIdPhotoSheetLayout(600, 600, '4r-6inch', { layoutMode: 'tight' })
    expect(tightLayout.count).toBe(6)
    expect(tightLayout.tightFit).toBe(true)

    const safeLayout = computeIdPhotoSheetLayout(600, 600, '4r-6inch', { layoutMode: 'safe-margin' })
    expect(safeLayout.columns).toBe(2)
    expect(safeLayout.rows).toBe(1)
    expect(safeLayout.count).toBe(2)
    expect(safeLayout.tightFit).toBe(false)

    const explicitSafe = computeIdPhotoSheetLayout(600, 600, '4r-6inch', { gapPx: 28 })
    expect(explicitSafe.count).toBe(2)
    expect(explicitSafe.tightFit).toBe(false)

    const explicitTight = computeIdPhotoSheetLayout(600, 600, '4r-6inch', { marginPx: 0, gapPx: 0 })
    expect(explicitTight.count).toBe(6)
    expect(explicitTight.tightFit).toBe(true)

    expect(computeIdPhotoSheetLayout(295, 413, '4r-6inch', { layoutMode: 'auto' }).tightFit).toBe(false)
    expect(computeIdPhotoSheetLayout(295, 413, '4r-6inch', { layoutMode: 'tight' }).tightFit).toBe(true)
    expect(computeIdPhotoSheetLayout(600, 600, 'a4').tightFit).toBe(false)

    const factory = createRecordingCanvasFactory()
    const usPhoto = { width: 600, height: 600, label: 'us-2x2' }

    const jpgSheet = await composeIdPhotoPrintSheet({
      photoDrawable: usPhoto,
      photoWidthPx: 600,
      photoHeightPx: 600,
      paper: '4r-6inch',
      cropMarks: true,
      format: 'image/jpeg',
      filenameStem: 'us-passport-4r',
      createCanvas: factory.createCanvas,
    })

    expect(jpgSheet.format).toBe('image/jpeg')
    expect(jpgSheet.filename).toBe('us-passport-4r.jpg')
    expect(jpgSheet.count).toBe(6)
    expect(jpgSheet.columns).toBe(3)
    expect(jpgSheet.rows).toBe(2)
    expect(jpgSheet.tightFit).toBe(true)

    const tightCanvas = factory.canvases[0]
    expect(tightCanvas.draws).toHaveLength(6)
    expect(tightCanvas.encodedFormat).toBe('image/jpeg')
    expect(tightCanvas.encodedQuality).toBe(0.95)
    expect(tightCanvas.strokeCount).toBe(1)
    expect(tightCanvas.strokes[0]).toEqual({
      strokeStyle: '#cbd5e1',
      lineWidth: 1,
      lineDash: [6, 4],
    })
    expect(tightCanvas.lineSegments).toEqual([
      { x0: 600, y0: 0, x1: 600, y1: 1200 },
      { x0: 1200, y0: 0, x1: 1200, y1: 1200 },
      { x0: 0, y0: 600, x1: 1800, y1: 600 },
    ])

    const safeSheet = await composeIdPhotoPrintSheet({
      photoDrawable: usPhoto,
      photoWidthPx: 600,
      photoHeightPx: 600,
      paper: '4r-6inch',
      layoutMode: 'safe-margin',
      cropMarks: true,
      format: 'image/png',
      filenameStem: 'us-passport-safe',
      createCanvas: factory.createCanvas,
    })

    expect(safeSheet.count).toBe(2)
    expect(safeSheet.columns).toBe(2)
    expect(safeSheet.rows).toBe(1)
    expect(safeSheet.tightFit).toBe(false)
    expect(factory.canvases[1].draws).toHaveLength(2)
    expect(factory.canvases[1].strokeCount).toBe(2)
    expect(factory.canvases[1].strokes[0]).toEqual({
      strokeStyle: '#cbd5e1',
      lineWidth: 1.5,
    })
  })

  it('eliminates bloated soft-alpha halos under uneven wall shadows while protecting enclosed interior crevices', async () => {
    const w = 64
    const h = 64
    const rgba = new Uint8ClampedArray(w * h * 4)
    const bloatedAlpha = new Float32Array(w * h)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x
        const p = i * 4
        const inBody = x >= 18 && x <= 45 && y >= 16
        if (inBody) {
          if (x >= 28 && x <= 32 && y >= 30 && y <= 34) {
            rgba[p] = 208
            rgba[p + 1] = 175
            rgba[p + 2] = 150
            bloatedAlpha[i] = x === 30 && y === 32 ? 0.72 : 0.98
          } else {
            rgba[p] = 38
            rgba[p + 1] = 52
            rgba[p + 2] = 68
            bloatedAlpha[i] = 1
          }
        } else {
          const wall = x < 32 ? 220 : 155
          rgba[p] = wall
          rgba[p + 1] = wall
          rgba[p + 2] = wall
          bloatedAlpha[i] = x >= 16 && x < 18 && y >= 16 ? 0.26 : 0
        }
        rgba[p + 3] = 255
      }
    }

    const guided = adaptiveGuidedFilterAlpha(rgba, bloatedAlpha, w, h)
    expect(guided[32 * w + 30]).toBeGreaterThan(0.95)

    const bgGrid = buildLocalBackgroundGrid(rgba, bloatedAlpha, w, h, 8, 8)
    expect(sampleLocalBackgroundRgb(bgGrid, 0.08, 0.5)[0]).toBeGreaterThan(205)
    expect(sampleLocalBackgroundRgb(bgGrid, 0.92, 0.5)[0]).toBeLessThan(170)

    const factory = createRecordingCanvasFactory({ pixelBacked: true })
    await renderIdPhoto({
      matte: {
        width: w,
        height: h,
        sourceRgba: rgba,
        guidedAlpha: bloatedAlpha,
        estimatedBgRgb: [188, 188, 188],
        localBgGrid: bgGrid,
        modeUsed: 'ai',
        framing: { centerX: 0.5, centerY: 0.5, zoom: 1, headTopRatio: 0.25, headHeightRatio: 0.4 },
      },
      widthPx: w,
      heightPx: h,
      background: '#438EDB',
      crop: { centerX: 0.5, centerY: 0.5, zoom: 1 },
      createCanvas: factory.createCanvas,
    })

    const outPixels = factory.canvases[0].pixels!
    const haloIdx = (40 * w + 17) * 4
    expect(outPixels[haloIdx]).toBeLessThanOrEqual(72)
    expect(outPixels[haloIdx + 1]).toBeLessThanOrEqual(146)

    const interiorIdx = (32 * w + 30) * 4
    expect(outPixels[interiorIdx]).toBe(208)
    expect(outPixels[interiorIdx + 1]).toBe(175)
  })

  it('preserves true 50% sub-pixel hair coverage in scene-linear light while unmixing contaminated stray-hair rings', () => {
    const w = 48
    const h = 48
    const rgb = new Uint8ClampedArray(w * h * 3)
    const alpha = new Float32Array(w * h)

    const hairSrgb: readonly [number, number, number] = [34, 28, 26]
    const wallSrgb: readonly [number, number, number] = [248, 246, 242]
    const hairLin = hairSrgb.map(srgbByteToLinear)
    const wallLin = wallSrgb.map(srgbByteToLinear)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x
        const p = i * 3
        if (x >= 24) {
          // Pure dark hair core
          rgb[p] = hairSrgb[0]
          rgb[p + 1] = hairSrgb[1]
          rgb[p + 2] = hairSrgb[2]
          alpha[i] = 1
        } else if (x === 23) {
          // True 50% optical sensor hair strand in linear light (~sRGB 184, NOT 141!)
          rgb[p] = Math.round(linearToSrgbByte(0.5 * hairLin[0] + 0.5 * wallLin[0]))
          rgb[p + 1] = Math.round(linearToSrgbByte(0.5 * hairLin[1] + 0.5 * wallLin[1]))
          rgb[p + 2] = Math.round(linearToSrgbByte(0.5 * hairLin[2] + 0.5 * wallLin[2]))
          alpha[i] = 0.5
        } else if (x >= 20) {
          // 3px upsampled dark hair-spill band outside the contour (low alpha=0.01, dark contaminated RGB)
          rgb[p] = 110
          rgb[p + 1] = 106
          rgb[p + 2] = 104
          alpha[i] = 0.01
        } else {
          // True clean bright studio wall
          rgb[p] = wallSrgb[0]
          rgb[p + 1] = wallSrgb[1]
          rgb[p + 2] = wallSrgb[2]
          alpha[i] = 0
        }
      }
    }

    const refined = refineCroppedBoundaryMatte({
      rgb,
      alpha,
      width: w,
      height: h,
      cropRect: { x: 0, y: 0, width: w, height: h },
      srcW: w,
      srcH: h,
      // Even if global fallback bg was slightly darkened, crop-local Exclusion-Band Voronoi anchors to true wall!
      estimatedBgRgb: [215, 213, 210],
      framing: { centerX: 0.5, centerY: 0.5, zoom: 1, headTopRatio: 0.1, headHeightRatio: 0.7 },
      decontaminate: 0.95,
      exclusionBandPx: 4,
    })

    const hairEdgeIdx = 12 * w + 23
    const hairEdgeP = hairEdgeIdx * 3
    // Scene-linear physical alpha projection preserves ~0.48..0.52 hair coverage (old sRGB projection crushed it to ~0.31)
    expect(refined.alpha[hairEdgeIdx]).toBeGreaterThan(0.45)
    expect(refined.alpha[hairEdgeIdx]).toBeLessThan(0.55)
    // Unmixed hair strand RGB stays genuinely dark (< 48), zero bright gray halo!
    expect(refined.rgb[hairEdgeP]).toBeLessThan(48)
    expect(refined.rgb[hairEdgeP + 1]).toBeLessThan(44)
    expect(refined.rgb[hairEdgeP + 2]).toBeLessThan(42)
  })
})
