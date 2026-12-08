/**
 * [INPUT]: depends on Konva from konva, SlideGroup from @/types, withHiddenEditorOverlays and withIdentityTransform from ./stageCapture, getPanoSlideX and getPanoTotalWidth from ./panoGeometry, and assertPngExportDimensions from ./pngIntegrity
 * [OUTPUT]: exports ExportImageFormat, ExportMaxBytesPreset, ExportEncodeOptions, EXPORT_MAX_BYTES, PanoExportMode, ExportedImage, estimateDataUrlBytes, getExportFileExtension, encodeCompliantSlideDataUrl, exportSlide, exportAllSlides, exportWholeGroup, exportGroupImages, and downloadDataUrl
 * [POS]: Konva stage-to-PNG/JPEG compliant rasterizer (24-bit opaque compositing & store byte-budget binary search) and browser download helper in src/utils; called by multiFormatExport, exportZip, ExportModal, and Toolbar
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type Konva from 'konva'
import type { SlideGroup } from '@/types'
import { withHiddenEditorOverlays, withIdentityTransform } from './stageCapture'
import { getPanoSlideX, getPanoTotalWidth } from './panoGeometry'
import { assertPngExportDimensions } from './pngIntegrity'

interface WritableFileHandle {
  write(data: Blob): Promise<void>
  close(): Promise<void>
}

interface FileSystemFileHandleLike {
  createWritable(): Promise<WritableFileHandle>
}

interface FileSystemDirectoryHandleLike {
  getDirectoryHandle?(name: string, options?: { create?: boolean }): Promise<FileSystemDirectoryHandleLike>
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileSystemFileHandleLike>
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandleLike>
  }
}

export type PanoExportMode = 'split' | 'whole'

export type ExportImageFormat = 'png' | 'jpeg'
export type ExportMaxBytesPreset = 'unlimited' | '1mb' | '2mb'

export interface ExportEncodeOptions {
  imageFormat?: ExportImageFormat
  maxBytesPreset?: ExportMaxBytesPreset
  /** Explicit numeric byte ceiling; takes precedence over `maxBytesPreset` when finite and > 0. */
  maxBytes?: number
  opaqueBackground?: boolean
}

export const EXPORT_MAX_BYTES: Record<ExportMaxBytesPreset, number | undefined> = {
  unlimited: undefined,
  '1mb': 1_000_000, // OPPO App Store <1MB hard limit
  '2mb': 2_000_000, // Huawei AppGallery / vivo Store <2MB limit
}

export interface ExportedImage {
  name: string
  dataUrl: string
}

const MIN_JPEG_QUALITY = 0.32
const MAX_JPEG_QUALITY = 0.94
const DEFAULT_JPEG_QUALITY = 0.92
const JPEG_BINARY_SEARCH_STEPS = 7
const DOWNSCALE_FACTOR = 0.85
const MAX_DOWNSCALE_STEPS = 3

// ============================================================================
// Offline Store-Compliance Encoding & Extension Helpers
// ============================================================================

/**
 * Estimate decoded byte length of a `data:` URL completely offline without `fetch()`,
 * respecting Moklu's strict CSP (`connect-src` omits `data:`).
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',')
  if (commaIdx < 0) return 0
  const header = dataUrl.slice(0, commaIdx)
  const payload = dataUrl.slice(commaIdx + 1)
  if (/;base64$/i.test(header)) {
    const cleaned = payload.replace(/\s+/g, '')
    if (cleaned.length === 0) return 0
    const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0
    return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding)
  }
  try {
    return new TextEncoder().encode(decodeURIComponent(payload)).byteLength
  } catch {
    return new TextEncoder().encode(payload).byteLength
  }
}

/**
 * Derive the exported image file extension from a data URL MIME prefix.
 */
export function getExportFileExtension(dataUrl: string): 'png' | 'jpg' {
  return /^data:image\/jpeg/i.test(dataUrl) ? 'jpg' : 'png'
}

function loadDataUrlImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode slide image for export encoding.'))
    img.src = dataUrl
  })
}

function getOpaque2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d')
}

