/**
 * [INPUT]: depends on canvasHelpers for Canvas 2D creation/encoding, createSinglePagePdfFromJpeg from ./pdfHelper, and print sheet types from ./types
 * [OUTPUT]: exports computeIdPhotoSheetLayout and composeIdPhotoPrintSheet for 300 DPI 4R 6-inch (auto/tight/safe-margin) and A4 PNG / JPEG / PDF 1.4 print sheets
 * [POS]: 300 DPI ID photo print sheet layout solver & exterior/interior cut-guide renderer in src/tools; re-exported through ./idPhotoEngine and ./index
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  canvasToBlob,
  createCanvas,
  fillBackground,
  get2dContext,
  sanitizeFilenameStem,
} from './canvasHelpers'
import { createSinglePagePdfFromJpeg } from './pdfHelper'
import type {
  CanvasContextLike,
  IdPhotoPrintSheetLayout,
  IdPhotoPrintSheetOptions,
  IdPhotoPrintSheetResult,
  IdPhotoSheetLayoutMode,
  IdPhotoSheetPaper,
  Rect,
} from './types'

function solveSheetGrid(
  paperW: number,
  paperH: number,
  photoW: number,
  photoH: number,
  marginPx: number,
  gapPx: number,
  tightFit = false,
): IdPhotoPrintSheetLayout {
  const usableW = Math.max(1, paperW - marginPx * 2)
  const usableH = Math.max(1, paperH - marginPx * 2)

  const columns = Math.max(1, Math.floor((usableW + gapPx) / (photoW + gapPx)))
  const rows = Math.max(1, Math.floor((usableH + gapPx) / (photoH + gapPx)))

  const cellW = columns === 1 && photoW > usableW ? usableW : photoW
  const cellH = rows === 1 && photoH > usableH ? usableH : photoH

  const totalW = columns * cellW + (columns - 1) * gapPx
  const totalH = rows * cellH + (rows - 1) * gapPx
  const startX = Math.round((paperW - totalW) / 2)
  const startY = Math.round((paperH - totalH) / 2)

  const slots: Rect[] = []
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      slots.push({
        x: startX + col * (cellW + gapPx),
        y: startY + row * (cellH + gapPx),
        width: cellW,
        height: cellH,
      })
    }
  }

  return {
    paperWidthPx: paperW,
    paperHeightPx: paperH,
    columns,
    rows,
    count: slots.length,
    slots,
    tightFit,
  }
}

function solveBest4rGrid(
  photoW: number,
  photoH: number,
  marginPx: number,
  gapPx: number,
  tightFit: boolean,
): IdPhotoPrintSheetLayout {
  const landscape = solveSheetGrid(1800, 1200, photoW, photoH, marginPx, gapPx, tightFit)
  const portrait = solveSheetGrid(1200, 1800, photoW, photoH, marginPx, gapPx, tightFit)
  return portrait.count > landscape.count ? portrait : landscape
}

/**
 * Pure 300 DPI print sheet layout solver for 4R 6-inch photo paper (supporting auto/tight/safe-margin
 * tiling and portrait vs landscape yield optimization) and ISO A4 paper (2480 x 3508 px).
 */
export function computeIdPhotoSheetLayout(
  photoWidthPx: number,
  photoHeightPx: number,
  paper: IdPhotoSheetPaper,
  options?: { gapPx?: number; marginPx?: number; layoutMode?: IdPhotoSheetLayoutMode },
): IdPhotoPrintSheetLayout {
  const photoW = Math.max(1, Math.round(photoWidthPx))
  const photoH = Math.max(1, Math.round(photoHeightPx))

  if (paper === 'a4') {
    const marginPx = Math.max(0, Math.round(options?.marginPx ?? 90))
    const gapPx = Math.max(0, Math.round(options?.gapPx ?? 36))
    return solveSheetGrid(2480, 3508, photoW, photoH, marginPx, gapPx, false)
  }

  const safeMarginPx = Math.max(0, Math.round(options?.marginPx ?? 48))
  const safeGapPx = Math.max(0, Math.round(options?.gapPx ?? 28))
  const safe = solveBest4rGrid(photoW, photoH, safeMarginPx, safeGapPx, false)

  const hasExplicitSpacing = options?.marginPx !== undefined || options?.gapPx !== undefined
  if (hasExplicitSpacing && options?.layoutMode === undefined) {
    return {
      ...safe,
      tightFit: safeMarginPx === 0 && safeGapPx === 0,
    }
  }

  const tight = solveBest4rGrid(photoW, photoH, 0, 0, true)

  if (options?.layoutMode === 'tight') {
    return tight
  }
  if (options?.layoutMode === 'safe-margin') {
    return safe
  }

  // In 'auto' mode, switch large square/passport tiles (e.g. US 2x2" 600x600px -> 3x2 = 6 copies)
  // to edge-to-edge tight-fit whenever it strictly increases photo yield over safe-margin.
  if (tight.count > safe.count && photoW >= 550 && photoH >= 550) {
    return tight
  }
  return safe
}

