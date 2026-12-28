/**
 * [INPUT]: depends on ./beadPalettes (BeadBrandId, getBeadPalette, parseHexRgb), ./beadPatternEngine (BeadBoardSlice, BeadBomEntry, BeadPatternResult, boardIndexToLabel, sliceBeadBoard), ./canvasHelpers (canvasToBlob, clampCanvasDimensions, clampNumber, createCanvas, get2dContext, traceRoundedRectPath), ./pdfHelper (createMultiPagePdfFromJpegs), and ./types (CanvasContextLike, CanvasFactory, CanvasGradientLike, CanvasLike)
 * [OUTPUT]: exports BeadBlueprintLabels, DEFAULT_BEAD_BLUEPRINT_LABELS, BeadBlueprintResultMeta, BeadPreviewRenderOptions, BeadBlueprintRenderOptions, BeadPdfExportOptions, BeadBomCsvHeaders, renderBeadPreviewCanvas, renderBeadBlueprintCanvas, exportBeadPatternPdf, and buildBeadBomCsv
 * [POS]: pure Canvas 2D & multi-page A4 PDF / UTF-8 BOM CSV renderer for fuse-bead patterns inside src/tools; zero external dependencies and SSR-safe
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { type BeadBrandId, getBeadPalette, parseHexRgb } from './beadPalettes'
import {
  type BeadBoardSlice,
  type BeadBomEntry,
  type BeadPatternResult,
  boardIndexToLabel,
  sliceBeadBoard,
} from './beadPatternEngine'
import {
  canvasToBlob,
  clampCanvasDimensions,
  clampNumber,
  createCanvas,
  get2dContext,
  traceRoundedRectPath,
} from './canvasHelpers'
import { createMultiPagePdfFromJpegs, type MultiPagePdfPageInput } from './pdfHelper'
import type { CanvasContextLike, CanvasFactory, CanvasGradientLike, CanvasLike } from './types'

export interface BeadBlueprintLabels {
  sheetTitle: string
  boardSheetTitle: (panel: string) => string
  colsByRows: string
  totalBeads: string
  colorsUsed: string
  legendTitle: string
  boardDivisionHint: (bx: number, by: number, size: number) => string
  singleBoardHint: string
  sliceRangeHint: (r1: number, r2: number, c1: number, c2: number) => string
  emptyPegHint: (count: number) => string
  legendMetaHint: string
  emptyBoardText: string
  footerHint: (brandLabel: string) => string
  footerBoard: (panel: string, idx: number, total: number) => string
  footerFull: (cols: number, rows: number) => string
}

export const DEFAULT_BEAD_BLUEPRINT_LABELS: BeadBlueprintLabels = {
  sheetTitle: 'Fuse-Bead Pattern Blueprint',
  boardSheetTitle: (panel) => `Pegboard ${panel} Blueprint`,
  colsByRows: 'Grid',
  totalBeads: 'Beads',
  colorsUsed: 'Colors',
  legendTitle: 'Color Legend (BOM)',
  boardDivisionHint: (bx, by, size) => `${bx}×${by} pegboards (${size}×${size} each)`,
  singleBoardHint: 'Fits on 1 pegboard',
  sliceRangeHint: (r1, r2, c1, c2) => `Rows ${r1}–${r2} · Cols ${c1}–${c2}`,
  emptyPegHint: (count) => `${count} empty pegs`,
  legendMetaHint: 'Sorted by bead count',
  emptyBoardText: 'No beads on this board',
  footerHint: (brandLabel) => `Moklu · ${brandLabel}`,
  footerBoard: (panel, idx, total) => `Board ${panel} (${idx}/${total})`,
  footerFull: (cols, rows) => `Full Sheet (${cols}×${rows})`,
}

export type BeadBlueprintResultMeta = Pick<
  BeadPatternResult,
  'brand' | 'cols' | 'rows' | 'boardSize' | 'boardsX' | 'boardsY' | 'boardCount'
>

export interface BeadPreviewRenderOptions {
  highQuality?: boolean
  highlightCode?: string
  createCanvas?: CanvasFactory
}

export interface BeadBlueprintRenderOptions {
  title: string
  labels: BeadBlueprintLabels
  compact?: boolean
  highlightCode?: string
  createCanvas?: CanvasFactory
}

export interface BeadPdfExportOptions {
  title: string
  labels: BeadBlueprintLabels
  createCanvas?: CanvasFactory
}

export interface BeadBomCsvHeaders {
  code?: string
  name?: string
  hex?: string
  count?: string
  prepared?: string
}

// Moklu design system tokens for crisp printed blueprints
const SIGNAL_ORANGE = '#E5541F'
const SIGNAL_ORANGE_SOFT = '#FCF2ED'
const RULER_BLUE = '#2563EB'
const INK_PRIMARY = '#18181B'
const INK_MUTED = '#52525B'
const BORDER_LIGHT = '#E4E4E7'
const SURFACE_PAPER = '#FFFFFF'
const SURFACE_SUBTLE = '#F4F4F5'
const EMPTY_PEG_BG = '#F8FAFC'
const FONT_SANS = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

type RadialGradientCapableCtx = CanvasContextLike & {
  createRadialGradient?: (
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ) => CanvasGradientLike
}

function adjustHexBrightness(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex)
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  const nr = factor >= 1 ? clampByte(r + (255 - r) * (factor - 1)) : clampByte(r * factor)
  const ng = factor >= 1 ? clampByte(g + (255 - g) * (factor - 1)) : clampByte(g * factor)
  const nb = factor >= 1 ? clampByte(b + (255 - b) * (factor - 1)) : clampByte(b * factor)
  return `rgb(${nr}, ${ng}, ${nb})`
}

function fillCirclePath(
  ctx: CanvasContextLike,
  cx: number,
  cy: number,
  radius: number,
): void {
  const r = Math.max(0.5, radius)
  traceRoundedRectPath(ctx, cx - r, cy - r, r * 2, r * 2, r)
  ctx.fill()
}

function strokeCirclePath(
  ctx: CanvasContextLike,
  cx: number,
  cy: number,
  radius: number,
): void {
  const r = Math.max(0.5, radius)
  traceRoundedRectPath(ctx, cx - r, cy - r, r * 2, r * 2, r)
  ctx.stroke()
}

// ============================================================================
// 1. 3D Shaded Plastic Bead Preview Renderer
// ============================================================================

/**
 * Render a 3D shaded plastic fuse-bead preview canvas with cylindrical rim shadow,
 * subtle top-left specular highlight, hollow center pin hole, and optional color highlight.
 */