function searchJpegQuality(
  canvas: HTMLCanvasElement,
  maxBytes: number,
): { dataUrl: string; bytes: number; withinBudget: boolean } {
  const highUrl = canvas.toDataURL('image/jpeg', MAX_JPEG_QUALITY)
  const highBytes = estimateDataUrlBytes(highUrl)
  if (highBytes <= maxBytes) {
    return { dataUrl: highUrl, bytes: highBytes, withinBudget: true }
  }

  let low = MIN_JPEG_QUALITY
  let high = MAX_JPEG_QUALITY
  let bestFit: { dataUrl: string; bytes: number } | null = null
  let smallest = { dataUrl: highUrl, bytes: highBytes }

  for (let step = 0; step < JPEG_BINARY_SEARCH_STEPS; step += 1) {
    const mid = (low + high) / 2
    const candidate = canvas.toDataURL('image/jpeg', mid)
    const bytes = estimateDataUrlBytes(candidate)
    if (bytes < smallest.bytes) {
      smallest = { dataUrl: candidate, bytes }
    }
    if (bytes <= maxBytes) {
      bestFit = { dataUrl: candidate, bytes }
      low = mid
    } else {
      high = mid
    }
  }

  if (bestFit) {
    return { ...bestFit, withinBudget: true }
  }

  const minCandidate = canvas.toDataURL('image/jpeg', MIN_JPEG_QUALITY)
  const minBytes = estimateDataUrlBytes(minCandidate)
  if (minBytes <= maxBytes) {
    return { dataUrl: minCandidate, bytes: minBytes, withinBudget: true }
  }
  if (minBytes < smallest.bytes) {
    smallest = { dataUrl: minCandidate, bytes: minBytes }
  }
  return { ...smallest, withinBudget: false }
}

function resolveExportMaxBytes(options?: ExportEncodeOptions): number | undefined {
  if (typeof options?.maxBytes === 'number' && Number.isFinite(options.maxBytes) && options.maxBytes > 0) {
    return Math.floor(options.maxBytes)
  }
  const preset: ExportMaxBytesPreset = options?.maxBytesPreset ?? 'unlimited'
  return EXPORT_MAX_BYTES[preset]
}

/**
 * Re-encode a captured slide PNG to satisfy store compliance requirements:
 * - Fast-path returns `pngDataUrl` bit-for-bit untouched when no compliance option is active.
 * - Composites onto an opaque `#ffffff` 24-bit canvas when `opaqueBackground`, JPEG, or a byte ceiling is requested.
 * - Falls back automatically from PNG to binary-search JPEG (with progressive 0.85x downscaling if needed) to meet `maxBytes` / `maxBytesPreset`.
 */
export async function encodeCompliantSlideDataUrl(
  pngDataUrl: string,
  width: number,
  height: number,
  options?: ExportEncodeOptions,
): Promise<string> {
  const imageFormat: ExportImageFormat = options?.imageFormat ?? 'png'
  const maxBytes = resolveExportMaxBytes(options)
  const opaqueBackground = Boolean(options?.opaqueBackground)

  if (!options || (imageFormat === 'png' && maxBytes === undefined && !opaqueBackground)) {
    return pngDataUrl
  }

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return pngDataUrl
  }

  const canvas = document.createElement('canvas')
  const ctx = getOpaque2dContext(canvas)
  if (!ctx) {
    return pngDataUrl
  }

  let img: HTMLImageElement
  try {
    img = await loadDataUrlImage(pngDataUrl)
  } catch {
    return pngDataUrl
  }

  const targetW = Math.max(1, Math.round(width || img.naturalWidth || img.width || 1))
  const targetH = Math.max(1, Math.round(height || img.naturalHeight || img.height || 1))
  canvas.width = targetW
  canvas.height = targetH
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetW, targetH)
  ctx.drawImage(img, 0, 0, targetW, targetH)

  if (imageFormat === 'png' && maxBytes === undefined) {
    return canvas.toDataURL('image/png')
  }

  if (imageFormat === 'png' && maxBytes !== undefined) {
    const pngOut = canvas.toDataURL('image/png')
    if (estimateDataUrlBytes(pngOut) <= maxBytes) {
      return pngOut
    }
    // PNG exceeded store ceiling; fall through to binary-search JPEG encoding.
  }

  if (maxBytes === undefined) {
    return canvas.toDataURL('image/jpeg', DEFAULT_JPEG_QUALITY)
  }

  let currentCanvas = canvas
  let currentW = targetW
  let currentH = targetH
  let result = searchJpegQuality(currentCanvas, maxBytes)

  for (let step = 0; !result.withinBudget && step < MAX_DOWNSCALE_STEPS; step += 1) {
    const nextW = Math.max(1, Math.round(currentW * DOWNSCALE_FACTOR))
    const nextH = Math.max(1, Math.round(currentH * DOWNSCALE_FACTOR))
    if (nextW === currentW && nextH === currentH) break

    const scaled = document.createElement('canvas')
    scaled.width = nextW
    scaled.height = nextH
    const scaledCtx = getOpaque2dContext(scaled)
    if (!scaledCtx) break

    scaledCtx.fillStyle = '#ffffff'
    scaledCtx.fillRect(0, 0, nextW, nextH)
    scaledCtx.drawImage(img, 0, 0, nextW, nextH)

    currentCanvas = scaled
    currentW = nextW
    currentH = nextH
    result = searchJpegQuality(currentCanvas, maxBytes)
  }

  return result.dataUrl
}

