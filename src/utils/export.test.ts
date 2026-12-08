/**
 * [INPUT]: depends on vitest, Konva types, SlideGroup from @/types, and export compliance/capture functions from ./export
 * [OUTPUT]: Vitest unit tests verifying Konva PNG/JPEG export pipelines, offline base64 byte estimation, binary-search/downscale byte-cap compliance, and downloadDataUrl extension normalization
 * [POS]: automated unit test suite for src/utils/export.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import type Konva from 'konva'
import type { SlideGroup } from '@/types'
import {
  EXPORT_MAX_BYTES,
  downloadDataUrl,
  encodeCompliantSlideDataUrl,
  estimateDataUrlBytes,
  exportAllSlides,
  exportGroupImages,
  exportSlide,
  exportWholeGroup,
  getExportFileExtension,
} from './export'

function fakePng(width: number, height: number): string {
  const header = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 0, 0, 0, 0, 0])
  const view = new DataView(header.buffer)
  view.setUint32(16, width)
  view.setUint32(20, height)
  return 'data:image/png;base64,' + btoa(String.fromCharCode(...header))
}

function makeFakeStage() {
  return {
    x: () => 0, y: () => 0, scaleX: () => 1, scaleY: () => 1,
    toDataURL: vi.fn((opts: unknown) => {
      const { width, height } = opts as { width: number; height: number }
      return fakePng(width, height)
    }),
    find: vi.fn(() => []),
    draw: vi.fn(),
    batchDraw: vi.fn(),
  } as unknown as Konva.Stage
}

function makeGroup(partial?: Partial<SlideGroup>): SlideGroup {
  return {
    id: 'group',
    name: 'Group',
    slideWidth: 1000,
    slideHeight: 2000,
    numSlides: 2,
    slideNames: ['a', 'b'],
    layers: [],
    ...partial,
  }
}

describe('exportSlide', () => {
  it('exports a single slide using the pano gap offset', async () => {
    const stage = makeFakeStage()
    const result = await exportSlide(stage, 1, makeGroup(), 24)

    expect(result).toBeTypeOf('string')
    expect(stage.toDataURL).toHaveBeenCalledOnce()
    expect(stage.toDataURL).toHaveBeenCalledWith({
      x: 1024,
      y: 0,
      width: 1000,
      height: 2000,
      pixelRatio: 1,
      mimeType: 'image/png',
    })
  })
})

describe('selection-safe PNG export', () => {
  it('excludes editor-only overlays from regular PNG captures and restores visibility', async () => {
    const stage = makeFakeStage()
    let isVisible = true
    const selection = {
      visible: vi.fn((next?: boolean) => {
        if (next !== undefined) isVisible = next
        return isVisible
      }),
    }
    vi.mocked(stage.find).mockReturnValue([selection] as unknown as ReturnType<Konva.Stage['find']>)
    vi.mocked(stage.toDataURL).mockImplementation(() => {
      expect(selection.visible()).toBe(false)
      return fakePng(1000, 2000)
    })
    const result = await exportSlide(stage, 0, makeGroup())
    expect(result).toContain('data:image/png')
    expect(selection.visible()).toBe(true)
  })
  it('validates the single slide dimensions, not the full panorama', async () => {
    const stage = makeFakeStage()
    vi.mocked(stage.toDataURL).mockReturnValue(fakePng(1000, 2000))
    await expect(exportSlide(stage, 1, makeGroup(), 24)).resolves.toContain('data:image/png')
  })

  it('rejects corrupt PNG data while restoring overlays and stage transform', async () => {
    const stage = makeFakeStage()
    let visible = true
    const selection = {
      visible: vi.fn((next?: boolean) => {
        if (next !== undefined) visible = next
        return visible
      }),
    }
    vi.mocked(stage.find).mockReturnValue([selection] as unknown as ReturnType<Konva.Stage['find']>)
    vi.mocked(stage.toDataURL).mockReturnValue('data:image/png;base64,AAAA')
    await expect(exportSlide(stage, 0, makeGroup())).rejects.toThrow(/signature|IHDR/)
    expect(selection.visible()).toBe(true)
    expect(stage.batchDraw).toHaveBeenCalled()
  })

  it('rejects a non-PNG response rather than silently offering an invalid download', async () => {
    const stage = makeFakeStage()
    vi.mocked(stage.toDataURL).mockReturnValue('data:text/plain;base64,AAAA')
    await expect(exportSlide(stage, 0, makeGroup())).rejects.toThrow(/PNG/)
  })

  it('validates whole panorama width and rejects mismatches', async () => {
    const stage = makeFakeStage()
    vi.mocked(stage.toDataURL).mockReturnValue(fakePng(2024, 2000))
    await expect(exportWholeGroup(stage, makeGroup(), 24)).resolves.toContain('data:image/png')
    expect(stage.toDataURL).toHaveBeenCalledWith(expect.objectContaining({ width: 2024, height: 2000 }))
    vi.mocked(stage.toDataURL).mockReturnValue(fakePng(1000, 2000))
    await expect(exportWholeGroup(stage, makeGroup(), 24)).rejects.toThrow(/mismatch/)
  })

})

describe('exportAllSlides', () => {
  it('exports all slides with their configured names', async () => {
    const stage = makeFakeStage()
    const result = await exportAllSlides(stage, makeGroup())

    expect(result).toHaveLength(2)
    expect(result[0].name).toBe('a')
    expect(result[1].name).toBe('b')
    expect(stage.toDataURL).toHaveBeenCalledTimes(2)
  })

  it('falls back to slide names without dropping slides', async () => {
    const stage = makeFakeStage()
    const result = await exportAllSlides(stage, makeGroup({ slideNames: [] }))

    expect(result).toHaveLength(2)
    expect(result[0].name).toBe('slide-1')
    expect(result[1].name).toBe('slide-2')
  })

  it('reports each captured image when a callback is provided', async () => {
    const onImageCaptured = vi.fn()

    await exportAllSlides(makeFakeStage(), makeGroup(), 0, onImageCaptured)

    expect(onImageCaptured).toHaveBeenNthCalledWith(1, 1, 2)
    expect(onImageCaptured).toHaveBeenNthCalledWith(2, 2, 2)
  })

  it('does not report captures without a callback', async () => {
    await expect(exportAllSlides(makeFakeStage(), makeGroup())).resolves.toHaveLength(2)
  })

  it('returns no slides when cancelled before capture begins', async () => {
    const controller = new AbortController()
    controller.abort()

    const result = await exportAllSlides(makeFakeStage(), makeGroup(), 0, undefined, controller.signal)

    expect(result).toHaveLength(0)
  })
})

describe('exportGroupImages', () => {
  it('exports a whole pano group using the group name', async () => {
    const stage = makeFakeStage()
    const result = await exportGroupImages(stage, makeGroup({ name: 'Hero' }), 'whole', 24)

    expect(result).toHaveLength(1)
    expect(result[0].name).toBe('Hero')
  })

  it('falls back to pano for whole-group exports with a falsy group name', async () => {
    const stage = makeFakeStage()
    const result = await exportGroupImages(stage, makeGroup({ name: '' }), 'whole', 24)

    expect(result).toHaveLength(1)
    expect(result[0].name).toBe('pano')
  })

  it('falls through to per-slide export in whole mode for single-slide groups', async () => {
    const stage = makeFakeStage()
    const result = await exportGroupImages(stage, makeGroup({ numSlides: 1, slideNames: ['a'] }), 'whole', 24)

    expect(result).toHaveLength(1)
    expect(result[0].name).toBe('a')
  })

  it('exports per-slide in split mode and applies the pano gap', async () => {
    const stage = makeFakeStage()
    const result = await exportGroupImages(stage, makeGroup(), 'split', 24)

    expect(result).toHaveLength(2)
    expect(stage.toDataURL).toHaveBeenCalledTimes(2)
    expect(stage.toDataURL).toHaveBeenNthCalledWith(1, expect.objectContaining({ x: 0 }))
    expect(stage.toDataURL).toHaveBeenNthCalledWith(2, expect.objectContaining({ x: 1024 }))
  })

  it('reports one completed image for whole-pano exports', async () => {
    const onImageCaptured = vi.fn()

    await exportGroupImages(makeFakeStage(), makeGroup(), 'whole', 24, onImageCaptured)

    expect(onImageCaptured).toHaveBeenCalledOnce()
    expect(onImageCaptured).toHaveBeenCalledWith(1, 1)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function makeDataUrlOfBytes(mime: 'image/png' | 'image/jpeg', byteLength: number): string {
  const b64Len = Math.ceil(byteLength / 3) * 4
  const rem = byteLength % 3
  const payload = rem === 0
    ? 'A'.repeat(b64Len)
    : rem === 1
      ? `${'A'.repeat(b64Len - 2)}==`
      : `${'A'.repeat(b64Len - 1)}=`
  return `data:${mime};base64,${payload}`
}

function stubCanvasAndImage(toDataURLImpl: (canvas: { width: number; height: number }, mime?: string, quality?: number) => string) {
  const createdCanvases: Array<{
    width: number
    height: number
    fillRect: ReturnType<typeof vi.fn>
    drawImage: ReturnType<typeof vi.fn>
    fillStyle: string
    toDataURL: ReturnType<typeof vi.fn>
  }> = []

  class FakeImage {
    naturalWidth = 1080
    naturalHeight = 1920
    width = 1080
    height = 1920
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_value: string) {
      queueMicrotask(() => this.onload?.())
    }
  }

  vi.stubGlobal('Image', FakeImage)
  const createElement = vi.fn((tagName: string) => {
    if (tagName.toLowerCase() === 'canvas') {
      const ctx = {
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      }
      const record = {
        width: 0,
        height: 0,
        fillRect: ctx.fillRect,
        drawImage: ctx.drawImage,
        get fillStyle() { return ctx.fillStyle },
        toDataURL: vi.fn((mime?: string, quality?: number) => toDataURLImpl(record, mime, quality)),
      }
      createdCanvases.push(record)
      return {
        get width() { return record.width },
        set width(v: number) { record.width = v },
        get height() { return record.height },
        set height(v: number) { record.height = v },
        getContext: vi.fn(() => ctx),
        toDataURL: record.toDataURL,
      } as unknown as HTMLCanvasElement
    }
    throw new Error(`Unexpected tag: ${tagName}`)
  })
  vi.stubGlobal('document', { createElement })

  return { createdCanvases, createElement }
}

describe('store-compliance helpers', () => {
  it('defines OPPO <1MB and Huawei/vivo <2MB byte limits', () => {
    expect(EXPORT_MAX_BYTES).toEqual({
      unlimited: undefined,
      '1mb': 1_000_000,
      '2mb': 2_000_000,
    })
  })

  it('estimates base64 and non-base64 data URL byte lengths offline without fetch', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('fetch blocked by CSP')
    })

    expect(estimateDataUrlBytes('data:image/png;base64,')).toBe(0)
    expect(estimateDataUrlBytes('data:image/png;base64,QQ==')).toBe(1)
    expect(estimateDataUrlBytes('data:image/png;base64,QUI=')).toBe(2)
    expect(estimateDataUrlBytes('data:image/png;base64,QUJD')).toBe(3)
    expect(estimateDataUrlBytes('data:image/jpeg;base64,QUJ\nD')).toBe(3)
    expect(estimateDataUrlBytes('data:text/plain,hello%20moklu')).toBe(11)
    expect(estimateDataUrlBytes('not-a-data-url')).toBe(0)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('derives jpg for JPEG data URLs and png otherwise', () => {
    expect(getExportFileExtension('data:image/jpeg;base64,AAAA')).toBe('jpg')
    expect(getExportFileExtension('data:IMAGE/JPEG;base64,AAAA')).toBe('jpg')
    expect(getExportFileExtension('data:image/png;base64,AAAA')).toBe('png')
    expect(getExportFileExtension('data:application/octet-stream;base64,AAAA')).toBe('png')
  })
})

describe('encodeCompliantSlideDataUrl', () => {
  it('fast-paths untouched PNG when no compliance option is active', async () => {
    const createElement = vi.fn()
    vi.stubGlobal('document', { createElement })
    const raw = fakePng(1080, 1920)

    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920)).toBe(raw)
    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920, { imageFormat: 'png', maxBytesPreset: 'unlimited', opaqueBackground: false })).toBe(raw)
    expect(createElement).not.toHaveBeenCalled()
  })

  it('falls back gracefully when document or 2D context is unavailable', async () => {
    const raw = fakePng(1080, 1920)
    // Node/SSR environment where document is undefined
    await expect(encodeCompliantSlideDataUrl(raw, 1080, 1920, { opaqueBackground: true })).resolves.toBe(raw)

    // jsdom-like environment where canvas 2D context returns null
    vi.stubGlobal('Image', class {})
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => null }),
    })

    await expect(encodeCompliantSlideDataUrl(raw, 1080, 1920, { opaqueBackground: true })).resolves.toBe(raw)
  })

  it('composites onto a white 24-bit opaque canvas for PNG export', async () => {
    const opaquePng = makeDataUrlOfBytes('image/png', 120_000)
    const { createdCanvases } = stubCanvasAndImage((_canvas, mime) => {
      expect(mime).toBe('image/png')
      return opaquePng
    })

    const out = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'png',
      maxBytesPreset: 'unlimited',
      opaqueBackground: true,
    })

    expect(out).toBe(opaquePng)
    expect(createdCanvases).toHaveLength(1)
    expect(createdCanvases[0].fillStyle).toBe('#ffffff')
    expect(createdCanvases[0].fillRect).toHaveBeenCalledWith(0, 0, 1080, 1920)
    expect(createdCanvases[0].drawImage).toHaveBeenCalledOnce()
  })

  it('encodes JPEG at quality 0.92 when maxBytesPreset is unlimited', async () => {
    const jpegOut = makeDataUrlOfBytes('image/jpeg', 450_000)
    const { createdCanvases } = stubCanvasAndImage((_canvas, mime, quality) => {
      expect(mime).toBe('image/jpeg')
      expect(quality).toBe(0.92)
      return jpegOut
    })

    const out = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'jpeg',
      maxBytesPreset: 'unlimited',
      opaqueBackground: true,
    })

    expect(out).toBe(jpegOut)
    expect(createdCanvases[0].toDataURL).toHaveBeenCalledWith('image/jpeg', 0.92)
  })

  it('keeps PNG under byte cap and falls back to binary-search JPEG when PNG exceeds 1MB', async () => {
    const smallPng = makeDataUrlOfBytes('image/png', 600_000)
    stubCanvasAndImage((_canvas, mime) => {
      if (mime === 'image/png') return smallPng
      return makeDataUrlOfBytes('image/jpeg', 200_000)
    })

    const underCap = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'png',
      maxBytesPreset: '1mb',
      opaqueBackground: true,
    })
    expect(underCap).toBe(smallPng)

    vi.restoreAllMocks()
    vi.unstubAllGlobals()

    const qualitiesTried: number[] = []
    stubCanvasAndImage((_canvas, mime, quality) => {
      if (mime === 'image/png') return makeDataUrlOfBytes('image/png', 1_500_000)
      const q = quality ?? 0.92
      qualitiesTried.push(q)
      const simulatedBytes = Math.round(q * 1_600_000)
      return makeDataUrlOfBytes('image/jpeg', simulatedBytes)
    })

    const fallbackJpeg = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'png',
      maxBytesPreset: '1mb',
      opaqueBackground: true,
    })

    expect(getExportFileExtension(fallbackJpeg)).toBe('jpg')
    expect(estimateDataUrlBytes(fallbackJpeg)).toBeLessThanOrEqual(1_000_000)
    expect(estimateDataUrlBytes(fallbackJpeg)).toBeGreaterThan(950_000)
    expect(qualitiesTried.length).toBeGreaterThanOrEqual(2)
  })

  it('progressively downscales by 0.85x when even quality 0.32 exceeds maxBytes', async () => {
    const { createdCanvases } = stubCanvasAndImage((canvas, _mime, quality) => {
      const q = quality ?? 0.92
      const areaRatio = (canvas.width * canvas.height) / (1080 * 1920)
      const bytes = Math.round(areaRatio * (900_000 + q * 1_000_000))
      return makeDataUrlOfBytes('image/jpeg', bytes)
    })

    const out = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'jpeg',
      maxBytesPreset: '1mb',
      opaqueBackground: true,
    })

    expect(getExportFileExtension(out)).toBe('jpg')
    expect(estimateDataUrlBytes(out)).toBeLessThanOrEqual(1_000_000)
    expect(createdCanvases.length).toBeGreaterThan(1)
    expect(createdCanvases[1].width).toBe(Math.round(1080 * 0.85))
    expect(createdCanvases[1].height).toBe(Math.round(1920 * 0.85))
  })

  it('honors numeric maxBytes and gives it precedence over maxBytesPreset', async () => {
    stubCanvasAndImage((_canvas, mime, quality) => {
      if (mime === 'image/png') return makeDataUrlOfBytes('image/png', 1_200_000)
      const q = quality ?? 0.92
      return makeDataUrlOfBytes('image/jpeg', Math.round(q * 900_000))
    })

    const out = await encodeCompliantSlideDataUrl(fakePng(1080, 1920), 1080, 1920, {
      imageFormat: 'png',
      maxBytesPreset: '2mb',
      maxBytes: 500_000,
    })

    expect(getExportFileExtension(out)).toBe('jpg')
    expect(estimateDataUrlBytes(out)).toBeLessThanOrEqual(500_000)
    expect(estimateDataUrlBytes(out)).toBeGreaterThan(450_000)
  })

  it('ignores non-positive or non-finite maxBytes and falls back to maxBytesPreset', async () => {
    const createElement = vi.fn()
    vi.stubGlobal('document', { createElement })
    const raw = fakePng(1080, 1920)

    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920, { maxBytes: 0 })).toBe(raw)
    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920, { maxBytes: -500 })).toBe(raw)
    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920, { maxBytes: Number.NaN })).toBe(raw)
    expect(await encodeCompliantSlideDataUrl(raw, 1080, 1920, { maxBytes: Number.POSITIVE_INFINITY })).toBe(raw)
    expect(createElement).not.toHaveBeenCalled()
  })

  it('forwards encodeOptions through exportGroupImages and exportSlide', async () => {
    const jpegOut = makeDataUrlOfBytes('image/jpeg', 250_000)
    stubCanvasAndImage(() => jpegOut)

    const results = await exportGroupImages(
      makeFakeStage(),
      makeGroup({ numSlides: 1, slideNames: ['hero'] }),
      'split',
      0,
      undefined,
      undefined,
      { imageFormat: 'jpeg', opaqueBackground: true },
    )

    expect(results).toEqual([{ name: 'hero', dataUrl: jpegOut }])
  })
})

describe('downloadDataUrl', () => {
  it('assigns matching .jpg/.png extensions and preserves non-image extensions', () => {
    const anchors: Array<{ href: string; download: string; click: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> }> = []
    vi.stubGlobal('document', {
      createElement: vi.fn(() => {
        const anchor = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
        anchors.push(anchor)
        return anchor as unknown as HTMLAnchorElement
      }),
    })

    downloadDataUrl('data:image/jpeg;base64,AAAA', 'iphone-69__en__hero')
    downloadDataUrl('data:image/jpeg;base64,AAAA', 'moklu.png')
    downloadDataUrl('data:image/png;base64,AAAA', 'iphone-69__en__hero')
    downloadDataUrl('data:application/json;base64,e30=', 'starter.template.json')

    expect(anchors.map((a) => a.download)).toEqual([
      'iphone-69__en__hero.jpg',
      'moklu.jpg',
      'iphone-69__en__hero.png',
      'starter.template.json',
    ])
    for (const anchor of anchors) {
      expect(anchor.click).toHaveBeenCalledOnce()
      expect(anchor.remove).toHaveBeenCalledOnce()
    }
  })
})