export function renderBeadPreviewCanvas(
  slice: BeadBoardSlice,
  brand: BeadBrandId,
  options: BeadPreviewRenderOptions = {},
): CanvasLike {
  const cols = Math.max(1, slice.cols)
  const rows = Math.max(1, slice.rows)
  const maxDim = Math.max(cols, rows)
  const highQuality = options.highQuality === true
  const targetCell = highQuality
    ? Math.round(clampNumber(Math.floor(1560 / maxDim), 18, 42))
    : Math.round(clampNumber(Math.floor(880 / maxDim), 12, 28))
  const pad = Math.max(8, Math.round(targetCell * 0.65))

  const rawW = cols * targetCell + pad * 2
  const rawH = rows * targetCell + pad * 2
  const clamped = clampCanvasDimensions(rawW, rawH)
  const scale = clamped.scaleFactor
  const cell = Math.max(4, targetCell * scale)
  const padScaled = pad * scale
  const width = clamped.width
  const height = clamped.height

  const canvas = createCanvas(width, height, options.createCanvas)
  const ctx = get2dContext(canvas)
  const palette = getBeadPalette(brand)
  const highlightCode = options.highlightCode?.trim() || ''
  const radialCtx = ctx as RadialGradientCapableCtx
  const hasRadial = typeof radialCtx.createRadialGradient === 'function'

  // Matte pegboard base surface
  ctx.fillStyle = SURFACE_SUBTLE
  ctx.fillRect(0, 0, width, height)

  // Subtle pegboard inset frame
  ctx.strokeStyle = BORDER_LIGHT
  ctx.lineWidth = Math.max(1, Math.round(cell * 0.06))
  ctx.strokeRect(
    padScaled - Math.max(2, cell * 0.18),
    padScaled - Math.max(2, cell * 0.18),
    cols * cell + Math.max(4, cell * 0.36),
    rows * cell + Math.max(4, cell * 0.36),
  )

  const beadSize = cell * 0.92
  const beadOffset = (cell - beadSize) * 0.5
  const beadRadius = beadSize * 0.42
  const holeRadius = Math.max(1.2, cell * 0.165)
  const shadowOffset = Math.max(0.75, cell * 0.055)

  for (let y = 0; y < slice.rows; y += 1) {
    const row = slice.grid[y]
    const cy = padScaled + y * cell + cell * 0.5
    for (let x = 0; x < slice.cols; x += 1) {
      const code = row?.[x] ?? ''
      const cx = padScaled + x * cell + cell * 0.5

      if (!code) {
        // Subtle empty peg pin dot
        ctx.fillStyle = '#D4D4D8'
        fillCirclePath(ctx, cx, cy, Math.max(1, cell * 0.11))
        continue
      }

      const spec = palette.byCode[code]
      const hex = spec?.hex ?? '#888888'
      const isHighlighted = highlightCode !== '' && code === highlightCode
      const isDimmed = highlightCode !== '' && code !== highlightCode

      ctx.save()
      if (isDimmed) {
        ctx.globalAlpha = 0.16
      }

      const bx = padScaled + x * cell + beadOffset
      const by = padScaled + y * cell + beadOffset

      // 1. Cylindrical drop/rim shadow
      ctx.fillStyle = adjustHexBrightness(hex, 0.58)
      traceRoundedRectPath(
        ctx,
        bx + shadowOffset,
        by + shadowOffset,
        beadSize,
        beadSize,
        beadRadius,
      )
      ctx.fill()

      // 2. Main plastic bead body
      ctx.fillStyle = hex
      traceRoundedRectPath(ctx, bx, by, beadSize, beadSize, beadRadius)
      ctx.fill()

      // 3. 3D specular highlight + rim shading
      if (hasRadial) {
        const sheen = radialCtx.createRadialGradient!(
          bx + beadSize * 0.32,
          by + beadSize * 0.28,
          beadSize * 0.04,
          cx,
          cy,
          beadSize * 0.62,
        )
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
        sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)')
        sheen.addColorStop(0.82, 'rgba(0, 0, 0, 0.04)')
        sheen.addColorStop(1, 'rgba(0, 0, 0, 0.26)')
        ctx.fillStyle = sheen
      } else {
        const sheen = ctx.createLinearGradient(bx, by, bx + beadSize, by + beadSize)
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.34)')
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)')
        sheen.addColorStop(1, 'rgba(0, 0, 0, 0.24)')
        ctx.fillStyle = sheen
      }
      traceRoundedRectPath(ctx, bx, by, beadSize, beadSize, beadRadius)
      ctx.fill()

      // 4. Inner cylindrical rim lip & hollow center pin hole
      ctx.fillStyle = spec?.dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(24, 24, 27, 0.28)'
      fillCirclePath(ctx, cx, cy, holeRadius * 1.18)

      ctx.fillStyle = SURFACE_SUBTLE
      fillCirclePath(ctx, cx, cy, holeRadius * 0.86)

      // Subtle dark inner shadow crescent inside hole
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)'
      ctx.lineWidth = Math.max(0.6, cell * 0.035)
      strokeCirclePath(ctx, cx, cy, holeRadius * 0.92)

      // 5. Active highlight focus ring
      if (isHighlighted) {
        ctx.strokeStyle = SIGNAL_ORANGE
        ctx.lineWidth = Math.max(1.5, cell * 0.1)
        traceRoundedRectPath(ctx, bx - 1, by - 1, beadSize + 2, beadSize + 2, beadRadius + 1)
        ctx.stroke()
      }

      ctx.restore()
    }
  }

  return canvas
}

