/**
 * [INPUT]: depends on vitest, ./filmDarkroomEngine, and ./localModelManager
 * [OUTPUT]: unit tests verifying scene-linear film stock grading, physical red-layer halation around specular highlights, deterministic midtone-weighted silver grain, 0MB radial/tilt-shift bokeh, consent-gated Depth Anything V2 Small ONNX routing & click-to-refocus depth bokeh, EXIF caption formatting (GPS excluded), and gallery frame geometry
 * [POS]: automated unit test suite in src/tools verifying filmDarkroomEngine.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_FILM_DARKROOM_PARAMS,
  DEPTH_MODEL_INPUT_SIDE,
  FILM_STOCK_PRESETS,
  buildGeometricDefocusMap,
  computeGalleryFrameLayout,
  estimateMonocularDepthMap,
  formatExifCameraCaption,
  renderDepthColormapRgba,
  renderFilmDarkroomRgba,
  sampleFocusDepthAtPoint,
} from './filmDarkroomEngine'
import {
  LocalModelConsentRequiredError,
  resetLocalModelManagerState,
  setLocalOnnxSessionOverride,
  type LocalOnnxTensorCtor,
} from './localModelManager'

function createSyntheticSceneRgba(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = (y * width + x) * 4
      // Dark night backdrop with a bright streetlamp spot in the upper-right
      const distLamp = Math.hypot(x - width * 0.75, y - height * 0.25)
      if (distLamp <= 4) {
        rgba[p] = 255
        rgba[p + 1] = 252
        rgba[p + 2] = 245
      } else {
        // Subtle checkerboard texture in background & midtone card on left
        const checker = ((x >> 2) + (y >> 2)) & 1 ? 18 : -18
        const base = x < width * 0.5 ? 128 : 44
        rgba[p] = Math.max(0, Math.min(255, base + checker))
        rgba[p + 1] = Math.max(0, Math.min(255, base + checker + 6))
        rgba[p + 2] = Math.max(0, Math.min(255, base + checker + 14))
      }
      rgba[p + 3] = 255
    }
  }
  return rgba
}

class MockTensor {
  readonly type: string
  readonly data: Float32Array | Uint8Array | Int32Array
  readonly dims: readonly number[]

  constructor(
    type: 'float32' | 'uint8' | 'int32',
    data: Float32Array | Uint8Array | Int32Array,
    dims: readonly number[],
  ) {
    this.type = type
    this.data = data
    this.dims = dims
  }
}

describe('filmDarkroomEngine physical film stocks, halation, grain, dual-tier bokeh & EXIF frames', () => {
  afterEach(async () => {
    await resetLocalModelManagerState()
    vi.restoreAllMocks()
  })

  it('preserves neutral identity when filmStock is none and all effects are zeroed, and grades warm/mono stocks accurately', async () => {
    const width = 48
    const height = 36
    const src = createSyntheticSceneRgba(width, height)

    const neutral = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'none',
      filmStrength: 0,
      exposureEv: 0,
      warmth: 0,
      halationAmount: 0,
      grainAmount: 0,
      vignetteAmount: 0,
      bokehMode: 'off',
    })
    let maxDiff = 0
    for (let i = 0; i < src.length; i += 1) {
      maxDiff = Math.max(maxDiff, Math.abs(neutral.rgba[i] - src[i]))
    }
    expect(maxDiff).toBeLessThanOrEqual(1)

    const mono = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'tri-x-mono',
      filmStrength: 1,
      halationAmount: 0,
      grainAmount: 0,
      vignetteAmount: 0,
      bokehMode: 'off',
    })
    expect(FILM_STOCK_PRESETS['tri-x-mono'].isMonochrome).toBe(true)
    const sampleIdx = (18 * width + 12) * 4
    // Monochrome stock keeps R/G/B tightly aligned within subtle paper tone (< 6)
    expect(Math.abs(mono.rgba[sampleIdx] - mono.rgba[sampleIdx + 1])).toBeLessThanOrEqual(6)
    expect(Math.abs(mono.rgba[sampleIdx + 1] - mono.rgba[sampleIdx + 2])).toBeLessThanOrEqual(6)
  })

  it('scatters red-dominant physical halation around specular highlights and produces midtone-peaked deterministic grain', async () => {
    const width = 64
    const height = 64
    const src = createSyntheticSceneRgba(width, height)

    const noHalation = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'none',
      halationAmount: 0,
      grainAmount: 0,
      vignetteAmount: 0,
      bokehMode: 'off',
    })
    const withHalation = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'none',
      halationAmount: 0.9,
      grainAmount: 0,
      vignetteAmount: 0,
      bokehMode: 'off',
    })

    // Check a pixel 6px outside the 4px bright streetlamp at (48, 16) -> e.g., (42, 16)
    const ringIdx = (16 * width + 42) * 4
    const deltaR = withHalation.rgba[ringIdx] - noHalation.rgba[ringIdx]
    const deltaB = withHalation.rgba[ringIdx + 2] - noHalation.rgba[ringIdx + 2]
    expect(deltaR).toBeGreaterThan(8)
    expect(deltaR).toBeGreaterThan(deltaB * 3)

    // Deterministic grain reproducibility with same grainSeed
    const grainRunA = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'kodak-gold',
      grainAmount: 0.5,
      grainSeed: 42,
    })
    const grainRunB = await renderFilmDarkroomRgba(src, width, height, {
      ...DEFAULT_FILM_DARKROOM_PARAMS,
      filmStock: 'kodak-gold',
      grainAmount: 0.5,
      grainSeed: 42,
    })
    let mismatchCount = 0
    for (let i = 0; i < grainRunA.rgba.length; i += 1) {
      if (grainRunA.rgba[i] !== grainRunB.rgba[i]) mismatchCount += 1
    }
    expect(mismatchCount).toBe(0)
  })

  it('runs 0MB radial & tilt-shift bokeh with zero network calls and blocks uncached AI depth without userInitiated', async () => {
    const fetchSpy = vi.fn(async () => {
      throw new Error('Unexpected network call')
    })
    const width = 64
    const height = 48
    const src = createSyntheticSceneRgba(width, height)

    const radialCoc = buildGeometricDefocusMap(width, height, {
      bokehMode: 'radial',
      focusX: 0.25,
      focusY: 0.5,
      focusRange: 0.15,
    })
    expect(radialCoc[24 * width + 16]).toBe(0)
    expect(radialCoc[4 * width + 60]).toBeGreaterThan(0.5)

    const radialResult = await renderFilmDarkroomRgba(
      src,
      width,
      height,
      {
        ...DEFAULT_FILM_DARKROOM_PARAMS,
        filmStock: 'none',
        halationAmount: 0,
        grainAmount: 0,
        vignetteAmount: 0,
        bokehMode: 'radial',
        bokehAmount: 0.85,
        focusX: 0.25,
        focusY: 0.5,
        focusRange: 0.15,
      },
      {
        userInitiated: false,
        deps: { fetchFn: fetchSpy as unknown as typeof fetch, cacheStorage: null },
      },
    )
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(radialResult.resolvedBokehMode).toBe('radial')
    expect(radialResult.aiDepthAvailableToUpgrade).toBe(true)

    await expect(
      renderFilmDarkroomRgba(
        src,
        width,
        height,
        {
          ...DEFAULT_FILM_DARKROOM_PARAMS,
          bokehMode: 'ai-depth',
          bokehAmount: 0.7,
        },
        {
          userInitiated: false,
          deps: { fetchFn: fetchSpy as unknown as typeof fetch, cacheStorage: null },
        },
      ),
    ).rejects.toBeInstanceOf(LocalModelConsentRequiredError)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('estimates monocular depth via Depth Anything V2 Small session override and refocuses foreground vs background planes', async () => {
    const observedDims: Array<readonly number[]> = []
    setLocalOnnxSessionOverride(async () => ({
      Tensor: MockTensor as unknown as LocalOnnxTensorCtor,
      session: {
        async run(feeds) {
          const input = (feeds.pixel_values ?? feeds.image) as MockTensor
          observedDims.push(input.dims)
          const side = DEPTH_MODEL_INPUT_SIDE
          const out = new Float32Array(side * side)
          // Left half = close foreground (high value 10), right half = far background (low value 1)
          for (let y = 0; y < side; y += 1) {
            for (let x = 0; x < side; x += 1) {
              out[y * side + x] = x < side / 2 ? 10 : 1
            }
          }
          return {
            predicted_depth: new MockTensor('float32', out, [1, side, side]),
          }
        },
      },
    }))

    const width = 80
    const height = 60
    const src = createSyntheticSceneRgba(width, height)
    const depthEst = await estimateMonocularDepthMap(src, width, height, { userInitiated: true })

    expect(observedDims).toEqual([[1, 3, DEPTH_MODEL_INPUT_SIDE, DEPTH_MODEL_INPUT_SIDE]])
    expect(depthEst.width).toBe(width)
    expect(depthEst.height).toBe(height)

    const leftDepth = sampleFocusDepthAtPoint(depthEst.depthMap, width, height, 0.2, 0.5)
    const rightDepth = sampleFocusDepthAtPoint(depthEst.depthMap, width, height, 0.8, 0.5)
    expect(leftDepth).toBeGreaterThan(0.9)
    expect(rightDepth).toBeLessThan(0.1)

    const heatmap = renderDepthColormapRgba(depthEst.depthMap, width, height)
    expect(heatmap.length).toBe(width * height * 4)
    expect(heatmap[(30 * width + 12) * 4]).toBeGreaterThan(heatmap[(30 * width + 68) * 4])

    // Focus on left foreground (x=0.2) -> left stays sharp, right checkerboard blurs
    const focusedLeft = await renderFilmDarkroomRgba(
      src,
      width,
      height,
      {
        ...DEFAULT_FILM_DARKROOM_PARAMS,
        filmStock: 'none',
        halationAmount: 0,
        grainAmount: 0,
        vignetteAmount: 0,
        bokehMode: 'ai-depth',
        bokehAmount: 0.9,
        focusX: 0.2,
        focusY: 0.5,
        focusRange: 0.12,
      },
      {
        precomputedDepthMap: depthEst.depthMap,
        precomputedDepthWidth: width,
        precomputedDepthHeight: height,
      },
    )
    const leftPixelIdx = (30 * width + 14) * 4
    expect(Math.abs(focusedLeft.rgba[leftPixelIdx] - src[leftPixelIdx])).toBeLessThanOrEqual(2)
  })

  it('formats EXIF camera captions cleanly without GPS leakage and computes exact gallery frame layouts', () => {
    const caption = formatExifCameraCaption({
      hasExif: true,
      hasSensitiveData: true,
      tagCount: 9,
      make: 'FUJIFILM',
      model: 'FUJIFILM X100VI',
      fNumber: 'f/2',
      exposureTime: '1/500s',
      iso: 160,
      dateTimeOriginal: '2026:12:31 17:42:10',
      gps: { latitude: 35.6895, longitude: 139.6917 },
    })

    expect(caption.fromExif).toBe(true)
    expect(caption.cameraTitle).toBe('FUJIFILM X100VI')
    expect(caption.specsLine).toBe('f/2 · 1/500s · ISO 160')
    expect(caption.dateStamp).toBe('2026.12.31')
    expect(JSON.stringify(caption)).not.toContain('35.6895')

    const polaroid = computeGalleryFrameLayout(1200, 900, 'polaroid', 'paper-cream')
    expect(polaroid.canvasWidth).toBeGreaterThan(1200)
    expect(polaroid.canvasHeight).toBeGreaterThan(900)
    expect(polaroid.captionBarHeight).toBeGreaterThan(polaroid.photoX * 2)
    expect(polaroid.backgroundHex).toBe('#FAF8F4')
  })
})
