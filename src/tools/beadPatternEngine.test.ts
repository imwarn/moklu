/**
 * [INPUT]: depends on vitest, ./beadPalettes, ./beadPatternEngine, ./beadPatternRender, and ./testHelpers
 * [OUTPUT]: comprehensive unit test suite verifying MIT bead palettes, OKLab color distance, border flood-fill, 3 sampling modes, deterministic quantization, board slicing, grid edits, demo mascot, 3D/blueprint renderers, multi-page A4 PDF export, and UTF-8 BOM CSV output
 * [POS]: automated Vitest verification gate for the clean-room Fuse-Bead Pattern engine inside src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { describe, expect, it } from 'vitest'
import {
  BEAD_BRAND_ORDER,
  BEAD_PALETTES,
  getBeadPalette,
  getDefaultBeadBrandForLocale,
  isDarkBeadHex,
  parseHexRgb,
} from './beadPalettes'
import {
  BEAD_MAX_BOARD_SIZE,
  BEAD_MAX_LONG_EDGE,
  BEAD_MIN_BOARD_SIZE,
  BEAD_MIN_LONG_EDGE,
  boardIndexToLabel,
  computeBeadGridDimensions,
  createOriginalDemoMascotCanvas,
  DEFAULT_BEAD_PATTERN_OPTIONS,
  findNearestBeadColor,
  generateBeadPattern,
  mergeRareBeadColors,
  oklabBeadDistanceSq,
  recomputeBeadPatternStats,
  removeSolidBackgroundBorderFloodFill,
  replaceBeadGridColor,
  rgbToOklab,
  setBeadGridCell,
  sliceBeadBoard,
  type BeadPatternOptions,
} from './beadPatternEngine'
import {
  buildBeadBomCsv,
  DEFAULT_BEAD_BLUEPRINT_LABELS,
  exportBeadPatternPdf,
  renderBeadBlueprintCanvas,
  renderBeadPreviewCanvas,
} from './beadPatternRender'
import { createRecordingCanvasFactory } from './testHelpers'

function makeSolidImageData(
  width: number,
  height: number,
  rgba: [number, number, number, number],
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4
    data[idx] = rgba[0]
    data[idx + 1] = rgba[1]
    data[idx + 2] = rgba[2]
    data[idx + 3] = rgba[3]
  }
  return { width, height, data, colorSpace: 'srgb' } as ImageData
}

function paintRect(
  img: ImageData,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rgba: [number, number, number, number],
): void {
  for (let y = y0; y < y0 + h; y += 1) {
    if (y < 0 || y >= img.height) continue
    for (let x = x0; x < x0 + w; x += 1) {
      if (x < 0 || x >= img.width) continue
      const idx = (y * img.width + x) * 4
      img.data[idx] = rgba[0]
      img.data[idx + 1] = rgba[1]
      img.data[idx + 2] = rgba[2]
      img.data[idx + 3] = rgba[3]
    }
  }
}

describe('beadPalettes', () => {
  it('exposes all 4 verified MIT opaque palettes with proper counts, defaults, and no transparent beads', () => {
    expect(BEAD_BRAND_ORDER).toEqual(['mard', 'perler', 'hama', 'artkal'])

    expect(BEAD_PALETTES.mard.colors.length).toBe(220)
    expect(BEAD_PALETTES.mard.defaultBoardSize).toBe(52)
    expect(BEAD_PALETTES.mard.byCode.H1).toBeUndefined()
    expect(BEAD_PALETTES.mard.byCode.H2).toBeDefined()
    expect(BEAD_PALETTES.mard.byCode.H7).toBeDefined()

    expect(BEAD_PALETTES.perler.colors.length).toBe(103)
    expect(BEAD_PALETTES.perler.defaultBoardSize).toBe(29)
    expect(BEAD_PALETTES.perler.byCode.P01?.name).toBe('White')
    expect(BEAD_PALETTES.perler.byCode.P18?.name).toBe('Black')

    expect(BEAD_PALETTES.hama.colors.length).toBe(82)
    expect(BEAD_PALETTES.hama.defaultBoardSize).toBe(29)
    for (const transparentCode of ['H13', 'H14', 'H15', 'H16', 'H19', 'H24', 'H25', 'H72', 'H73', 'H74']) {
      expect(BEAD_PALETTES.hama.byCode[transparentCode]).toBeUndefined()
    }

    expect(BEAD_PALETTES.artkal.colors.length).toBe(174)
    expect(BEAD_PALETTES.artkal.defaultBoardSize).toBe(52)

    for (const brand of BEAD_BRAND_ORDER) {
      const pal = getBeadPalette(brand)
      const codes = new Set<string>()
      for (const spec of pal.colors) {
        expect(codes.has(spec.code)).toBe(false)
        codes.add(spec.code)
        expect(spec.hex).toMatch(/^#[0-9A-F]{6}$/)
        expect(pal.byCode[spec.code]).toBe(spec)
        expect(spec.dark).toBe(isDarkBeadHex(spec.hex))
      }
    }
  })

  it('computes WCAG luminance contrast and locale brand defaults accurately', () => {
    expect(isDarkBeadHex('#000000')).toBe(true)
    expect(isDarkBeadHex('#18181B')).toBe(true)
    expect(isDarkBeadHex('#1D4ED8')).toBe(true)
    expect(isDarkBeadHex('#FFFFFF')).toBe(false)
    expect(isDarkBeadHex('#F7EC5C')).toBe(false)
    expect(parseHexRgb('#E5541F')).toEqual([229, 84, 31])
    expect(parseHexRgb('#0f8')).toEqual([0, 255, 136])

    expect(getDefaultBeadBrandForLocale('zh')).toBe('mard')
    expect(getDefaultBeadBrandForLocale('en')).toBe('perler')
    expect(getDefaultBeadBrandForLocale('ja')).toBe('perler')
    expect(getDefaultBeadBrandForLocale('ko')).toBe('perler')
  })
})

describe('OKLab color math and nearest bead lookup', () => {
  it('computes symmetric OKLab distance that preserves vivid plastic chroma', () => {
    const black = rgbToOklab(0, 0, 0)
    const white = rgbToOklab(255, 255, 255)
    const vividRed = rgbToOklab(225, 35, 35)
    const warmOrange = rgbToOklab(235, 100, 35)
    const midGray = rgbToOklab(128, 128, 128)

    expect(black.L).toBeCloseTo(0, 4)
    expect(white.L).toBeCloseTo(1, 3)
    expect(Math.abs(white.a)).toBeLessThan(0.002)
    expect(Math.abs(white.b)).toBeLessThan(0.002)

    expect(oklabBeadDistanceSq(vividRed, vividRed)).toBe(0)
    expect(oklabBeadDistanceSq(vividRed, warmOrange)).toBeCloseTo(
      oklabBeadDistanceSq(warmOrange, vividRed),
      10,
    )
    expect(oklabBeadDistanceSq(vividRed, warmOrange)).toBeLessThan(
      oklabBeadDistanceSq(vividRed, midGray),
    )
  })

  it('remaps excluded colors cleanly and gracefully falls back if every color is excluded', () => {
    const white = findNearestBeadColor(255, 255, 255, 'mard')
    expect(white.code).toBe('H2')

    const remapped = findNearestBeadColor(255, 255, 255, 'mard', ['H2'])
    expect(remapped.code).not.toBe('H2')

    const allMardCodes = BEAD_PALETTES.mard.colors.map((c) => c.code)
    const fallback = findNearestBeadColor(255, 255, 255, 'mard', allMardCodes)
    expect(fallback.code).toBe('H2')
  })
})

describe('removeSolidBackgroundBorderFloodFill', () => {
  it('removes outer solid background while preserving an enclosed white interior hole', () => {
    const img = makeSolidImageData(20, 20, [252, 252, 252, 255])
    // Draw a solid dark ring from (4,4) to (15,15) with a white center hole (8..11)
    paintRect(img, 4, 4, 12, 12, [30, 30, 30, 255])
    paintRect(img, 8, 8, 4, 4, [255, 255, 255, 255])

    const cleaned = removeSolidBackgroundBorderFloodFill(img, 20)

    // Outer corner stripped to alpha 0
    expect(cleaned.data[3]).toBe(0)
    // Dark outline preserved
    expect(cleaned.data[(5 * 20 + 5) * 4 + 3]).toBe(255)
    // Interior white hole preserved (not reachable from outer border!)
    expect(cleaned.data[(9 * 20 + 9) * 4 + 3]).toBe(255)
  })

  it('uses 4-connectivity so a 1px diagonal outline blocks background bleed', () => {
    const img = makeSolidImageData(11, 11, [255, 255, 255, 255])
    // Draw a 1px black diamond perimeter around center (5,5)
    for (let y = 0; y < 11; y += 1) {
      for (let x = 0; x < 11; x += 1) {
        if (Math.abs(x - 5) + Math.abs(y - 5) === 3) {
          const idx = (y * 11 + x) * 4
          img.data[idx] = 10
          img.data[idx + 1] = 10
          img.data[idx + 2] = 10
          img.data[idx + 3] = 255
        }
      }
    }

    const cleaned = removeSolidBackgroundBorderFloodFill(img, 25)
    // Corner (0,0) removed, center (5,5) inside 1px diagonal diamond preserved!
    expect(cleaned.data[3]).toBe(0)
    expect(cleaned.data[(5 * 11 + 5) * 4 + 3]).toBe(255)
  })

  it('leaves already-transparent-bordered images untouched', () => {
    const img = makeSolidImageData(12, 12, [0, 0, 0, 0])
    paintRect(img, 3, 3, 6, 6, [255, 255, 255, 255])

    const cleaned = removeSolidBackgroundBorderFloodFill(img, 50)
    expect(cleaned.data[(5 * 12 + 5) * 4 + 3]).toBe(255)
  })
})

describe('generateBeadPattern sizing, sampling, quantization, and slicing', () => {
  it('clamps longEdge and boardSize and applies 90-deg rotation and square cropOffset', () => {
    const low = computeBeadGridDimensions(400, 200, {
      longEdge: 4,
      boardSize: 2,
      rotation: 0,
      aspect: 'original',
      cropOffset: 50,
    })
    expect(low.cols).toBe(BEAD_MIN_LONG_EDGE)
    expect(low.rows).toBe(8)
    expect(low.boardSize).toBe(BEAD_MIN_BOARD_SIZE)

    const high = computeBeadGridDimensions(200, 400, {
      longEdge: 999,
      boardSize: 999,
      rotation: 1,
      aspect: 'original',
      cropOffset: 50,
    })
    // 200x400 rotated 90 deg becomes 400x200 landscape
    expect(high.cols).toBe(BEAD_MAX_LONG_EDGE)
    expect(high.rows).toBe(104)
    expect(high.boardSize).toBe(BEAD_MAX_BOARD_SIZE)

    // Wide 2-color image: left half pure red, right half pure blue
    const splitImg = makeSolidImageData(64, 32, [220, 30, 30, 255])
    paintRect(splitImg, 32, 0, 32, 32, [30, 80, 220, 255])

    const leftSquare = generateBeadPattern(splitImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 16,
      style: 'pixel',
      aspect: 'square',
      cropOffset: 0,
    })
    const rightSquare = generateBeadPattern(splitImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 16,
      style: 'pixel',
      aspect: 'square',
      cropOffset: 100,
    })

    expect(leftSquare.cols).toBe(16)
    expect(leftSquare.rows).toBe(16)
    expect(leftSquare.bom.length).toBe(1)
    expect(rightSquare.bom.length).toBe(1)
    expect(leftSquare.bom[0].code).not.toBe(rightSquare.bom[0].code)
  })

  it('illustration mode avoids muddy gray intermediates on crisp edges vs photo mode', () => {
    const edgeImg = makeSolidImageData(64, 64, [255, 255, 255, 255])
    for (let cy = 0; cy < 16; cy += 1) {
      for (let cx = 0; cx < 16; cx += 1) {
        // Left 1px of each 4x4 cell is black, right 3px is white
        paintRect(edgeImg, cx * 4, cy * 4, 1, 4, [5, 5, 5, 255])
      }
    }

    const illus = generateBeadPattern(edgeImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      style: 'illustration',
      maxColors: 12,
    })
    const photo = generateBeadPattern(edgeImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      style: 'photo',
      maxColors: 12,
    })

    // Illustration picks crisp white (dominant side of edge) rather than muddy gray
    expect(illus.bom[0].code).toBe('H2')
    expect(photo.bom[0].code).not.toBe('H2')
  })

  it('consolidates isolated low-contrast speckle in illustration mode while preserving 1px dark eyes and pixel mode', () => {
    // 16x16 white canvas with one low-contrast off-white stray pixel at (4,4) and one high-contrast black eye at (10,10)
    const img = makeSolidImageData(16, 16, [251, 251, 251, 255])
    paintRect(img, 4, 4, 1, 1, [235, 235, 235, 255]) // H10 light off-white speckle
    paintRect(img, 10, 10, 1, 1, [1, 1, 1, 255]) // H7 black eye

    const illus = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      style: 'illustration',
      maxColors: 16,
    })
    const pixel = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      style: 'pixel',
      maxColors: 16,
    })

    // Low-contrast stray pixel absorbed into surrounding H2 in illustration, kept distinct in pixel
    expect(illus.grid[4][4]).toBe('H2')
    expect(pixel.grid[4][4]).not.toBe('H2')
    // High-contrast 1px dark eye preserved in BOTH modes
    expect(illus.grid[10][10]).toBe('H7')
    expect(pixel.grid[10][10]).toBe('H7')
  })

  it('applies border flood-fill end-to-end inside generateBeadPattern when removeBgMode is flood-fill', () => {
    const img = makeSolidImageData(16, 16, [250, 250, 250, 255])
    paintRect(img, 4, 4, 8, 8, [229, 84, 31, 255])

    const pattern = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      style: 'pixel',
      removeBgMode: 'flood-fill',
      floodFillTolerance: 25,
      keepAlpha: false,
    })

    expect(pattern.grid[0][0]).toBe('')
    expect(pattern.grid[6][6]).not.toBe('')
    expect(pattern.totalBeads).toBe(64)
    expect(pattern.emptyPegs).toBe(192)
  })

  it('quantizes deterministically within maxColors, preserves anchors, and honors excludedCodes', () => {
    // Multi-color synthetic 32x32 image with 10 distinct vibrant swatches + black + white
    const img = makeSolidImageData(32, 32, [255, 255, 255, 255])
    const swatches: Array<[number, number, number, number]> = [
      [5, 5, 5, 255],
      [255, 255, 255, 255],
      [230, 40, 40, 255],
      [240, 120, 25, 255],
      [245, 220, 40, 255],
      [40, 180, 70, 255],
      [35, 190, 210, 255],
      [40, 80, 220, 255],
      [140, 55, 200, 255],
      [235, 110, 175, 255],
    ]
    for (let i = 0; i < swatches.length; i += 1) {
      const col = i % 4
      const row = Math.floor(i / 4)
      paintRect(img, col * 8, row * 8, 8, 8, swatches[i])
    }

    const opts: BeadPatternOptions = {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'mard',
      longEdge: 16,
      boardSize: 29,
      style: 'pixel',
      maxColors: 5,
    }
    const run1 = generateBeadPattern(img, opts)
    const run2 = generateBeadPattern(img, opts)

    expect(run1.bom.length).toBeLessThanOrEqual(5)
    expect(run1.grid).toEqual(run2.grid)

    const codes = new Set(run1.bom.map((b) => b.code))
    expect(codes.has('H2')).toBe(true) // white anchor preserved
    expect(codes.has('H7')).toBe(true) // black anchor preserved

    // Exclude the top non-anchor color and verify it never appears in output
    const excludedTarget = run1.bom.find((b) => b.code !== 'H2' && b.code !== 'H7')!.code
    const withExcluded = generateBeadPattern(img, {
      ...opts,
      excludedCodes: [excludedTarget],
    })
    expect(withExcluded.bom.some((b) => b.code === excludedTarget)).toBe(false)
    for (const row of withExcluded.grid) {
      expect(row.includes(excludedTarget)).toBe(false)
    }
  })

  it('slices multi-board patterns accurately and supports immutable editing and rare color merge', () => {
    const img = makeSolidImageData(60, 40, [229, 84, 31, 255])
    paintRect(img, 0, 0, 20, 20, [30, 90, 220, 255])
    paintRect(img, 40, 20, 20, 20, [0, 0, 0, 0]) // transparent quadrant -> empty pegs

    const result = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 60,
      boardSize: 29,
      style: 'pixel',
      keepAlpha: true,
    })

    expect(result.cols).toBe(60)
    expect(result.rows).toBe(40)
    expect(result.boardsX).toBe(3)
    expect(result.boardsY).toBe(2)
    expect(result.boardCount).toBe(6)
    expect(boardIndexToLabel(0)).toBe('A')
    expect(boardIndexToLabel(5)).toBe('F')
    expect(boardIndexToLabel(26)).toBe('AA')

    const fullSlice = sliceBeadBoard(result, -1)
    expect(fullSlice.index).toBe(-1)
    expect(fullSlice.totalBeads).toBe(result.totalBeads)

    let summedBeads = 0
    let summedEmpty = 0
    for (let i = 0; i < result.boardCount; i += 1) {
      const slice = sliceBeadBoard(result, i)
      expect(slice.label).toBe(boardIndexToLabel(i))
      summedBeads += slice.totalBeads
      summedEmpty += slice.emptyPegs
    }
    expect(summedBeads).toBe(result.totalBeads)
    expect(summedEmpty).toBe(result.emptyPegs)

    // Immutable manual edits & rare color merge
    const edited = setBeadGridCell(result.grid, 0, 0, 'P01')
    expect(edited).not.toBe(result.grid)
    expect(edited[0][0]).toBe('P01')
    expect(result.grid[0][0]).not.toBe('P01')

    const recomputed = recomputeBeadPatternStats(edited, 'perler', 29)
    expect(recomputed.bom.find((b) => b.code === 'P01')?.count).toBe(1)

    // Merge rare colors (<= 2 beads): P01 (count=1) merges into nearest remaining in-pattern color
    const merged = mergeRareBeadColors(edited, 'perler', 2)
    const afterMerge = recomputeBeadPatternStats(merged, 'perler', 29)
    expect(afterMerge.bom.find((b) => b.code === 'P01')).toBeUndefined()
    expect(afterMerge.totalBeads).toBe(recomputed.totalBeads)

    // Replace all cells of one color with another
    const primaryCode = afterMerge.bom[0].code
    const swapped = replaceBeadGridColor(merged, primaryCode, 'P18')
    const afterSwap = recomputeBeadPatternStats(swapped, 'perler', 29)
    expect(afterSwap.bom.some((b) => b.code === primaryCode)).toBe(false)
    expect(afterSwap.bom.some((b) => b.code === 'P18')).toBe(true)
  })
})

describe('createOriginalDemoMascotCanvas', () => {
  it('generates an original crisp transparent pixel mascot that quantizes cleanly', () => {
    const { createCanvas } = createRecordingCanvasFactory({ pixelBacked: true })
    const mascot = createOriginalDemoMascotCanvas(144, createCanvas)
    expect(mascot.width).toBe(144)
    expect(mascot.height).toBe(144)

    const ctx = mascot.getContext('2d')!
    const imgData = ctx.getImageData!(0, 0, 144, 144)
    // Top-left corner is transparent
    expect(imgData.data[3]).toBe(0)

    const pattern = generateBeadPattern(
      mascot,
      {
        ...DEFAULT_BEAD_PATTERN_OPTIONS,
        brand: 'mard',
        longEdge: 24,
        boardSize: 29,
        style: 'pixel',
        keepAlpha: true,
      },
      { createCanvas },
    )
    expect(pattern.cols).toBe(24)
    expect(pattern.rows).toBe(24)
    expect(pattern.totalBeads).toBeGreaterThan(150)
    expect(pattern.emptyPegs).toBeGreaterThan(100)
    expect(pattern.bom.length).toBeGreaterThanOrEqual(5)
  })
})

describe('beadPatternRender (3D preview, blueprint, multi-page A4 PDF, CSV)', () => {
  it('renders 3D bead preview with gradients and highlight dimming', () => {
    const img = makeSolidImageData(16, 16, [229, 84, 31, 255])
    paintRect(img, 0, 0, 8, 8, [30, 90, 220, 255])
    const result = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 16,
      boardSize: 29,
      style: 'pixel',
    })
    const slice = sliceBeadBoard(result, -1)

    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const preview = renderBeadPreviewCanvas(slice, 'perler', {
      highQuality: true,
      highlightCode: result.bom[0].code,
      createCanvas,
    })

    expect(preview.width).toBeGreaterThan(200)
    expect(preview.height).toBeGreaterThan(200)
    expect(canvases[0].gradients.length).toBe(result.totalBeads)
    expect(canvases[0].strokes.some((s) => s.strokeStyle === '#E5541F')).toBe(true)
  })

  it('renders multi-board printable blueprint with minimap, orange seams, blue 5-cell ticks, and BOM', () => {
    const img = makeSolidImageData(40, 40, [229, 84, 31, 255])
    paintRect(img, 0, 0, 20, 20, [30, 90, 220, 255])
    const result = generateBeadPattern(img, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 40,
      boardSize: 29,
      style: 'pixel',
    })
    expect(result.boardCount).toBe(4)

    const { createCanvas, canvases } = createRecordingCanvasFactory()
    const blueprint = renderBeadBlueprintCanvas(sliceBeadBoard(result, -1), result, {
      title: 'Moklu Fox',
      labels: DEFAULT_BEAD_BLUEPRINT_LABELS,
      createCanvas,
    })

    expect(blueprint.width).toBeGreaterThanOrEqual(1080)
    expect(blueprint.height).toBeGreaterThan(1000)

    const rec = canvases[0]
    // Orange pegboard seam stroke drawn
    expect(rec.strokes.some((s) => s.strokeStyle === '#E5541F')).toBe(true)
    // Blue 5-cell coordinate ruler labels drawn
    expect(rec.texts.some((t) => t.fillStyle === '#2563EB' && t.text === '5')).toBe(true)
    // Minimap panel letters A..D rendered
    expect(rec.texts.some((t) => t.text === 'A')).toBe(true)
    expect(rec.texts.some((t) => t.text === 'D')).toBe(true)
    // BOM code and count rendered
    expect(rec.texts.some((t) => t.text === result.bom[0].code)).toBe(true)
    expect(rec.texts.some((t) => t.text === `×${result.bom[0].count}`)).toBe(true)
  })

  it('exports valid single-page and multi-page A4 PDFs via pdfHelper and UTF-8 BOM CSV', async () => {
    const { createCanvas } = createRecordingCanvasFactory()

    // Single-board pattern -> 1-page PDF
    const singleImg = makeSolidImageData(16, 16, [229, 84, 31, 255])
    const singleResult = generateBeadPattern(singleImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 16,
      boardSize: 29,
      style: 'pixel',
    })
    const singlePdf = await exportBeadPatternPdf(singleResult, {
      title: 'Single Sheet',
      labels: DEFAULT_BEAD_BLUEPRINT_LABELS,
      createCanvas,
    })
    expect(singlePdf.type).toBe('application/pdf')
    const singleText = new TextDecoder('latin1').decode(await singlePdf.arrayBuffer())
    expect(singleText.startsWith('%PDF-1.4')).toBe(true)
    expect(singleText).toContain('/Count 1')
    expect(singleText.trimEnd().endsWith('%%EOF')).toBe(true)

    // 2x2 multi-board pattern -> 1 overview + 4 board pages = 5 pages
    const multiImg = makeSolidImageData(40, 40, [229, 84, 31, 255])
    const multiResult = generateBeadPattern(multiImg, {
      ...DEFAULT_BEAD_PATTERN_OPTIONS,
      brand: 'perler',
      longEdge: 40,
      boardSize: 29,
      style: 'pixel',
    })
    const multiPdf = await exportBeadPatternPdf(multiResult, {
      title: 'Multi Board',
      labels: DEFAULT_BEAD_BLUEPRINT_LABELS,
      createCanvas,
    })
    const multiText = new TextDecoder('latin1').decode(await multiPdf.arrayBuffer())
    expect(multiText.startsWith('%PDF-1.4')).toBe(true)
    expect(multiText).toContain('/Count 5')

    // UTF-8 BOM CSV formatting and escaping
    const csv = buildBeadBomCsv(
      [
        { code: 'H2', hex: '#FBFBFB', name: 'White, "Pure"', nameZh: '纯白', dark: false, count: 42 },
        { code: 'H7', hex: '#010101', name: 'Black', nameZh: '纯黑', dark: true, count: 18 },
      ],
      new Set(['H2']),
    )
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('Code,Name,Hex,Count,Prepared')
    expect(csv).toContain('H2,"White, ""Pure"" (纯白)",#FBFBFB,42,Yes')
    expect(csv).toContain('H7,Black (纯黑),#010101,18,No')
  })
})