// ============================================================================
// 2. Printable High-Resolution Construction Blueprint Renderer
// ============================================================================

function drawBoardMinimap(
  ctx: CanvasContextLike,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number,
  boardsX: number,
  boardsY: number,
  activeBoardIndex: number,
): void {
  const gap = 4
  const tileW = Math.max(18, Math.min(34, Math.floor((maxWidth - gap * (boardsX - 1)) / boardsX)))
  const tileH = Math.max(18, Math.min(34, Math.floor((maxHeight - gap * (boardsY - 1)) / boardsY)))
  const tile = Math.min(tileW, tileH)
  const totalW = tile * boardsX + gap * (boardsX - 1)
  const totalH = tile * boardsY + gap * (boardsY - 1)
  const startX = x + (maxWidth - totalW)
  const startY = y + Math.max(0, (maxHeight - totalH) * 0.5)

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.max(10, Math.round(tile * 0.44))}px ${FONT_SANS}`

  let idx = 0
  for (let by = 0; by < boardsY; by += 1) {
    for (let bx = 0; bx < boardsX; bx += 1) {
      const tx = startX + bx * (tile + gap)
      const ty = startY + by * (tile + gap)
      const isActive = activeBoardIndex < 0 || activeBoardIndex === idx

      traceRoundedRectPath(ctx, tx, ty, tile, tile, 5)
      ctx.fillStyle = isActive
        ? activeBoardIndex < 0
          ? SIGNAL_ORANGE_SOFT
          : SIGNAL_ORANGE
        : SURFACE_SUBTLE
      ctx.fill()

      ctx.strokeStyle = isActive ? SIGNAL_ORANGE : BORDER_LIGHT
      ctx.lineWidth = isActive ? 1.5 : 1
      ctx.stroke()

      ctx.fillStyle =
        activeBoardIndex >= 0 && isActive
          ? '#FFFFFF'
          : isActive
            ? SIGNAL_ORANGE
            : INK_MUTED
      ctx.fillText(boardIndexToLabel(idx), tx + tile * 0.5, ty + tile * 0.5 + 0.5)
      idx += 1
    }
  }
  ctx.restore()
}

/**
 * Render a high-resolution printable construction blueprint sheet featuring:
 * - Header KPIs, range/board-division metadata, and multi-board A/B/C/D minimap
 * - 4-sided 1-based global coordinate rulers with every-5-cell blue ticks
 * - Adaptive dark/light cell grid lines, orange pegboard seam lines, and high-contrast code labels
 * - Multi-column BOM legend and print footer
 */
export function renderBeadBlueprintCanvas(
  slice: BeadBoardSlice,
  resultMeta: BeadBlueprintResultMeta,
  options: BeadBlueprintRenderOptions,
): CanvasLike {
  const cols = Math.max(1, slice.cols)
  const rows = Math.max(1, slice.rows)
  const compact = options.compact === true
  const { labels } = options
  const palette = getBeadPalette(resultMeta.brand)
  const highlightCode = options.highlightCode?.trim() || ''

  // Pick crisp readable cell pitch that scales cleanly from 16x16 up to 208x208
  const maxGridDim = Math.max(cols, rows)
  const targetCell = compact
    ? Math.round(clampNumber(Math.floor(1100 / maxGridDim), 14, 30))
    : Math.round(clampNumber(Math.floor(1760 / maxGridDim), 18, 42))

  const margin = compact ? 28 : 44
  const rulerThickness = Math.max(24, Math.round(targetCell * 1.15))
  const headerHeight = compact ? 92 : 122
  const gridPixelW = cols * targetCell
  const gridPixelH = rows * targetCell

  const minSheetWidth = compact ? 740 : 1080
  const sheetContentW = Math.max(minSheetWidth - margin * 2, gridPixelW + rulerThickness * 2)
  const sheetW = sheetContentW + margin * 2

  // Compute multi-column BOM legend geometry
  const bomCount = slice.bom.length
  const legendCols = Math.max(
    2,
    Math.min(compact ? 4 : 6, Math.floor(sheetContentW / (compact ? 170 : 195))),
  )
  const legendRows = bomCount > 0 ? Math.ceil(bomCount / legendCols) : 0
  const legendItemH = compact ? 32 : 38
  const legendGap = compact ? 8 : 10
  const legendHeaderH = bomCount > 0 ? (compact ? 36 : 44) : 0
  const legendBodyH =
    legendRows > 0 ? legendRows * legendItemH + Math.max(0, legendRows - 1) * legendGap : 0
  const legendSectionH = bomCount > 0 ? legendHeaderH + legendBodyH + 22 : 16
  const footerHeight = compact ? 38 : 48

  const rawTotalH =
    margin +
    headerHeight +
    gridPixelH +
    rulerThickness * 2 +
    24 +
    legendSectionH +
    footerHeight +
    margin

  const clamped = clampCanvasDimensions(sheetW, rawTotalH)
  const s = clamped.scaleFactor
  const canvas = createCanvas(clamped.width, clamped.height, options.createCanvas)
  const ctx = get2dContext(canvas)

  // Scale logical blueprint coordinates cleanly onto clamped canvas dimensions
  ctx.save()
  if (s !== 1) {
    ctx.scale(s, s)
  }

  // White paper background
  ctx.fillStyle = SURFACE_PAPER
  ctx.fillRect(0, 0, sheetW, rawTotalH)

  // --- HEADER BAND ---
  const sheetHeading =
    slice.index >= 0 ? labels.boardSheetTitle(slice.label) : labels.sheetTitle
  const titleText = options.title.trim() ? `${sheetHeading} · ${options.title.trim()}` : sheetHeading
  const hasMinimap = resultMeta.boardCount > 1
  const minimapReserveW = hasMinimap ? Math.min(200, Math.max(96, resultMeta.boardsX * 36)) : 0

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = INK_PRIMARY
  ctx.font = `700 ${compact ? 20 : 26}px ${FONT_SANS}`
  ctx.fillText(titleText, margin, margin, sheetContentW - minimapReserveW - 12)

  // KPI pills
  const kpiY = margin + (compact ? 30 : 38)
  const kpiItems: Array<{ label: string; value: string }> = [
    { label: labels.colsByRows, value: `${cols}×${rows}` },
    { label: labels.totalBeads, value: String(slice.totalBeads) },
    { label: labels.colorsUsed, value: String(slice.bom.length) },
  ]
  let kpiX = margin
  const kpiH = compact ? 24 : 28
  for (let i = 0; i < kpiItems.length; i += 1) {
    const item = kpiItems[i]
    const pillText = `${item.label}: ${item.value}`
    const pillW = Math.max(compact ? 96 : 114, pillText.length * (compact ? 7.6 : 8.8) + 22)
    traceRoundedRectPath(ctx, kpiX, kpiY, pillW, kpiH, 6)
    ctx.fillStyle = SURFACE_SUBTLE
    ctx.fill()
    ctx.strokeStyle = BORDER_LIGHT
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = INK_PRIMARY
    ctx.font = `600 ${compact ? 12 : 13}px ${FONT_SANS}`
    ctx.textBaseline = 'middle'
    ctx.fillText(pillText, kpiX + 11, kpiY + kpiH * 0.5)
    kpiX += pillW + 8
  }

  // Board hint & empty-peg subtitle
  const hintY = kpiY + kpiH + (compact ? 10 : 12)
  const primaryHint =
    slice.index >= 0
      ? labels.sliceRangeHint(
          slice.dy + 1,
          slice.dy + slice.rows,
          slice.dx + 1,
          slice.dx + slice.cols,
        )
      : resultMeta.boardCount > 1
        ? labels.boardDivisionHint(resultMeta.boardsX, resultMeta.boardsY, resultMeta.boardSize)
        : labels.singleBoardHint
  const fullHint =
    slice.emptyPegs > 0
      ? `${primaryHint}  ·  ${labels.emptyPegHint(slice.emptyPegs)}`
      : primaryHint

  ctx.textBaseline = 'top'
  ctx.fillStyle = INK_MUTED
  ctx.font = `500 ${compact ? 12 : 13}px ${FONT_SANS}`
  ctx.fillText(fullHint, margin, hintY, sheetContentW - minimapReserveW - 12)

  if (hasMinimap) {
    drawBoardMinimap(
      ctx,
      sheetW - margin - minimapReserveW,
      margin,
      minimapReserveW,
      headerHeight - 16,
      resultMeta.boardsX,
      resultMeta.boardsY,
      slice.index,
    )
  }

  // Header divider line
  const headerBottomY = margin + headerHeight - 8
  ctx.strokeStyle = BORDER_LIGHT
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(margin, headerBottomY)
  ctx.lineTo(sheetW - margin, headerBottomY)
  ctx.stroke()

  // --- MAIN PEG GRID + 4-SIDED RULERS ---
  const gridLeft = Math.round(margin + (sheetContentW - gridPixelW) * 0.5)
  const gridTop = margin + headerHeight + rulerThickness
  const gridRight = gridLeft + gridPixelW
  const gridBottom = gridTop + gridPixelH

  // 4-sided coordinate ticks (1-based global coordinates, blue every 5 cells)
  const tickFontPx = Math.max(9, Math.min(13, Math.round(targetCell * 0.44)))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let c = 0; c < cols; c += 1) {
    const globalCol = slice.dx + c + 1
    const isMajor = globalCol === 1 || globalCol % 5 === 0 || c === cols - 1
    if (!isMajor && targetCell < 24) continue
    const cx = gridLeft + c * targetCell + targetCell * 0.5
    ctx.fillStyle = globalCol % 5 === 0 ? RULER_BLUE : INK_MUTED
    ctx.font = `${globalCol % 5 === 0 ? 700 : 500} ${tickFontPx}px ${FONT_MONO}`
    ctx.fillText(String(globalCol), cx, gridTop - rulerThickness * 0.46)
    ctx.fillText(String(globalCol), cx, gridBottom + rulerThickness * 0.48)
  }

  for (let r = 0; r < rows; r += 1) {
    const globalRow = slice.dy + r + 1
    const isMajor = globalRow === 1 || globalRow % 5 === 0 || r === rows - 1
    if (!isMajor && targetCell < 24) continue
    const cy = gridTop + r * targetCell + targetCell * 0.5
    ctx.fillStyle = globalRow % 5 === 0 ? RULER_BLUE : INK_MUTED
    ctx.font = `${globalRow % 5 === 0 ? 700 : 500} ${tickFontPx}px ${FONT_MONO}`
    ctx.fillText(String(globalRow), gridLeft - rulerThickness * 0.48, cy)
    ctx.fillText(String(globalRow), gridRight + rulerThickness * 0.48, cy)
  }

  // Draw peg cells + adaptive grid hairlines + centered high-contrast color codes
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const baseCodeFont = Math.max(7, Math.floor(targetCell * 0.38))

  for (let r = 0; r < rows; r += 1) {
    const row = slice.grid[r]
    const py = gridTop + r * targetCell
    for (let c = 0; c < cols; c += 1) {
      const code = row?.[c] ?? ''
      const px = gridLeft + c * targetCell

      if (!code) {
        ctx.fillStyle = EMPTY_PEG_BG
        ctx.fillRect(px, py, targetCell, targetCell)
        ctx.fillStyle = '#CBD5E1'
        fillCirclePath(ctx, px + targetCell * 0.5, py + targetCell * 0.5, Math.max(1, targetCell * 0.08))
        ctx.strokeStyle = 'rgba(24, 24, 27, 0.1)'
        ctx.lineWidth = 0.6
        ctx.strokeRect(px, py, targetCell, targetCell)
        continue
      }

      const spec = palette.byCode[code]
      const hex = spec?.hex ?? '#888888'
      const isDark = spec?.dark ?? false
      const isDimmed = highlightCode !== '' && code !== highlightCode

      ctx.save()
      if (isDimmed) {
        ctx.globalAlpha = 0.18
      }

      ctx.fillStyle = hex
      ctx.fillRect(px, py, targetCell, targetCell)

      // Adaptive light/dark cell grid border
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(24, 24, 27, 0.16)'
      ctx.lineWidth = 0.75
      ctx.strokeRect(px, py, targetCell, targetCell)

      // High-contrast code label sized cleanly to fit 2–4 char codes
      const codeFontPx =
        code.length >= 4
          ? Math.max(6, Math.floor(baseCodeFont * 0.78))
          : code.length === 3
            ? Math.max(7, Math.floor(baseCodeFont * 0.9))
            : baseCodeFont
      ctx.fillStyle = isDark ? '#FFFFFF' : INK_PRIMARY
      ctx.font = `700 ${codeFontPx}px ${FONT_MONO}`
      ctx.fillText(code, px + targetCell * 0.5, py + targetCell * 0.5 + 0.5, targetCell - 2)

      ctx.restore()
    }
  }

  // Every-5-cell cobalt blue major guide lines
  ctx.save()
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.48)'
  ctx.lineWidth = 1.25
  ctx.beginPath()
  for (let c = 1; c < cols; c += 1) {
    if ((slice.dx + c) % 5 === 0) {
      const gx = gridLeft + c * targetCell
      ctx.moveTo(gx, gridTop)
      ctx.lineTo(gx, gridBottom)
    }
  }
  for (let r = 1; r < rows; r += 1) {
    if ((slice.dy + r) % 5 === 0) {
      const gy = gridTop + r * targetCell
      ctx.moveTo(gridLeft, gy)
      ctx.lineTo(gridRight, gy)
    }
  }
  ctx.stroke()
  ctx.restore()

  // Outer crisp border around peg grid
  ctx.strokeStyle = INK_PRIMARY
  ctx.lineWidth = 1.6
  ctx.strokeRect(gridLeft, gridTop, gridPixelW, gridPixelH)

  // Orange pegboard seam lines + panel corner badges on full-sheet multi-board view
  if (slice.index < 0 && resultMeta.boardCount > 1) {
    ctx.save()
    ctx.strokeStyle = SIGNAL_ORANGE
    ctx.lineWidth = Math.max(2.5, targetCell * 0.11)
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([8, 4])
    }
    ctx.beginPath()
    for (let bx = 1; bx < resultMeta.boardsX; bx += 1) {
      const sx = gridLeft + bx * resultMeta.boardSize * targetCell
      if (sx < gridRight) {
        ctx.moveTo(sx, gridTop - 6)
        ctx.lineTo(sx, gridBottom + 6)
      }
    }
    for (let by = 1; by < resultMeta.boardsY; by += 1) {
      const sy = gridTop + by * resultMeta.boardSize * targetCell
      if (sy < gridBottom) {
        ctx.moveTo(gridLeft - 6, sy)
        ctx.lineTo(gridRight + 6, sy)
      }
    }
    ctx.stroke()
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([])
    }

    // Subtle corner panel badges (A, B, C...)
    let panelIdx = 0
    for (let by = 0; by < resultMeta.boardsY; by += 1) {
      for (let bx = 0; bx < resultMeta.boardsX; bx += 1) {
        const badgeX = gridLeft + bx * resultMeta.boardSize * targetCell + 5
        const badgeY = gridTop + by * resultMeta.boardSize * targetCell + 5
        const badgeSize = Math.max(18, Math.min(26, Math.round(targetCell * 0.85)))
        traceRoundedRectPath(ctx, badgeX, badgeY, badgeSize, badgeSize, 4)
        ctx.fillStyle = SIGNAL_ORANGE
        ctx.fill()
        ctx.fillStyle = '#FFFFFF'
        ctx.font = `700 ${Math.max(10, Math.round(badgeSize * 0.56))}px ${FONT_SANS}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(
          boardIndexToLabel(panelIdx),
          badgeX + badgeSize * 0.5,
          badgeY + badgeSize * 0.5 + 0.5,
        )
        panelIdx += 1
      }
    }
    ctx.restore()
  }

  // Empty board state message
  if (slice.totalBeads === 0) {
    ctx.save()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
    ctx.fillRect(gridLeft + 4, gridTop + gridPixelH * 0.5 - 24, gridPixelW - 8, 48)
    ctx.fillStyle = INK_MUTED
    ctx.font = `600 ${compact ? 14 : 16}px ${FONT_SANS}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(labels.emptyBoardText, gridLeft + gridPixelW * 0.5, gridTop + gridPixelH * 0.5)
    ctx.restore()
  }

  // --- MULTI-COLUMN BOM LEGEND ---
  const legendTopY = gridBottom + rulerThickness + 24
  if (bomCount > 0) {
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = INK_PRIMARY
    ctx.font = `700 ${compact ? 14 : 16}px ${FONT_SANS}`
    ctx.fillText(labels.legendTitle, margin, legendTopY)

    ctx.textAlign = 'right'
    ctx.fillStyle = INK_MUTED
    ctx.font = `500 ${compact ? 11 : 12}px ${FONT_SANS}`
    ctx.fillText(labels.legendMetaHint, sheetW - margin, legendTopY + 3)

    const colW = (sheetContentW - legendGap * (legendCols - 1)) / legendCols
    const startItemsY = legendTopY + legendHeaderH

    for (let i = 0; i < slice.bom.length; i += 1) {
      const entry = slice.bom[i]
      const col = i % legendCols
      const row = Math.floor(i / legendCols)
      const ix = margin + col * (colW + legendGap)
      const iy = startItemsY + row * (legendItemH + legendGap)

      traceRoundedRectPath(ctx, ix, iy, colW, legendItemH, 6)
      ctx.fillStyle = SURFACE_SUBTLE
      ctx.fill()
      ctx.strokeStyle = BORDER_LIGHT
      ctx.lineWidth = 1
      ctx.stroke()

      // Swatch badge with code
      const swatchW = compact ? 38 : 44
      const swatchH = legendItemH - 8
      traceRoundedRectPath(ctx, ix + 4, iy + 4, swatchW, swatchH, 4)
      ctx.fillStyle = entry.hex
      ctx.fill()
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)'
      ctx.lineWidth = 0.75
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = entry.dark ? '#FFFFFF' : INK_PRIMARY
      ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`
      ctx.fillText(entry.code, ix + 4 + swatchW * 0.5, iy + 4 + swatchH * 0.5 + 0.5, swatchW - 4)

      // Name & bead count
      const countText = `×${entry.count}`
      ctx.textAlign = 'right'
      ctx.fillStyle = INK_PRIMARY
      ctx.font = `700 ${compact ? 11 : 12}px ${FONT_MONO}`
      ctx.fillText(countText, ix + colW - 8, iy + legendItemH * 0.5 + 0.5)

      const nameLeft = ix + 4 + swatchW + 8
      const nameMaxW = Math.max(24, colW - swatchW - 58)
      ctx.textAlign = 'left'
      ctx.fillStyle = INK_MUTED
      ctx.font = `500 ${compact ? 11 : 12}px ${FONT_SANS}`
      ctx.fillText(entry.name, nameLeft, iy + legendItemH * 0.5 + 0.5, nameMaxW)
    }
  }

  // --- FOOTER BAR ---
  const footerY = rawTotalH - margin - footerHeight + 12
  ctx.strokeStyle = BORDER_LIGHT
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(margin, footerY)
  ctx.lineTo(sheetW - margin, footerY)
  ctx.stroke()

  ctx.textBaseline = 'middle'
  ctx.fillStyle = INK_MUTED
  ctx.font = `500 ${compact ? 11 : 12}px ${FONT_SANS}`
  ctx.textAlign = 'left'
  ctx.fillText(labels.footerHint(palette.label), margin, footerY + 18)

  ctx.textAlign = 'right'
  const rightFooter =
    slice.index >= 0
      ? labels.footerBoard(slice.label, slice.index + 1, resultMeta.boardCount)
      : labels.footerFull(slice.cols, slice.rows)
  ctx.fillText(rightFooter, sheetW - margin, footerY + 18)

  ctx.restore()
  return canvas
}