// ============================================================================
// Konva Stage Capture Pipelines
// ============================================================================

/**
 * Export a single slide from the Konva stage as a PNG or store-compliant JPEG data URL.
 * The stage must be at full resolution (no zoom scaling).
 */
export async function exportSlide(
  stage: Konva.Stage,
  slideIndex: number,
  group: SlideGroup,
  panoCompensationPx = 0,
  encodeOptions?: ExportEncodeOptions,
): Promise<string> {
  const { slideWidth, slideHeight } = group
  const dataUrl = withIdentityTransform(stage, () =>
    withHiddenEditorOverlays(stage, () => stage.toDataURL({
      x: getPanoSlideX(group, slideIndex, panoCompensationPx),
      y: 0,
      width: slideWidth,
      height: slideHeight,
      pixelRatio: 1,
      mimeType: 'image/png',
    })),
  )
  assertPngExportDimensions(dataUrl, slideWidth, slideHeight)
  return encodeCompliantSlideDataUrl(dataUrl, slideWidth, slideHeight, encodeOptions)
}

/**
 * Export all slides in a SlideGroup as PNG or store-compliant JPEG data URLs.
 */
export async function exportAllSlides(
  stage: Konva.Stage,
  group: SlideGroup,
  panoCompensationPx = 0,
  onImageCaptured?: (index: number, total: number) => void,
  signal?: AbortSignal,
  encodeOptions?: ExportEncodeOptions,
): Promise<ExportedImage[]> {
  const results: ExportedImage[] = []
  for (let i = 0; i < group.numSlides; i++) {
    if (signal?.aborted) break
    const name = group.slideNames[i] ?? `slide-${i + 1}`
    const dataUrl = await exportSlide(stage, i, group, panoCompensationPx, encodeOptions)
    results.push({ name, dataUrl })
    onImageCaptured?.(i + 1, group.numSlides)
  }
  return results
}

export async function exportWholeGroup(
  stage: Konva.Stage,
  group: SlideGroup,
  panoCompensationPx = 0,
  encodeOptions?: ExportEncodeOptions,
): Promise<string> {
  const width = getPanoTotalWidth(group, panoCompensationPx)
  const dataUrl = withIdentityTransform(stage, () =>
    withHiddenEditorOverlays(stage, () => stage.toDataURL({
      x: 0,
      y: 0,
      width,
      height: group.slideHeight,
      pixelRatio: 1,
      mimeType: 'image/png',
    })),
  )
  assertPngExportDimensions(dataUrl, width, group.slideHeight)
  return encodeCompliantSlideDataUrl(dataUrl, width, group.slideHeight, encodeOptions)
}

export async function exportGroupImages(
  stage: Konva.Stage,
  group: SlideGroup,
  panoMode: PanoExportMode = 'split',
  panoCompensationPx = 0,
  onImageCaptured?: (index: number, total: number) => void,
  signal?: AbortSignal,
  encodeOptions?: ExportEncodeOptions,
): Promise<ExportedImage[]> {
  if (panoMode === 'whole' && group.numSlides > 1) {
    if (signal?.aborted) return []
    const dataUrl = await exportWholeGroup(stage, group, panoCompensationPx, encodeOptions)
    onImageCaptured?.(1, 1)
    return [{ name: group.name || 'pano', dataUrl }]
  }
  return exportAllSlides(
    stage,
    group,
    panoMode === 'split' ? panoCompensationPx : 0,
    onImageCaptured,
    signal,
    encodeOptions,
  )
}

/**
 * Download a data URL as a file using a temporary anchor tag.
 * Normalizes `.png` filenames to `.jpg` when `dataUrl` is `image/jpeg`,
 * preserves non-image extensions (`.json`, `.moklu`, …), and appends the
 * matching `.png` / `.jpg` extension to extensionless names.
 */
export function downloadDataUrl(dataUrl: string, filename: string) {
  const ext = getExportFileExtension(dataUrl)
  let resolvedFilename: string
  if (/\.png$/i.test(filename) && ext === 'jpg') {
    resolvedFilename = filename.replace(/\.png$/i, '.jpg')
  } else if (/\.(png|jpe?g)$/i.test(filename) || /\.[a-z][a-z0-9]{0,7}$/i.test(filename)) {
    resolvedFilename = filename
  } else {
    resolvedFilename = `${filename}.${ext}`
  }
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = resolvedFilename
  a.click()
  a.remove()
}