function drawExteriorCropMarks(ctx: CanvasContextLike, slot: Rect, gapPx: number): void {
  const offset = 3
  const len = Math.max(6, Math.min(12, Math.floor(Math.max(gapPx, 12) / 2)))
  const left = slot.x
  const right = slot.x + slot.width
  const top = slot.y
  const bottom = slot.y + slot.height

  ctx.save()
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1.5
  ctx.beginPath()

  // Top-left exterior corner
  ctx.moveTo(left - offset - len, top)
  ctx.lineTo(left - offset, top)
  ctx.moveTo(left, top - offset - len)
  ctx.lineTo(left, top - offset)

  // Top-right exterior corner
  ctx.moveTo(right + offset, top)
  ctx.lineTo(right + offset + len, top)
  ctx.moveTo(right, top - offset - len)
  ctx.lineTo(right, top - offset)

  // Bottom-left exterior corner
  ctx.moveTo(left - offset - len, bottom)
  ctx.lineTo(left - offset, bottom)
  ctx.moveTo(left, bottom + offset)
  ctx.lineTo(left, bottom + offset + len)

  // Bottom-right exterior corner
  ctx.moveTo(right + offset, bottom)
  ctx.lineTo(right + offset + len, bottom)
  ctx.moveTo(right, bottom + offset)
  ctx.lineTo(right, bottom + offset + len)

  ctx.stroke()
  ctx.restore()
}

function drawInteriorGridDividers(ctx: CanvasContextLike, layout: IdPhotoPrintSheetLayout): void {
  if (layout.slots.length === 0) return

  const first = layout.slots[0]
  const last = layout.slots[layout.slots.length - 1]
  const gridLeft = first.x
  const gridTop = first.y
  const gridRight = last.x + last.width
  const gridBottom = last.y + last.height

  const hasVerticalSeams = layout.columns > 1
  const hasHorizontalSeams = layout.rows > 1
  const hasOuterVerticalTrim = gridLeft > 0 || gridRight < layout.paperWidthPx
  const hasOuterHorizontalTrim = gridTop > 0 || gridBottom < layout.paperHeightPx
  if (!hasVerticalSeams && !hasHorizontalSeams && !hasOuterVerticalTrim && !hasOuterHorizontalTrim) {
    return
  }

  ctx.save()
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([6, 4])
  }
  ctx.beginPath()

  // Interior vertical tile seams
  for (let col = 1; col < layout.columns; col += 1) {
    const x = layout.slots[col].x
    ctx.moveTo(x, gridTop)
    ctx.lineTo(x, gridBottom)
  }

  // Interior horizontal tile seams
  for (let row = 1; row < layout.rows; row += 1) {
    const y = layout.slots[row * layout.columns].y
    ctx.moveTo(gridLeft, y)
    ctx.lineTo(gridRight, y)
  }

  // Perimeter trim dividers when a tight-fit grid leaves outer sheet margin
  if (gridLeft > 0) {
    ctx.moveTo(gridLeft, gridTop)
    ctx.lineTo(gridLeft, gridBottom)
  }
  if (gridRight < layout.paperWidthPx) {
    ctx.moveTo(gridRight, gridTop)
    ctx.lineTo(gridRight, gridBottom)
  }
  if (gridTop > 0) {
    ctx.moveTo(gridLeft, gridTop)
    ctx.lineTo(gridRight, gridTop)
  }
  if (gridBottom < layout.paperHeightPx) {
    ctx.moveTo(gridLeft, gridBottom)
    ctx.lineTo(gridRight, gridBottom)
  }

  ctx.stroke()
  ctx.restore()
}

/**
 * Tile a rendered ID photo onto a 300 DPI 6-inch (4R) or A4 print sheet with optional exterior
 * L-shaped cut marks (or interior hairline seam dividers on tight-fit sheets), exporting lossless PNG,
 * high-quality 300 DPI JPEG, or a zero-dependency single-page PDF 1.4 Blob.
 */
export async function composeIdPhotoPrintSheet(
  options: IdPhotoPrintSheetOptions,
): Promise<IdPhotoPrintSheetResult> {
  const dpi = options.dpi ?? 300
  const format = options.format ?? 'image/png'
  const defaultGap = options.paper === 'a4' ? 36 : 28
  const effectiveGapPx = Math.max(0, Math.round(options.gapPx ?? defaultGap))
  const layout = computeIdPhotoSheetLayout(options.photoWidthPx, options.photoHeightPx, options.paper, {
    gapPx: options.gapPx,
    marginPx: options.marginPx,
    layoutMode: options.layoutMode,
  })

  const canvas = createCanvas(layout.paperWidthPx, layout.paperHeightPx, options.createCanvas)
  const ctx = get2dContext(canvas)
  fillBackground(ctx, layout.paperWidthPx, layout.paperHeightPx, '#ffffff')

  const srcW = Math.max(1, Math.round(options.photoWidthPx))
  const srcH = Math.max(1, Math.round(options.photoHeightPx))
  const drawCropMarks = options.cropMarks !== false

  for (const slot of layout.slots) {
    ctx.drawImage(options.photoDrawable, 0, 0, srcW, srcH, slot.x, slot.y, slot.width, slot.height)
  }

  if (drawCropMarks) {
    if (layout.tightFit) {
      drawInteriorGridDividers(ctx, layout)
    } else {
      for (const slot of layout.slots) {
        drawExteriorCropMarks(ctx, slot, effectiveGapPx)
      }
    }
  }

  let blob: Blob
  let ext: string
  if (format === 'application/pdf') {
    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.95)
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer())
    blob = createSinglePagePdfFromJpeg(jpegBytes, layout.paperWidthPx, layout.paperHeightPx, { dpi })
    ext = 'pdf'
  } else if (format === 'image/jpeg') {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.95)
    ext = 'jpg'
  } else {
    blob = await canvasToBlob(canvas, 'image/png')
    ext = 'png'
  }

  const stem = sanitizeFilenameStem(options.filenameStem ?? `id-photo-sheet-${options.paper}`, 'id-photo-sheet')
  return {
    blob,
    width: layout.paperWidthPx,
    height: layout.paperHeightPx,
    count: layout.count,
    columns: layout.columns,
    rows: layout.rows,
    format,
    filename: `${stem}.${ext}`,
    tightFit: layout.tightFit,
  }
}