// ============================================================================
// 3. Multi-Page A4 Printable PDF Export (via ./pdfHelper)
// ============================================================================

async function renderBlueprintJpegPage(
  slice: BeadBoardSlice,
  result: BeadPatternResult,
  options: BeadPdfExportOptions,
): Promise<MultiPagePdfPageInput> {
  const canvas = renderBeadBlueprintCanvas(slice, result, {
    title: options.title,
    labels: options.labels,
    createCanvas: options.createCanvas,
  })
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer())
  return {
    jpegBytes,
    pixelWidth: canvas.width,
    pixelHeight: canvas.height,
  }
}

/**
 * Export a multi-page A4 PDF blueprint using Moklu's zero-dependency PDF 1.4 builder.
 * Page 1 contains the full pattern overview; when `result.boardCount > 1`, appends
 * one dedicated A4 page per pegboard slice (A, B, C, ...).
 */
export async function exportBeadPatternPdf(
  result: BeadPatternResult,
  options: BeadPdfExportOptions,
): Promise<Blob> {
  const pages: MultiPagePdfPageInput[] = []

  // Page 1: Full overview blueprint
  pages.push(await renderBlueprintJpegPage(sliceBeadBoard(result, -1), result, options))

  // Subsequent pages: 1 per pegboard slice when multi-board
  if (result.boardCount > 1) {
    for (let i = 0; i < result.boardCount; i += 1) {
      pages.push(await renderBlueprintJpegPage(sliceBeadBoard(result, i), result, options))
    }
  }

  return createMultiPagePdfFromJpegs(pages, {
    pageSize: 'a4',
    orientation: result.cols > result.rows * 1.25 ? 'landscape' : 'portrait',
    margin: 'normal',
  })
}

