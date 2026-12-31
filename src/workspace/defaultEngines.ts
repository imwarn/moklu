/**
 * [INPUT]: depends on dynamic jszip import, applySeamOverlapOverrides, createMultiPagePdfFromJpegs, createSinglePagePdfFromJpeg, dataUrlToBlob, detectTrimMarginRect, drawHighQualityResized, encodeOptimizedPng, and stripPngMetadataChunks from @/tools, canvas helpers from ./canvasUtils, ID photo & backdrop fallbacks from ./defaultIdPhotoEngine, and workspace engine types from ./types
 * [OUTPUT]: exports createDefaultWorkspaceEngines providing standalone browser-native merge (PNG/JPEG/WebP/single-or-multipage PDF, seam overrides, rotation, borders, cross-axis alignment), split, compress (quality slider & target-KB binary search for JPEG/WebP/PNG, Lanczos-3 downscaling, margin trimming, anti-bloat / PNG metadata stripping, and EXIF/original passthrough), transform (with Lanczos-3 downscaling, aspect-locked fit, and optional solid-backdrop removal), idCard, idPhoto (matte/render/trioZip/sheet), and on-demand packZip implementations
 * [POS]: default DIP fallback implementation for QuickWorkspace when concrete src/tools engines are not injected
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import {
  applySeamOverlapOverrides,
  createMultiPagePdfFromJpegs,
  createSinglePagePdfFromJpeg,
  dataUrlToBlob,
  detectTrimMarginRect,
  drawHighQualityResized,
  encodeOptimizedPng,
  stripPngMetadataChunks,
  type ImageDataLike,
  type MultiPagePdfPageInput,
  type PngEncodeMode,
  type PngEncodeResult,
} from '@/tools'
import {
  idPhotoMatteFallback,
  idPhotoRenderFallback,
  idPhotoSheetFallback,
  idPhotoTrioZipFallback,
  stripSolidBackdropFromCanvas,
} from './defaultIdPhotoEngine'
import {
  clampDimensions,
  drawFittedImage,
  drawRoundedRectPath,
  extensionForMime,
  fillBackground,
  finalizeCanvasOutput,
  loadHtmlImage,
  stripExtension,
} from './canvasUtils'
import type {
  WorkspaceAspectPreset,
  WorkspaceBlobOutput,
  WorkspaceCompressItem,
  WorkspaceCompressOptions,
  WorkspaceEngines,
  WorkspaceIdCardOptions,
  WorkspaceImageInput,
  WorkspaceMergeAlign,
  WorkspaceMergeLayout,
  WorkspaceMergeOptions,
  WorkspaceMergeOutput,
  WorkspaceMergePlacement,
  WorkspaceMergeRotation,
  WorkspaceMergeSeamInfo,
  WorkspaceRect,
  WorkspaceSplitOptions,
  WorkspaceSplitResult,
  WorkspaceSplitSlice,
  WorkspaceTransformOptions,
} from './types'

interface MergePlacement {
  index: number
  img: HTMLImageElement
  x: number
  y: number
  w: number
  h: number
  fit: 'cover' | 'contain'
  rotation: WorkspaceMergeRotation
  sourceRect: WorkspaceRect
  destRect: WorkspaceRect
}

function mapRotatedSourceRect(r: WorkspaceRect, origW: number, origH: number, rotation: WorkspaceMergeRotation): WorkspaceRect {
  if (rotation === 90) return { x: r.y, y: origH - (r.x + r.width), width: r.height, height: r.width }
  if (rotation === 180) return { x: origW - (r.x + r.width), y: origH - (r.y + r.height), width: r.width, height: r.height }
  if (rotation === 270) return { x: origW - (r.y + r.height), y: r.x, width: r.height, height: r.width }
  return r
}

function computeCellFitRects(
  effW: number,
  effH: number,
  box: WorkspaceRect,
  fit: 'cover' | 'contain',
): { rotatedSourceRect: WorkspaceRect; destRect: WorkspaceRect } {
  const srcRatio = effW / Math.max(1, effH)
  const dstRatio = box.width / Math.max(1, box.height)
  if (fit === 'cover') {
    const cropW = srcRatio > dstRatio ? effH * dstRatio : effW
    const cropH = srcRatio > dstRatio ? effH : effW / dstRatio
    return {
      rotatedSourceRect: { x: (effW - cropW) / 2, y: (effH - cropH) / 2, width: cropW, height: cropH },
      destRect: box,
    }
  }
  const rw = srcRatio > dstRatio ? box.width : box.height * srcRatio
  const rh = srcRatio > dstRatio ? box.width / srcRatio : box.height
  return {
    rotatedSourceRect: { x: 0, y: 0, width: effW, height: effH },
    destRect: { x: box.x + (box.width - rw) / 2, y: box.y + (box.height - rh) / 2, width: rw, height: rh },
  }
}

function resolveCrossOffset(containerSpan: number, itemSpan: number, align: WorkspaceMergeAlign): number {
  const slack = containerSpan - itemSpan
  if (align === 'start') return 0
  if (align === 'end') return slack
  return slack / 2
}

function aspectRatioValue(aspect: WorkspaceAspectPreset): number | null {
  switch (aspect) {
    case '1:1': return 1
    case '4:5': return 4 / 5
    case '3:4': return 3 / 4
    case '16:9': return 16 / 9
    case '9:16': return 9 / 16
    case '3:2': return 3 / 2
    case 'free': return null
  }
}

function createCanvas2d(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas context unavailable')
  return { canvas, ctx }
}

async function packZipFallback(files: Array<{ filename: string; blob: Blob }>): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  for (const file of files) {
    const bytes = new Uint8Array(await file.blob.arrayBuffer())
    zip.file(file.filename, bytes)
  }
  const archive = await zip.generateAsync({ type: 'uint8array' })
  return new Blob([new Uint8Array(archive)], { type: 'application/zip' })
}

function computeMergeLayout(
  loaded: Array<{ img: HTMLImageElement; rotation: WorkspaceMergeRotation }>,
  options: WorkspaceMergeOptions,
): {
  placements: MergePlacement[]
  totalW: number
  totalH: number
  rawOverlapRemovedPx: number
  seams?: WorkspaceMergeSeamInfo[]
} {
  const pad = Math.max(0, options.padding)
  const gap = Math.max(0, options.gap)
  const align: WorkspaceMergeAlign = options.align ?? 'center'
  const dims = loaded.map(({ img, rotation }, index) => {
    const nw = img.naturalWidth || img.width
    const nh = img.naturalHeight || img.height
    return rotation === 90 || rotation === 270
      ? { index, img, rotation, origW: nw, origH: nh, w: nh, h: nw }
      : { index, img, rotation, origW: nw, origH: nh, w: nw, h: nh }
  })

  if (options.direction === 'horizontal') {
    const targetH = options.normalize === 'match-min'
      ? Math.min(...dims.map((d) => d.h))
      : Math.max(...dims.map((d) => d.h))
    let cursorX = pad
    const placements = dims.map((d) => {
      const h = options.normalize === 'original' ? d.h : targetH
      const w = options.normalize === 'original' ? d.w : Math.max(1, Math.round((d.w / d.h) * targetH))
      const y = pad + resolveCrossOffset(targetH, h, align)
      const destRect: WorkspaceRect = { x: cursorX, y, width: w, height: h }
      const item: MergePlacement = {
        index: d.index,
        img: d.img,
        x: cursorX,
        y,
        w,
        h,
        fit: 'cover',
        rotation: d.rotation,
        sourceRect: { x: 0, y: 0, width: d.origW, height: d.origH },
        destRect,
      }
      cursorX += w + gap
      return item
    })
    return { placements, totalW: cursorX - gap + pad, totalH: targetH + pad * 2, rawOverlapRemovedPx: 0 }
  }

  if (options.direction === 'vertical') {
    const targetW = options.normalize === 'match-min'
      ? Math.min(...dims.map((d) => d.w))
      : Math.max(...dims.map((d) => d.w))
    const seamPlan =
      dims.length >= 2
        ? applySeamOverlapOverrides(
            dims.map((d) => d.h),
            undefined,
            undefined,
            options.seamOverlapOverrides,
          )
        : undefined
    let cursorY = pad
    let rawOverlapRemovedPx = 0
    const placements = dims.map((d, idx) => {
      const trimTop = seamPlan?.trims[idx]?.trimTop ?? 0
      const trimBottom = seamPlan?.trims[idx]?.trimBottom ?? 0
      const keptH = Math.max(1, d.h - trimTop - trimBottom)
      const w = options.normalize === 'original' ? d.w : targetW
      const fullH = options.normalize === 'original' ? d.h : Math.max(1, Math.round((d.h / d.w) * targetW))
      const h = trimTop === 0 && trimBottom === 0 ? fullH : Math.max(1, Math.round((keptH / d.w) * w))
      rawOverlapRemovedPx += Math.max(0, fullH - h)
      const x = pad + resolveCrossOffset(targetW, w, align)
      const destRect: WorkspaceRect = { x, y: cursorY, width: w, height: h }
      const sourceRect =
        trimTop === 0 && trimBottom === 0
          ? { x: 0, y: 0, width: d.origW, height: d.origH }
          : mapRotatedSourceRect({ x: 0, y: trimTop, width: d.w, height: keptH }, d.origW, d.origH, d.rotation)
      const item: MergePlacement = {
        index: d.index,
        img: d.img,
        x,
        y: cursorY,
        w,
        h,
        fit: 'cover',
        rotation: d.rotation,
        sourceRect,
        destRect,
      }
      cursorY += h + gap
      return item
    })
    return {
      placements,
      totalW: targetW + pad * 2,
      totalH: cursorY - gap + pad,
      rawOverlapRemovedPx,
      seams: seamPlan?.seams,
    }
  }

  const cols = Math.max(1, Math.min(6, options.columns, dims.length))
  const rows = Math.ceil(dims.length / cols)
  const cellW = Math.max(1, ...dims.map((d) => Math.round(d.w)))
  const cellRatio = options.aspectCell === '1:1'
    ? 1
    : options.aspectCell === '4:3'
      ? 4 / 3
      : options.aspectCell === '3:4'
        ? 3 / 4
        : dims.reduce((sum, d) => sum + d.w / d.h, 0) / dims.length
  const cellH = Math.max(1, Math.round(cellW / cellRatio))
  const placements: MergePlacement[] = dims.map((d, idx) => {
    const cellBox: WorkspaceRect = {
      x: pad + (idx % cols) * (cellW + gap),
      y: pad + Math.floor(idx / cols) * (cellH + gap),
      width: cellW,
      height: cellH,
    }
    const { rotatedSourceRect, destRect } = computeCellFitRects(d.w, d.h, cellBox, options.fit)
    const sourceRect = mapRotatedSourceRect(rotatedSourceRect, d.origW, d.origH, d.rotation)
    return {
      index: d.index,
      img: d.img,
      x: cellBox.x,
      y: cellBox.y,
      w: cellW,
      h: cellH,
      fit: options.fit,
      rotation: d.rotation,
      sourceRect,
      destRect,
    }
  })
  return {
    placements,
    totalW: pad * 2 + cols * cellW + (cols - 1) * gap,
    totalH: pad * 2 + rows * cellH + (rows - 1) * gap,
    rawOverlapRemovedPx: 0,
  }
}

function drawMergePlacement(ctx: CanvasRenderingContext2D, item: MergePlacement): void {
  const { sourceRect: sr, rotation } = item
  if (rotation === 0) {
    ctx.drawImage(item.img, sr.x, sr.y, sr.width, sr.height, item.x, item.y, item.w, item.h)
    return
  }
  const cx = item.x + item.w / 2
  const cy = item.y + item.h / 2
  const swapped = rotation === 90 || rotation === 270
  const dw = swapped ? item.h : item.w
  const dh = swapped ? item.w : item.h
  ctx.translate(cx, cy)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.drawImage(item.img, sr.x, sr.y, sr.width, sr.height, -dw / 2, -dh / 2, dw, dh)
}

async function mergeFallback(
  images: WorkspaceImageInput[],
  options: WorkspaceMergeOptions,
): Promise<WorkspaceMergeOutput> {
  if (images.length === 0) throw new Error('At least one image is required to merge')
  const loaded = await Promise.all(
    images.map(async (item) => ({
      img: await loadHtmlImage(item.dataUrl),
      rotation: (item.rotation ?? 0) as WorkspaceMergeRotation,
    })),
  )
  const radius = Math.max(0, options.borderRadius)
  const borderWidth = Math.max(0, options.borderWidth ?? 0)
  const borderColor = options.borderColor ?? '#ffffff'
  const { placements, totalW, totalH, rawOverlapRemovedPx, seams } = computeMergeLayout(loaded, options)

  const clamped = clampDimensions(totalW, totalH)
  const scale = Math.min(clamped.width / Math.max(1, totalW), clamped.height / Math.max(1, totalH), 1)
  const scaledPlacements: WorkspaceMergePlacement[] = placements.map((item) => ({
    index: item.index,
    sourceRect: item.sourceRect,
    destRect: {
      x: item.destRect.x * scale,
      y: item.destRect.y * scale,
      width: item.destRect.width * scale,
      height: item.destRect.height * scale,
    },
    radius: radius * scale,
    rotation: item.rotation,
    borderWidth: borderWidth * scale,
  }))
  const layout: WorkspaceMergeLayout = {
    width: Math.max(1, Math.round(totalW * scale)),
    height: Math.max(1, Math.round(totalH * scale)),
    scaleFactor: scale,
    placements: scaledPlacements,
    overlapRemovedPx: rawOverlapRemovedPx > 0 ? Math.max(1, Math.round(rawOverlapRemovedPx * scale)) : 0,
    ...(seams ? { seams } : {}),
  }

  const ext = extensionForMime(options.format)
  const isPdf = options.format === 'application/pdf'
  const bg = (options.format === 'image/jpeg' || isPdf) && options.background === 'transparent'
    ? '#ffffff'
    : options.background

  if (isPdf && options.pdfMode === 'multipage') {
    const pages: MultiPagePdfPageInput[] = []
    let previewDataUrl = ''
    for (let i = 0; i < loaded.length; i += 1) {
      const { img, rotation } = loaded[i]
      const nw = img.naturalWidth || img.width
      const nh = img.naturalHeight || img.height
      const effW = rotation === 90 || rotation === 270 ? nh : nw
      const effH = rotation === 90 || rotation === 270 ? nw : nh
      const pageDims = clampDimensions(effW, effH)
      const { canvas: pageCanvas, ctx: pctx } = createCanvas2d(pageDims.width, pageDims.height)
      fillBackground(pctx, pageCanvas.width, pageCanvas.height, bg)
      pctx.save()
      drawMergePlacement(pctx, {
        index: i,
        img,
        x: 0,
        y: 0,
        w: pageCanvas.width,
        h: pageCanvas.height,
        fit: 'contain',
        rotation,
        sourceRect: { x: 0, y: 0, width: nw, height: nh },
        destRect: { x: 0, y: 0, width: pageCanvas.width, height: pageCanvas.height },
      })
      pctx.restore()
      const jpegOut = await finalizeCanvasOutput(pageCanvas, `page-${i + 1}.jpg`, 'image/jpeg', options.quality)
      if (!previewDataUrl) previewDataUrl = jpegOut.dataUrl
      pages.push({
        jpegBytes: new Uint8Array(await jpegOut.blob.arrayBuffer()),
        pixelWidth: pageCanvas.width,
        pixelHeight: pageCanvas.height,
      })
    }
    const pdfBlob = createMultiPagePdfFromJpegs(pages, {
      pageSize: options.pdfPageSize,
      orientation: options.pdfOrientation,
      margin: options.pdfMargin,
    })
    return {
      blob: pdfBlob,
      dataUrl: previewDataUrl,
      width: layout.width,
      height: layout.height,
      filename: `moklu-merge-${options.direction}.${ext}`,
      sizeBytes: pdfBlob.size,
      mimeType: 'application/pdf',
      scaleFactor: scale,
      layout,
    }
  }

  const { canvas, ctx } = createCanvas2d(layout.width, layout.height)
  fillBackground(ctx, canvas.width, canvas.height, bg)
  ctx.scale(scale, scale)

  for (const item of placements) {
    ctx.save()
    drawRoundedRectPath(ctx, item.x, item.y, item.w, item.h, radius)
    ctx.clip()
    drawMergePlacement(ctx, item)
    ctx.restore()

    if (borderWidth > 0) {
      const lw = Math.min(borderWidth, item.w / 2, item.h / 2)
      const inset = lw / 2
      if (item.w - lw > 0 && item.h - lw > 0) {
        ctx.save()
        drawRoundedRectPath(ctx, item.x + inset, item.y + inset, item.w - lw, item.h - lw, Math.max(0, radius - inset))
        ctx.strokeStyle = borderColor
        ctx.lineWidth = lw
        ctx.stroke()
        ctx.restore()
      }
    }
  }

  if (options.format === 'application/pdf') {
    const jpegOut = await finalizeCanvasOutput(canvas, `moklu-merge-${options.direction}.jpg`, 'image/jpeg', options.quality)
    const pdfBlob = createSinglePagePdfFromJpeg(new Uint8Array(await jpegOut.blob.arrayBuffer()), canvas.width, canvas.height)
    return {
      blob: pdfBlob,
      dataUrl: jpegOut.dataUrl,
      width: canvas.width,
      height: canvas.height,
      filename: `moklu-merge-${options.direction}.${ext}`,
      sizeBytes: pdfBlob.size,
      mimeType: 'application/pdf',
      scaleFactor: scale,
      layout,
    }
  }

  const out = await finalizeCanvasOutput(canvas, `moklu-merge-${options.direction}.${ext}`, options.format, options.quality)
  return { ...out, scaleFactor: scale, layout }
}

async function splitFallback(
  image: WorkspaceImageInput,
  options: WorkspaceSplitOptions,
): Promise<WorkspaceSplitResult> {
  const img = await loadHtmlImage(image.dataUrl)
  const sw = img.naturalWidth || img.width
  const sh = img.naturalHeight || img.height
  const ext = extensionForMime(options.format)
  const base = stripExtension(image.name) || 'moklu-slice'
  const slices: WorkspaceSplitSlice[] = []

  if (options.mode === 'carousel') {
    const count = Math.max(2, Math.min(10, options.carouselCount))
    const slideDims = options.carouselAspect === '4:5'
      ? { w: 1080, h: 1350 }
      : options.carouselAspect === '3:4'
        ? { w: 1080, h: 1440 }
        : options.carouselAspect === '1:1'
          ? { w: 1080, h: 1080 }
          : { w: Math.max(1, Math.round(sw / count)), h: sh }

    const panoClamped = clampDimensions(slideDims.w * count, slideDims.h)
    const finalSlideW = Math.max(1, Math.floor(panoClamped.width / count))
    const finalSlideH = panoClamped.height
    const { canvas: panoCanvas, ctx: panoCtx } = createCanvas2d(finalSlideW * count, finalSlideH)
    drawFittedImage(panoCtx, img, 0, 0, panoCanvas.width, panoCanvas.height, 'cover')

    for (let i = 0; i < count; i += 1) {
      const { canvas: sliceCanvas, ctx: sctx } = createCanvas2d(finalSlideW, finalSlideH)
      sctx.drawImage(panoCanvas, i * finalSlideW, 0, finalSlideW, finalSlideH, 0, 0, finalSlideW, finalSlideH)
      const out = await finalizeCanvasOutput(sliceCanvas, `${base}-slide-${String(i + 1).padStart(2, '0')}.${ext}`, options.format, options.quality)
      slices.push({ ...out, index: i, row: 0, col: i })
    }
  } else {
    const rows = Math.max(1, Math.min(6, options.rows))
    const cols = Math.max(1, Math.min(6, options.cols))
    const cellW = Math.max(1, Math.floor(sw / cols))
    const cellH = Math.max(1, Math.floor(sh / rows))
    let index = 0
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const { canvas: sliceCanvas, ctx: sctx } = createCanvas2d(cellW, cellH)
        sctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH)
        const out = await finalizeCanvasOutput(sliceCanvas, `${base}-r${r + 1}-c${c + 1}.${ext}`, options.format, options.quality)
        slices.push({ ...out, index, row: r, col: c })
        index += 1
      }
    }
  }

  const zipBlob = await packZipFallback(slices.map((s) => ({ filename: s.filename, blob: s.blob })))
  return { slices, zipBlob }
}

function normalizeMime(mime?: string): string {
  const lower = (mime ?? '').trim().toLowerCase()
  if (lower === 'image/jpg') return 'image/jpeg'
  return lower
}

function blobToDataUrlLocal(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Failed to read blob as data URL'))
      }
    }
    reader.onerror = () => reject(new Error('FileReader error'))
    reader.readAsDataURL(blob)
  })
}

function tryExtractCanvasImageData(canvas: HTMLCanvasElement): ImageDataLike | null {
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx || typeof ctx.getImageData !== 'function') return null
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    if (!data || !data.data || data.width !== canvas.width || data.height !== canvas.height) {
      return null
    }
    return data
  } catch {
    return null
  }
}

function resolveOriginalBlob(item: WorkspaceImageInput): Blob | undefined {
  if (item.file) return item.file
  if (item.dataUrl.startsWith('data:')) {
    try {
      return dataUrlToBlob(item.dataUrl)
    } catch {
      return undefined
    }
  }
  return undefined
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return
  if (typeof DOMException !== 'undefined') {
    throw new DOMException('Compression aborted.', 'AbortError')
  }
  const err = new Error('Compression aborted.')
  err.name = 'AbortError'
  throw err
}

async function renderCompressedCanvas(
  img: HTMLImageElement,
  sourceRect: WorkspaceRect,
  w: number,
  h: number,
  format: WorkspaceCompressOptions['format'],
  signal?: AbortSignal,
): Promise<HTMLCanvasElement> {
  const rendered = await drawHighQualityResized(img, sourceRect, w, h, {
    forceOpaqueFallback: format === 'image/jpeg' ? '#ffffff' : undefined,
    signal,
  })
  return rendered as unknown as HTMLCanvasElement
}

async function renderTrimmedPreviewDataUrl(
  img: HTMLImageElement,
  trimRect: WorkspaceRect,
): Promise<string | undefined> {
  if (trimRect.width <= 0 || trimRect.height <= 0) return undefined
  try {
    const dims = clampDimensions(trimRect.width, trimRect.height)
    const { canvas, ctx } = createCanvas2d(dims.width, dims.height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      img,
      trimRect.x,
      trimRect.y,
      trimRect.width,
      trimRect.height,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    const url = canvas.toDataURL('image/png')
    return url.startsWith('data:') ? url : undefined
  } catch {
    return undefined
  }
}

async function binarySearchPngFallback(
  imageData: ImageDataLike,
  targetBytes: number,
  signal?: AbortSignal,
): Promise<{ result: PngEncodeResult; q: number; met: boolean }> {
  throwIfAborted(signal)
  const lossless = await encodeOptimizedPng(imageData, { quality: 1, signal })
  if (lossless.blob.size <= targetBytes) {
    return { result: lossless, q: 1, met: true }
  }
  let lo = 0.1
  let hi = 0.99
  let bestUnder: { result: PngEncodeResult; q: number } | null = null
  let smallest: { result: PngEncodeResult; q: number } = { result: lossless, q: 1 }
  for (let i = 0; i < 7; i += 1) {
    throwIfAborted(signal)
    const mid = (lo + hi) / 2
    const encoded = await encodeOptimizedPng(imageData, { quality: mid, signal })
    if (encoded.blob.size < smallest.result.blob.size) {
      smallest = { result: encoded, q: mid }
    }
    if (encoded.blob.size <= targetBytes) {
      bestUnder = { result: encoded, q: mid }
      lo = mid
    } else {
      hi = mid
    }
  }
  if (bestUnder) {
    return { ...bestUnder, met: true }
  }
  throwIfAborted(signal)
  const floor = await encodeOptimizedPng(imageData, { quality: 0.1, maxColors: 16, signal })
  if (floor.blob.size <= targetBytes) {
    return { result: floor, q: 0.1, met: true }
  }
  if (floor.blob.size <= smallest.result.blob.size) {
    return { result: floor, q: 0.1, met: false }
  }
  return { ...smallest, met: false }
}

async function compressFallback(
  images: WorkspaceImageInput[],
  options: WorkspaceCompressOptions,
): Promise<WorkspaceCompressItem[]> {
  throwIfAborted(options.signal)
  const ext = extensionForMime(options.format)
  const targetBytes = options.targetBytes && options.targetBytes > 0 ? Math.floor(options.targetBytes) : undefined
  const isLossy = options.format === 'image/webp' || options.format === 'image/jpeg'
  const results: WorkspaceCompressItem[] = []
  for (const item of images) {
    throwIfAborted(options.signal)
    const img = await loadHtmlImage(item.dataUrl)
    throwIfAborted(options.signal)
    const origW = img.naturalWidth || img.width
    const origH = img.naturalHeight || img.height

    let sourceRect: WorkspaceRect = { x: 0, y: 0, width: origW, height: origH }
    let trimmed: boolean | undefined
    let trimRect: WorkspaceRect | undefined
    let marginAreaRatio: number | undefined
    let hasSignificantMargins: boolean | undefined

    try {
      const probeDims = clampDimensions(origW, origH)
      const { canvas: probeCanvas, ctx: probeCtx } = createCanvas2d(probeDims.width, probeDims.height)
      probeCtx.drawImage(img, 0, 0, probeCanvas.width, probeCanvas.height)
      const probeData = tryExtractCanvasImageData(probeCanvas)
      if (probeData) {
        const analysis = detectTrimMarginRect(probeData.data, probeData.width, probeData.height)
        marginAreaRatio = analysis.marginAreaRatio
        hasSignificantMargins = analysis.hasSignificantMargins
        if (options.trimMargins && analysis.changed) {
          const sx = origW / probeCanvas.width
          const sy = origH / probeCanvas.height
          const tx = Math.max(0, Math.min(origW - 1, Math.round(analysis.trimRect.x * sx)))
          const ty = Math.max(0, Math.min(origH - 1, Math.round(analysis.trimRect.y * sy)))
          const tw = Math.max(1, Math.min(origW - tx, Math.round(analysis.trimRect.width * sx)))
          const th = Math.max(1, Math.min(origH - ty, Math.round(analysis.trimRect.height * sy)))
          sourceRect = { x: tx, y: ty, width: tw, height: th }
          trimmed = true
          trimRect = sourceRect
        }
      }
    } catch {
      // Skip margin analysis when pixel extraction is unavailable
    }

    let dimScale = 1
    if (options.maxWidth && Number.isFinite(options.maxWidth) && options.maxWidth > 0 && sourceRect.width > options.maxWidth) {
      dimScale = Math.min(dimScale, options.maxWidth / sourceRect.width)
    }
    if (options.maxHeight && Number.isFinite(options.maxHeight) && options.maxHeight > 0 && sourceRect.height > options.maxHeight) {
      dimScale = Math.min(dimScale, options.maxHeight / sourceRect.height)
    }
    if (options.maxEdge && Number.isFinite(options.maxEdge) && options.maxEdge > 0) {
      const longEdge = Math.max(sourceRect.width, sourceRect.height)
      if (longEdge > options.maxEdge) {
        dimScale = Math.min(dimScale, options.maxEdge / longEdge)
      }
    }
    const baseDims = clampDimensions(
      Math.max(1, Math.round(sourceRect.width * dimScale)),
      Math.max(1, Math.round(sourceRect.height * dimScale)),
    )
    const filename = `${stripExtension(item.name) || 'image'}-compressed.${ext}`
    let out: WorkspaceBlobOutput
    let targetBytesMet: boolean | undefined
    let autoDownscaled: boolean | undefined
    let appliedQuality: number | undefined
    let pngMode: PngEncodeMode | undefined
    let pngColorCount: number | undefined

    if (targetBytes !== undefined && isLossy) {
      let curW = baseDims.width
      let curH = baseDims.height
      let scale = 1
      autoDownscaled = false
      const searchQuality = async (cw: number, ch: number) => {
        throwIfAborted(options.signal)
        const canvas = await renderCompressedCanvas(img, sourceRect, cw, ch, options.format, options.signal)
        let lo = 0.05
        let hi = 0.98
        let bestUnder: { out: WorkspaceBlobOutput; q: number } | null = null
        let smallest: { out: WorkspaceBlobOutput; q: number } | null = null
        for (let i = 0; i < 7; i += 1) {
          throwIfAborted(options.signal)
          const mid = (lo + hi) / 2
          const candidate = await finalizeCanvasOutput(canvas, filename, options.format, mid)
          if (!smallest || candidate.sizeBytes < smallest.out.sizeBytes) smallest = { out: candidate, q: mid }
          if (candidate.sizeBytes <= targetBytes) {
            bestUnder = { out: candidate, q: mid }
            lo = mid
          } else {
            hi = mid
          }
        }
        if (bestUnder) return { ...bestUnder, met: true }
        throwIfAborted(options.signal)
        const floor = await finalizeCanvasOutput(canvas, filename, options.format, 0.05)
        if (floor.sizeBytes <= targetBytes) return { out: floor, q: 0.05, met: true }
        if (!smallest || floor.sizeBytes <= smallest.out.sizeBytes) return { out: floor, q: 0.05, met: false }
        return { ...smallest, met: false }
      }
      let attempt = await searchQuality(curW, curH)
      if (!attempt.met && !options.preserveOriginalDimensions && curW > 320) {
        for (let step = 0; step < 4 && !attempt.met; step += 1) {
          throwIfAborted(options.signal)
          const ratio = attempt.out.sizeBytes > 0 ? Math.sqrt(targetBytes / attempt.out.sizeBytes) * 0.92 : 0.8
          scale *= Math.min(0.8, ratio)
          const nextW = Math.max(320, Math.round(baseDims.width * scale))
          if (nextW >= curW) break
          curW = nextW
          curH = Math.max(1, Math.round(baseDims.height * (nextW / baseDims.width)))
          autoDownscaled = true
          attempt = await searchQuality(curW, curH)
          if (curW <= 320) break
        }
      }
      out = attempt.out
      targetBytesMet = attempt.met
      appliedQuality = Math.round(attempt.q * 1000) / 1000
    } else if (options.format === 'image/png') {
      let curW = baseDims.width
      let curH = baseDims.height
      const firstCanvas = await renderCompressedCanvas(img, sourceRect, curW, curH, options.format, options.signal)
      const firstData = tryExtractCanvasImageData(firstCanvas)
      if (firstData && targetBytes !== undefined) {
        let scale = 1
        autoDownscaled = false
        let attempt = await binarySearchPngFallback(firstData, targetBytes, options.signal)
        if (!attempt.met && !options.preserveOriginalDimensions && curW > 320) {
          for (let step = 0; step < 4 && !attempt.met; step += 1) {
            throwIfAborted(options.signal)
            const ratio =
              attempt.result.blob.size > 0
                ? Math.sqrt(targetBytes / attempt.result.blob.size) * 0.92
                : 0.8
            scale *= Math.min(0.8, ratio)
            const nextW = Math.max(320, Math.round(baseDims.width * scale))
            if (nextW >= curW) break
            curW = nextW
            curH = Math.max(1, Math.round(baseDims.height * (nextW / baseDims.width)))
            autoDownscaled = true
            const nextCanvas = await renderCompressedCanvas(
              img,
              sourceRect,
              curW,
              curH,
              options.format,
              options.signal,
            )
            const nextData = tryExtractCanvasImageData(nextCanvas)
            if (!nextData) break
            attempt = await binarySearchPngFallback(nextData, targetBytes, options.signal)
            if (curW <= 320) break
          }
        }
        const dataUrl = await blobToDataUrlLocal(attempt.result.blob)
        out = {
          blob: attempt.result.blob,
          dataUrl,
          width: curW,
          height: curH,
          filename,
          sizeBytes: attempt.result.blob.size,
          mimeType: 'image/png',
        }
        targetBytesMet = attempt.met
        appliedQuality = Math.round(attempt.q * 1000) / 1000
        pngMode = attempt.result.mode
        pngColorCount = attempt.result.colorCount
      } else if (firstData) {
        const encoded = await encodeOptimizedPng(firstData, {
          quality: options.quality,
          signal: options.signal,
        })
        const dataUrl = await blobToDataUrlLocal(encoded.blob)
        out = {
          blob: encoded.blob,
          dataUrl,
          width: curW,
          height: curH,
          filename,
          sizeBytes: encoded.blob.size,
          mimeType: 'image/png',
        }
        appliedQuality = options.quality
        pngMode = encoded.mode
        pngColorCount = encoded.colorCount
      } else {
        out = await finalizeCanvasOutput(firstCanvas, filename, options.format, options.quality)
        if (targetBytes !== undefined) {
          targetBytesMet = out.sizeBytes <= targetBytes
          autoDownscaled = false
        }
      }
    } else {
      const canvas = await renderCompressedCanvas(
        img,
        sourceRect,
        baseDims.width,
        baseDims.height,
        options.format,
        options.signal,
      )
      out = await finalizeCanvasOutput(canvas, filename, options.format, options.quality)
      appliedQuality = isLossy ? options.quality : undefined
      if (targetBytes !== undefined) {
        targetBytesMet = out.sizeBytes <= targetBytes
        autoDownscaled = false
      }
    }

    let keptOriginal: boolean | undefined
    let metadataStripped: boolean | undefined
    const originalBlob = resolveOriginalBlob(item)

    if (
      item.sizeBytes > 0 &&
      out.sizeBytes >= item.sizeBytes &&
      !options.forceReencode &&
      !trimmed &&
      out.width === origW &&
      out.height === origH &&
      normalizeMime(item.mimeType) === out.mimeType &&
      originalBlob
    ) {
      if (out.mimeType === 'image/png') {
        let adoptedStripped = false
        try {
          const origBytes = new Uint8Array(await originalBlob.arrayBuffer())
          const stripped = stripPngMetadataChunks(origBytes)
          if (stripped && stripped.bytes.byteLength < item.sizeBytes) {
            const strippedDataUrl = await blobToDataUrlLocal(stripped.blob)
            out = {
              ...out,
              blob: stripped.blob,
              dataUrl: strippedDataUrl,
              sizeBytes: stripped.blob.size,
            }
            metadataStripped = true
            keptOriginal = false
            pngMode = undefined
            pngColorCount = undefined
            adoptedStripped = true
          }
        } catch {
          // Fall through to keeping originalBlob verbatim
        }
        if (!adoptedStripped && originalBlob.size <= out.sizeBytes) {
          const origDataUrl = await blobToDataUrlLocal(originalBlob)
          out = {
            ...out,
            blob: originalBlob,
            dataUrl: origDataUrl,
            sizeBytes: originalBlob.size,
          }
          keptOriginal = true
          pngMode = undefined
          pngColorCount = undefined
        }
      } else if (originalBlob.size <= out.sizeBytes) {
        const origDataUrl = await blobToDataUrlLocal(originalBlob)
        out = {
          ...out,
          blob: originalBlob,
          dataUrl: origDataUrl,
          sizeBytes: originalBlob.size,
        }
        keptOriginal = true
      }
    }

    if (targetBytes !== undefined && (keptOriginal || metadataStripped)) {
      targetBytesMet = out.sizeBytes <= targetBytes
    }

    const trimmedOriginalDataUrl =
      trimmed && trimRect ? await renderTrimmedPreviewDataUrl(img, trimRect) : undefined
    const savedRatio = item.sizeBytes > 0 ? (item.sizeBytes - out.sizeBytes) / item.sizeBytes : 0
    results.push({
      ...out,
      id: item.id,
      originalName: item.name,
      originalBytes: item.sizeBytes,
      outputBytes: out.sizeBytes,
      savedRatio,
      originalDataUrl: item.dataUrl,
      originalWidth: origW,
      originalHeight: origH,
      ...(targetBytesMet !== undefined ? { targetBytesMet } : {}),
      ...(autoDownscaled !== undefined ? { autoDownscaled } : {}),
      ...(appliedQuality !== undefined ? { appliedQuality } : {}),
      ...(item.exif !== undefined ? { exif: item.exif } : {}),
      ...(keptOriginal !== undefined ? { keptOriginal } : {}),
      ...(metadataStripped !== undefined ? { metadataStripped } : {}),
      ...(pngMode !== undefined ? { pngMode } : {}),
      ...(pngColorCount !== undefined ? { pngColorCount } : {}),
      ...(trimmed !== undefined ? { trimmed } : {}),
      ...(trimRect !== undefined ? { trimRect } : {}),
      ...(trimmedOriginalDataUrl !== undefined ? { trimmedOriginalDataUrl } : {}),
      ...(marginAreaRatio !== undefined ? { marginAreaRatio } : {}),
      ...(hasSignificantMargins !== undefined ? { hasSignificantMargins } : {}),
    })
  }
  return results
}

async function transformFallback(
  images: WorkspaceImageInput[],
  options: WorkspaceTransformOptions,
): Promise<WorkspaceBlobOutput[]> {
  const ext = extensionForMime(options.format)
  const outputs: WorkspaceBlobOutput[] = []

  for (const item of images) {
    const img = await loadHtmlImage(item.dataUrl)
    const sw = img.naturalWidth || img.width
    const sh = img.naturalHeight || img.height
    const targetAspect = aspectRatioValue(options.aspectRatio)

    if (options.mode === 'resize') {
      let targetW = sw
      let targetH = sh
      if (options.scale && options.scale > 0) {
        targetW = Math.max(1, Math.round(sw * options.scale))
        targetH = Math.max(1, Math.round(sh * options.scale))
      } else if (options.width && options.width > 0 && options.height && options.height > 0) {
        if (options.lockAspect) {
          const fit = Math.min(options.width / sw, options.height / sh)
          targetW = Math.max(1, Math.round(sw * fit))
          targetH = Math.max(1, Math.round(sh * fit))
        } else {
          targetW = options.width
          targetH = options.height
        }
      } else if (options.width && options.width > 0) {
        targetW = options.width
        targetH = options.lockAspect ? Math.max(1, Math.round((sh / sw) * targetW)) : sh
      } else if (options.height && options.height > 0) {
        targetH = options.height
        targetW = options.lockAspect ? Math.max(1, Math.round((sw / sh) * targetH)) : sw
      }
      const clamped = clampDimensions(targetW, targetH)
      const rendered = await drawHighQualityResized(
        img,
        { x: 0, y: 0, width: sw, height: sh },
        clamped.width,
        clamped.height,
        { forceOpaqueFallback: options.format === 'image/jpeg' ? '#ffffff' : undefined },
      )
      const canvas = rendered as unknown as HTMLCanvasElement
      const ctx = canvas.getContext('2d')
      if (ctx && options.removeSolidBackdrop && options.format !== 'image/jpeg') {
        stripSolidBackdropFromCanvas(canvas, ctx)
      }
      outputs.push(await finalizeCanvasOutput(canvas, `${stripExtension(item.name) || 'image'}-${canvas.width}x${canvas.height}.${ext}`, options.format, options.quality))
      continue
    }

    if (options.mode === 'crop') {
      const ratio = targetAspect ?? sw / sh
      const cropW = sw / sh > ratio ? Math.max(1, Math.round(sh * ratio)) : sw
      const cropH = sw / sh > ratio ? sh : Math.max(1, Math.round(sw / ratio))
      const clamped = clampDimensions(cropW, cropH)
      const rendered = await drawHighQualityResized(
        img,
        {
          x: Math.round((sw - cropW) / 2),
          y: Math.round((sh - cropH) / 2),
          width: cropW,
          height: cropH,
        },
        clamped.width,
        clamped.height,
        { forceOpaqueFallback: options.format === 'image/jpeg' ? '#ffffff' : undefined },
      )
      const canvas = rendered as unknown as HTMLCanvasElement
      const ctx = canvas.getContext('2d')
      if (ctx && options.removeSolidBackdrop && options.format !== 'image/jpeg') {
        stripSolidBackdropFromCanvas(canvas, ctx)
      }
      outputs.push(await finalizeCanvasOutput(canvas, `${stripExtension(item.name) || 'image'}-crop.${ext}`, options.format, options.quality))
      continue
    }

    const border = Math.max(0, options.borderPx)
    let outW = sw + border * 2
    let outH = sh + border * 2
    if (targetAspect) {
      if (outW / outH > targetAspect) outH = Math.round(outW / targetAspect)
      else outW = Math.round(outH * targetAspect)
    }
    const clamped = clampDimensions(outW, outH)
    const scale = Math.min(clamped.width / outW, clamped.height / outH, 1)
    const { canvas, ctx } = createCanvas2d(Math.max(1, Math.round(outW * scale)), Math.max(1, Math.round(outH * scale)))
    fillBackground(ctx, canvas.width, canvas.height, options.background)

    const drawW = Math.round(sw * scale)
    const drawH = Math.round(sh * scale)
    const dx = Math.round((canvas.width - drawW) / 2)
    const dy = Math.round((canvas.height - drawH) / 2)
    const radius = Math.round(options.borderRadius * scale)

    if (options.shadow) {
      ctx.save()
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)'
      ctx.shadowBlur = Math.max(12, Math.round(28 * scale))
      ctx.shadowOffsetY = Math.max(4, Math.round(12 * scale))
      drawRoundedRectPath(ctx, dx, dy, drawW, drawH, radius)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.restore()
    }

    ctx.save()
    drawRoundedRectPath(ctx, dx, dy, drawW, drawH, radius)
    ctx.clip()
    if (drawW < sw || drawH < sh) {
      const downscaled = await drawHighQualityResized(
        img,
        { x: 0, y: 0, width: sw, height: sh },
        drawW,
        drawH,
      )
      ctx.drawImage(downscaled as unknown as HTMLCanvasElement, dx, dy, drawW, drawH)
    } else {
      ctx.drawImage(img, dx, dy, drawW, drawH)
    }
    ctx.restore()

    outputs.push(await finalizeCanvasOutput(canvas, `${stripExtension(item.name) || 'image'}-framed.${ext}`, options.format, options.quality))
  }
  return outputs
}

async function idCardFallback(
  front: WorkspaceImageInput | null,
  back: WorkspaceImageInput | null,
  options: WorkspaceIdCardOptions,
): Promise<WorkspaceBlobOutput> {
  const is300 = options.dpi === 300
  const width = is300 ? 2480 : 1240
  const height = is300 ? 3508 : 1754
  const cardW = is300 ? 1011 : 506
  const cardH = is300 ? 638 : 319
  const cardRadius = is300 ? 32 : 16
  const cardGap = is300 ? 220 : 110
  const cardX = Math.round((width - cardW) / 2)
  const firstY = Math.round((height - (cardH * 2 + cardGap)) / 2)
  const secondY = firstY + cardH + cardGap
  const { canvas, ctx } = createCanvas2d(width, height)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const slots: Array<{ item: WorkspaceImageInput | null; y: number }> = [
    { item: front, y: firstY },
    { item: back, y: secondY },
  ]

  for (const slot of slots) {
    if (!slot.item) continue
    const img = await loadHtmlImage(slot.item.dataUrl)
    ctx.save()
    drawRoundedRectPath(ctx, cardX, slot.y, cardW, cardH, cardRadius)
    ctx.clip()
    if (options.grayscale) {
      ctx.filter = 'grayscale(100%) contrast(112%)'
    }
    drawFittedImage(ctx, img, cardX, slot.y, cardW, cardH, 'cover')
    ctx.restore()

    ctx.save()
    drawRoundedRectPath(ctx, cardX, slot.y, cardW, cardH, cardRadius)
    ctx.strokeStyle = 'rgba(15,23,42,0.16)'
    ctx.lineWidth = is300 ? 3 : 2
    ctx.stroke()
    ctx.restore()
  }

  const watermark = options.watermarkText.trim()
  if (watermark) {
    const scale = is300 ? 2 : 1
    const fontPx = Math.max(14, Math.round(options.watermarkFontSize * scale))
    const angleRad = (options.watermarkAngle * Math.PI) / 180

    const drawPattern = (x: number, y: number, w: number, h: number) => {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, w, h)
      ctx.clip()
      ctx.globalAlpha = Math.max(0.05, Math.min(0.85, options.watermarkOpacity))
      ctx.fillStyle = options.watermarkColor || '#334155'
      ctx.font = `600 ${fontPx}px system-ui, -apple-system, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      const stepX = Math.max(fontPx * 7, ctx.measureText(watermark).width + fontPx * 2.4)
      const stepY = Math.max(fontPx * 3.6, 120 * scale)
      const diag = Math.hypot(w, h)
      ctx.translate(x + w / 2, y + h / 2)
      ctx.rotate(angleRad)
      for (let py = -diag; py <= diag; py += stepY) {
        for (let px = -diag; px <= diag; px += stepX) {
          ctx.fillText(watermark, px, py)
        }
      }
      ctx.restore()
    }

    if (options.watermarkMode === 'across-card') {
      for (const slot of slots) {
        if (slot.item) drawPattern(cardX, slot.y, cardW, cardH)
      }
    } else {
      drawPattern(0, 0, width, height)
    }
  }

  return finalizeCanvasOutput(canvas, `moklu-id-card-a4-${options.dpi}dpi.png`, 'image/png', 1)
}

export function createDefaultWorkspaceEngines(): WorkspaceEngines {
  return {
    merge: mergeFallback,
    split: splitFallback,
    compress: compressFallback,
    transform: transformFallback,
    idCard: idCardFallback,
    idPhotoMatte: idPhotoMatteFallback,
    idPhotoRender: idPhotoRenderFallback,
    idPhotoTrioZip: idPhotoTrioZipFallback,
    idPhotoSheet: idPhotoSheetFallback,
    packZip: packZipFallback,
  }
}