// ============================================================================
// 4. UTF-8 BOM CSV Bill of Materials Export
// ============================================================================

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/**
 * Build a UTF-8 BOM-prefixed RFC-4180 CSV checklist from a bead BOM array.
 */
export function buildBeadBomCsv(
  bom: readonly BeadBomEntry[],
  preparedCodes?: ReadonlySet<string> | readonly string[],
  headers?: BeadBomCsvHeaders,
): string {
  const preparedSet =
    preparedCodes instanceof Set
      ? preparedCodes
      : Array.isArray(preparedCodes)
        ? new Set(preparedCodes)
        : new Set<string>()

  const cols = [
    headers?.code ?? 'Code',
    headers?.name ?? 'Name',
    headers?.hex ?? 'Hex',
    headers?.count ?? 'Count',
    headers?.prepared ?? 'Prepared',
  ]

  const lines: string[] = [cols.map(escapeCsvField).join(',')]
  for (let i = 0; i < bom.length; i += 1) {
    const entry = bom[i]
    const row = [
      entry.code,
      entry.nameZh ? `${entry.name} (${entry.nameZh})` : entry.name,
      entry.hex,
      String(entry.count),
      preparedSet.has(entry.code) ? 'Yes' : 'No',
    ]
    lines.push(row.map(escapeCsvField).join(','))
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`
}
