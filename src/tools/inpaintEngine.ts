/**
 * [INPUT]: depends on canvasToBlob, clampCanvasDimensions, clampNumber, createCanvas, fillBackground, get2dContext, loadImageItem, replaceFileExtension, & resolveEncodedImageFormat from ./canvasHelpers, edt2D from ./portraitMattingMath, BUILTIN_LOCAL_MODELS, inspectLocalModelStatus, & loadLocalOnnxSession from ./localModelManager, and CanvasFactory, EngineRuntimeOptions, ImageFormat, ImageInputSource, LoadedImageItem, & Rect from ./types
 * [OUTPUT]: exports InpaintMode, InpaintPoint, InpaintStroke, InpaintRoiTile, InpaintPatchSnapshot, InpaintHistoryState, InpaintBufferOptions, InpaintBufferResult, InpaintImageOptions, InpaintImageResult, rasterizeInpaintStrokes, dilateBinaryMask, computeInpaintRoiTiles, inpaintPullPushDirectional, inpaintRgbaBuffer, inpaintImage, createInpaintHistory, pushInpaintPatch, undoInpaintHistory, redoInpaintHistory, canUndoInpaint, and canRedoInpaint
 * [POS]: 100% browser-local screenshot & photo object-removal / magic-eraser engine in src/tools combining 0MB multi-scale Pull-Push + structure-tensor directional inpainting with opt-in Apache-2.0 LaMa 512x512 ROI crop-and-feather inference and delta-patch undo/redo history
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  canvasToBlob,
  clampCanvasDimensions,
  clampNumber,
  createCanvas,
  fillBackground,
  get2dContext,
  loadImageItem,
  replaceFileExtension,
  resolveEncodedImageFormat,
} from './canvasHelpers'
import {
  BUILTIN_LOCAL_MODELS,
  inspectLocalModelStatus,
  loadLocalOnnxSession,
  type LocalModelProgressEvent,
  type LocalModelRuntimeDeps,
  type LocalModelSpec,
  type LocalOnnxExecutionProvider,
  type LocalOnnxSessionBundle,
} from './localModelManager'
import { edt2D } from './portraitMattingMath'
import type {
  CanvasFactory,
  EngineRuntimeOptions,
  ImageFormat,
  ImageInputSource,
  LoadedImageItem,
  Rect,
} from './types'

// ============================================================================
// Public Types & Constants
// ============================================================================

/**
 * - `'pull-push'`: 0 MB instant multi-scale Pull-Push pyramid + structure-tensor directional diffusion (ideal for UI screenshots, text on cards/gradients, and offline zero-download usage).
 * - `'lama'`: Apache-2.0 LaMa ONNX neural inpainting over 8px-aligned 512x512 context ROI tiles (requires cached model or `userInitiated: true` consent).
 * - `'auto'`: zero-network smart routing — uses `'lama'` if already cached locally, otherwise runs `'pull-push'` immediately without triggering any background download.
 */
export type InpaintMode = 'auto' | 'pull-push' | 'lama'

export type ResolvedInpaintMode = 'pull-push' | 'lama'

export interface InpaintPoint {
  /** Normalized horizontal coordinate in `[0, 1]`. */
  readonly x: number
  /** Normalized vertical coordinate in `[0, 1]`. */
  readonly y: number
}

export type InpaintStroke =
  | {
      readonly kind: 'brush'
      readonly points: readonly InpaintPoint[]
      /** Brush diameter normalized to `Math.min(width, height)` (e.g. `0.03` = 3% of short side). */
      readonly brushSize: number
    }
  | {
      readonly kind: 'rect'
      /** Normalized `[0, 1]` rectangle coordinates. */
      readonly x: number
      readonly y: number
      readonly width: number
      readonly height: number
    }

export interface InpaintRoiTile {
  /** Pixel bounding box of the dilated hole region inside the full-resolution image. */
  readonly holeRect: Rect
  /** Expanded context crop rectangle in full-resolution pixel coordinates. */
  readonly cropRect: Rect
  /** 8px-aligned model inference width (`<= maxModelSide`, e.g. 512). */
  readonly inferWidth: number
  /** 8px-aligned model inference height (`<= maxModelSide`, e.g. 512). */
  readonly inferHeight: number
}

export interface InpaintPatchSnapshot {
  readonly rect: Rect
  readonly beforeRgba: Uint8ClampedArray
  readonly afterRgba: Uint8ClampedArray
}

export interface InpaintHistoryState {
  readonly width: number
  readonly height: number
  readonly past: readonly InpaintPatchSnapshot[]
  readonly future: readonly InpaintPatchSnapshot[]
}

export interface InpaintRoiTileOptions {
  readonly contextScale?: number
  readonly minContextSide?: number
  readonly maxModelSide?: number
  readonly mergeGapPx?: number
  /** When false (default), always resamples ROI crops to fixed square `maxModelSide x maxModelSide` (e.g. 512x512) for fixed-shape FFC LaMa ONNX exports. */
  readonly dynamicModelShape?: boolean
}

export interface InpaintBufferOptions extends InpaintRoiTileOptions {
  readonly mode?: InpaintMode
  /** Circular mask dilation radius in pixels to swallow anti-aliased text fringes & JPEG ringing (default `5`). */
  readonly dilationPx?: number
  /** Smooth cosine feather width in pixels at the outer edge of the dilated mask (default `4`). */
  readonly featherPx?: number
  /** Anisotropic structure-tensor edge-directed refinement iterations for `'pull-push'` mode (default `8`). */
  readonly directionalPasses?: number
  /** Required (`true`) when `mode === 'lama'` and the LaMa model is not yet cached locally. */
  readonly userInitiated?: boolean
  readonly modelSpec?: LocalModelSpec
  readonly modelDeps?: LocalModelRuntimeDeps
  readonly signal?: AbortSignal
  readonly onModelProgress?: (event: LocalModelProgressEvent) => void
  readonly onTileProgress?: (completedTiles: number, totalTiles: number) => void
}

export interface InpaintBufferResult {
  readonly rgba: Uint8ClampedArray
  readonly width: number
  readonly height: number
  readonly modeUsed: ResolvedInpaintMode
  readonly provider?: LocalOnnxExecutionProvider
  /** True when `'auto'` mode ran `'pull-push'` because the heavy LaMa model has not been downloaded yet. */
  readonly lamaAvailableToUpgrade: boolean
  readonly tilesProcessed: number
  /** Compact bounding-box delta snapshot covering all modified pixels (`null` if mask was empty). */
  readonly patch: InpaintPatchSnapshot | null
}

export interface InpaintImageOptions extends EngineRuntimeOptions, InpaintBufferOptions {
  readonly mask?: Uint8Array
  readonly strokes?: readonly InpaintStroke[]
  readonly format?: ImageFormat
  readonly quality?: number
  readonly background?: string
  readonly filename?: string
}

export interface InpaintImageResult {
  readonly blob: Blob
  readonly width: number
  readonly height: number
  readonly format: ImageFormat
  readonly bytes: number
  readonly filename: string
  readonly modeUsed: ResolvedInpaintMode
  readonly provider?: LocalOnnxExecutionProvider
  readonly lamaAvailableToUpgrade: boolean
  readonly tilesProcessed: number
  readonly patch: InpaintPatchSnapshot | null
}

export const DEFAULT_INPAINT_BRUSH_SIZE = 0.028
export const DEFAULT_INPAINT_DILATION_PX = 5
export const DEFAULT_INPAINT_FEATHER_PX = 4
export const DEFAULT_LAMA_MODEL_SIDE = 512

const MIN_LAMA_TENSOR_SIDE = 64
const LAMA_TENSOR_ALIGNMENT = 8
const DEFAULT_MAX_PATCH_HISTORY = 40

// ============================================================================
// Stroke Rasterization, Sub-Rect Bounded EDT Dilation & ROI Tile Planner
// ============================================================================

interface MaskBounds {
  readonly minX: number
  readonly minY: number
  readonly maxX: number
  readonly maxY: number
}

function findNonZeroMaskBounds(mask: Uint8Array, width: number, height: number): MaskBounds | null {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y += 1) {
    const row = y * width
    for (let x = 0; x < width; x += 1) {
      if (mask[row + x] !== 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  return maxX >= minX && maxY >= minY ? { minX, minY, maxX, maxY } : null
}

function distanceSqPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax
  const aby = by - ay
  const lenSq = abx * abx + aby * aby
  if (lenSq <= 1e-9) {
    const dx = px - ax
    const dy = py - ay
    return dx * dx + dy * dy
  }
  const t = clampNumber(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1)
  const cx = ax + t * abx
  const cy = ay + t * aby
  const dx = px - cx
  const dy = py - cy
  return dx * dx + dy * dy
}

/**
 * Rasterize normalized freehand brush and rectangle strokes into a full-resolution binary mask
 * (`1` = hole to erase, `0` = keep) without touching DOM Canvas APIs (safe in Workers & Node).
 */
export function rasterizeInpaintStrokes(
  strokes: readonly InpaintStroke[],
  width: number,
  height: number,
): Uint8Array {
  const w = Math.max(0, Math.floor(width))
  const h = Math.max(0, Math.floor(height))
  const mask = new Uint8Array(w * h)
  if (w === 0 || h === 0 || strokes.length === 0) {
    return mask
  }

  const shortSide = Math.min(w, h)

  for (const stroke of strokes) {
    if (stroke.kind === 'rect') {
      const rx0 = clampNumber(Math.min(stroke.x, stroke.x + stroke.width), 0, 1)
      const ry0 = clampNumber(Math.min(stroke.y, stroke.y + stroke.height), 0, 1)
      const rx1 = clampNumber(Math.max(stroke.x, stroke.x + stroke.width), 0, 1)
      const ry1 = clampNumber(Math.max(stroke.y, stroke.y + stroke.height), 0, 1)

      const x0 = Math.max(0, Math.floor(rx0 * w))
      const y0 = Math.max(0, Math.floor(ry0 * h))
      const x1 = Math.min(w - 1, Math.ceil(rx1 * w) - 1)
      const y1 = Math.min(h - 1, Math.ceil(ry1 * h) - 1)

      for (let y = y0; y <= y1; y += 1) {
        const row = y * w
        for (let x = x0; x <= x1; x += 1) {
          mask[row + x] = 1
        }
      }
      continue
    }

    const pts = stroke.points
    if (pts.length === 0) continue

    const diameterPx = Math.max(2, clampNumber(stroke.brushSize, 0.002, 0.5) * shortSide)
    const radiusPx = diameterPx * 0.5
    const radiusSq = radiusPx * radiusPx

    if (pts.length === 1) {
      const cx = clampNumber(pts[0].x, 0, 1) * w
      const cy = clampNumber(pts[0].y, 0, 1) * h
      const x0 = Math.max(0, Math.floor(cx - radiusPx))
      const x1 = Math.min(w - 1, Math.ceil(cx + radiusPx))
      const y0 = Math.max(0, Math.floor(cy - radiusPx))
      const y1 = Math.min(h - 1, Math.ceil(cy + radiusPx))

      for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy
        const row = y * w
        for (let x = x0; x <= x1; x += 1) {
          const dx = x + 0.5 - cx
          if (dx * dx + dy * dy <= radiusSq) {
            mask[row + x] = 1
          }
        }
      }
      continue
    }

    for (let i = 0; i < pts.length - 1; i += 1) {
      const ax = clampNumber(pts[i].x, 0, 1) * w
      const ay = clampNumber(pts[i].y, 0, 1) * h
      const bx = clampNumber(pts[i + 1].x, 0, 1) * w
      const by = clampNumber(pts[i + 1].y, 0, 1) * h

      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - radiusPx))
      const x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + radiusPx))
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - radiusPx))
      const y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + radiusPx))

      for (let y = y0; y <= y1; y += 1) {
        const py = y + 0.5
        const row = y * w
        for (let x = x0; x <= x1; x += 1) {
          if (mask[row + x]) continue
          const px = x + 0.5
          if (distanceSqPointToSegment(px, py, ax, ay, bx, by) <= radiusSq) {
            mask[row + x] = 1
          }
        }
      }
    }
  }

  return mask
}

/**
 * Exact circular Euclidean morphological dilation of a binary hole mask, accelerating 2K/4K
 * sparse brush strokes by running `edt2D` strictly inside the `[bounds + ceil(r) + 1]` sub-rectangle.
 */
export function dilateBinaryMask(
  mask: Uint8Array,
  width: number,
  height: number,
  radiusPx: number,
): Uint8Array {
  const n = width * height
  if (n === 0) return new Uint8Array(0)
  const out = new Uint8Array(n)
  const r = Math.max(0, radiusPx)
  if (r <= 0) {
    for (let i = 0; i < n; i += 1) out[i] = mask[i] ? 1 : 0
    return out
  }

  const bounds = findNonZeroMaskBounds(mask, width, height)
  if (!bounds) return out

  const pad = Math.ceil(r) + 1
  const bx0 = Math.max(0, bounds.minX - pad)
  const by0 = Math.max(0, bounds.minY - pad)
  const bx1 = Math.min(width - 1, bounds.maxX + pad)
  const by1 = Math.min(height - 1, bounds.maxY + pad)
  const bw = bx1 - bx0 + 1
  const bh = by1 - by0 + 1

  const subMask = new Uint8Array(bw * bh)
  for (let sy = 0; sy < bh; sy += 1) {
    const srcRow = (by0 + sy) * width + bx0
    const dstRow = sy * bw
    for (let sx = 0; sx < bw; sx += 1) {
      subMask[dstRow + sx] = mask[srcRow + sx] ? 1 : 0
    }
  }

  const { distSq } = edt2D(subMask, bw, bh)
  const rSq = r * r
  for (let sy = 0; sy < bh; sy += 1) {
    const srcRow = sy * bw
    const dstRow = (by0 + sy) * width + bx0
    for (let sx = 0; sx < bw; sx += 1) {
      if (distSq[srcRow + sx] <= rSq) {
        out[dstRow + sx] = 1
      }
    }
  }
  return out
}

interface MutableBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

function boxesWithinGap(a: MutableBox, b: MutableBox, gap: number): boolean {
  return (
    a.minX - gap <= b.maxX &&
    a.maxX + gap >= b.minX &&
    a.minY - gap <= b.maxY &&
    a.maxY + gap >= b.minY
  )
}

function alignDimensionForLama(dim: number, maxSide: number): number {
  const clamped = clampNumber(dim, Math.min(MIN_LAMA_TENSOR_SIDE, maxSide), maxSide)
  const aligned = Math.max(
    LAMA_TENSOR_ALIGNMENT,
    Math.round(clamped / LAMA_TENSOR_ALIGNMENT) * LAMA_TENSOR_ALIGNMENT,
  )
  return Math.min(maxSide, aligned)
}

function fitShiftedSpan(center: number, desiredSpan: number, limit: number): [number, number] {
  const span = Math.min(limit, Math.max(1, Math.round(desiredSpan)))
  const start = clampNumber(Math.round(center - span / 2), 0, Math.max(0, limit - span))
  return [start, span]
}

/**
 * Cluster 4-connected hole regions in `dilatedMask`, merge nearby strokes within `mergeGapPx`,
 * and plan 8px-aligned context-padded ROI tiles (`<= maxModelSide`, default `512`) so high-res
 * 2K/4K screenshots retain 100% crisp original pixels everywhere outside the brushed holes.
 */
export function computeInpaintRoiTiles(
  dilatedMask: Uint8Array,
  width: number,
  height: number,
  options: InpaintRoiTileOptions = {},
): InpaintRoiTile[] {
  const w = Math.max(0, Math.floor(width))
  const h = Math.max(0, Math.floor(height))
  const n = w * h
  if (n === 0) return []

  const bounds = findNonZeroMaskBounds(dilatedMask, w, h)
  if (!bounds) return []

  const contextScale = clampNumber(options.contextScale ?? 2.4, 1.4, 5)
  const maxModelSide = Math.max(
    LAMA_TENSOR_ALIGNMENT,
    Math.round((options.maxModelSide ?? DEFAULT_LAMA_MODEL_SIDE) / LAMA_TENSOR_ALIGNMENT) *
      LAMA_TENSOR_ALIGNMENT,
  )
  const minContextSide = clampNumber(options.minContextSide ?? maxModelSide, 32, maxModelSide)
  const mergeGapPx = Math.max(0, Math.round(options.mergeGapPx ?? 48))

  // 4-connected BFS component bounding boxes inside active bounds
  const visited = new Uint8Array(n)
  const queue = new Int32Array(
    (bounds.maxX - bounds.minX + 1) * (bounds.maxY - bounds.minY + 1),
  )
  const boxes: MutableBox[] = []

  for (let y0 = bounds.minY; y0 <= bounds.maxY; y0 += 1) {
    const row0 = y0 * w
    for (let x0 = bounds.minX; x0 <= bounds.maxX; x0 += 1) {
      const i = row0 + x0
      if (!dilatedMask[i] || visited[i]) continue
      visited[i] = 1
      let head = 0
      let tail = 0
      queue[tail] = i
      tail += 1

      const box: MutableBox = { minX: x0, maxX: x0, minY: y0, maxY: y0 }

      while (head < tail) {
        const pos = queue[head]
        head += 1
        const x = pos % w
        const y = (pos - x) / w
        if (x < box.minX) box.minX = x
        if (x > box.maxX) box.maxX = x
        if (y < box.minY) box.minY = y
        if (y > box.maxY) box.maxY = y

        if (x > bounds.minX && dilatedMask[pos - 1] && !visited[pos - 1]) {
          visited[pos - 1] = 1
          queue[tail] = pos - 1
          tail += 1
        }
        if (x < bounds.maxX && dilatedMask[pos + 1] && !visited[pos + 1]) {
          visited[pos + 1] = 1
          queue[tail] = pos + 1
          tail += 1
        }
        if (y > bounds.minY && dilatedMask[pos - w] && !visited[pos - w]) {
          visited[pos - w] = 1
          queue[tail] = pos - w
          tail += 1
        }
        if (y < bounds.maxY && dilatedMask[pos + w] && !visited[pos + w]) {
          visited[pos + w] = 1
          queue[tail] = pos + w
          tail += 1
        }
      }

      boxes.push(box)
    }
  }

  if (boxes.length === 0) return []

  // Iteratively merge nearby stroke boxes so words on the same UI line share a single context pass
  let merged = true
  while (merged && boxes.length > 1) {
    merged = false
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        if (boxesWithinGap(boxes[i], boxes[j], mergeGapPx)) {
          boxes[i] = {
            minX: Math.min(boxes[i].minX, boxes[j].minX),
            minY: Math.min(boxes[i].minY, boxes[j].minY),
            maxX: Math.max(boxes[i].maxX, boxes[j].maxX),
            maxY: Math.max(boxes[i].maxY, boxes[j].maxY),
          }
          boxes.splice(j, 1)
          merged = true
          break
        }
      }
      if (merged) break
    }
  }

  return boxes.map((box): InpaintRoiTile => {
    const holeW = box.maxX - box.minX + 1
    const holeH = box.maxY - box.minY + 1
    const holeRect: Rect = {
      x: box.minX,
      y: box.minY,
      width: holeW,
      height: holeH,
    }

    const desiredW = Math.max(minContextSide, Math.round(holeW * contextScale))
    const desiredH = Math.max(minContextSide, Math.round(holeH * contextScale))
    const cx = box.minX + holeW * 0.5
    const cy = box.minY + holeH * 0.5

    const [cropX, cropW] = fitShiftedSpan(cx, desiredW, w)
    const [cropY, cropH] = fitShiftedSpan(cy, desiredH, h)

    const longCrop = Math.max(cropW, cropH)
    const downscale = longCrop > maxModelSide ? maxModelSide / longCrop : 1
    const inferWidth = options.dynamicModelShape
      ? alignDimensionForLama(Math.round(cropW * downscale), maxModelSide)
      : maxModelSide
    const inferHeight = options.dynamicModelShape
      ? alignDimensionForLama(Math.round(cropH * downscale), maxModelSide)
      : maxModelSide

    return {
      holeRect,
      cropRect: { x: cropX, y: cropY, width: cropW, height: cropH },
      inferWidth,
      inferHeight,
    }
  })
}

// ============================================================================
// 0 MB Multi-Scale Pull-Push Pyramid + Structure-Tensor Directional Inpainter
// ============================================================================

interface PyramidLevel {
  readonly w: number
  readonly h: number
  /** Premultiplied or normalized RGB channels (`length = w * h * 3`). */
  readonly rgb: Float32Array
  /** Confidence weight in `[0, 1]` (`length = w * h`). */
  readonly weight: Float32Array
}

function pullPushPyramidFill(
  srcRgba: Uint8ClampedArray,
  holeMask: Uint8Array,
  width: number,
  height: number,
): Float32Array {
  const n = width * height
  const baseRgb = new Float32Array(n * 3)
  const baseWeight = new Float32Array(n)

  let validCount = 0
  for (let i = 0; i < n; i += 1) {
    if (!holeMask[i]) {
      const sp = i * 4
      const dp = i * 3
      baseRgb[dp] = srcRgba[sp]
      baseRgb[dp + 1] = srcRgba[sp + 1]
      baseRgb[dp + 2] = srcRgba[sp + 2]
      baseWeight[i] = 1
      validCount += 1
    }
  }

  // Degenerate case where 100% of pixels are masked
  if (validCount === 0) {
    baseRgb.fill(255)
    return baseRgb
  }

  const levels: PyramidLevel[] = [{ w: width, h: height, rgb: baseRgb, weight: baseWeight }]

  // Pull phase: build coarse pyramid down to 1x1
  while (levels[levels.length - 1].w > 1 || levels[levels.length - 1].h > 1) {
    const prev = levels[levels.length - 1]
    const cw = Math.max(1, Math.ceil(prev.w / 2))
    const ch = Math.max(1, Math.ceil(prev.h / 2))
    const cRgb = new Float32Array(cw * ch * 3)
    const cWeight = new Float32Array(cw * ch)

    for (let cy = 0; cy < ch; cy += 1) {
      const fy0 = cy * 2
      const fy1 = Math.min(prev.h - 1, fy0 + 1)
      const hasY1 = fy0 + 1 < prev.h

      for (let cx = 0; cx < cw; cx += 1) {
        const fx0 = cx * 2
        const fx1 = Math.min(prev.w - 1, fx0 + 1)
        const hasX1 = fx0 + 1 < prev.w

        let sr = 0
        let sg = 0
        let sb = 0
        let sw = 0
        let taps = 0

        const coords: Array<[number, number, boolean]> = [
          [fx0, fy0, true],
          [fx1, fy0, hasX1],
          [fx0, fy1, hasY1],
          [fx1, fy1, hasX1 && hasY1],
        ]

        for (const [fx, fy, active] of coords) {
          if (!active) continue
          taps += 1
          const fi = fy * prev.w + fx
          const fw = prev.weight[fi]
          if (fw > 1e-6) {
            const fp = fi * 3
            sr += prev.rgb[fp] * fw
            sg += prev.rgb[fp + 1] * fw
            sb += prev.rgb[fp + 2] * fw
            sw += fw
          }
        }

        const ci = cy * cw + cx
        if (sw > 1e-6) {
          const cp = ci * 3
          const invW = 1 / sw
          cRgb[cp] = sr * invW
          cRgb[cp + 1] = sg * invW
          cRgb[cp + 2] = sb * invW
          // Boost confidence gently across scales so sparse boundary seeds fill wide interiors smoothly
          const avgConf = sw / Math.max(1, taps)
          cWeight[ci] = Math.min(1, Math.sqrt(avgConf))
        }
      }
    }

    levels.push({ w: cw, h: ch, rgb: cRgb, weight: cWeight })
  }

  // Push phase: bilinearly upsample coarse estimates into unconfident fine pixels
  for (let lvl = levels.length - 2; lvl >= 0; lvl -= 1) {
    const coarse = levels[lvl + 1]
    const fine = levels[lvl]

    for (let fy = 0; fy < fine.h; fy += 1) {
      const cy = clampNumber((fy + 0.5) * 0.5 - 0.5, 0, coarse.h - 1)
      const y0 = Math.floor(cy)
      const y1 = Math.min(coarse.h - 1, y0 + 1)
      const ty = cy - y0

      for (let fx = 0; fx < fine.w; fx += 1) {
        const fi = fy * fine.w + fx
        const fw = fine.weight[fi]
        if (fw >= 0.9999) continue

        const cx = clampNumber((fx + 0.5) * 0.5 - 0.5, 0, coarse.w - 1)
        const x0 = Math.floor(cx)
        const x1 = Math.min(coarse.w - 1, x0 + 1)
        const tx = cx - x0

        const i00 = y0 * coarse.w + x0
        const i10 = y0 * coarse.w + x1
        const i01 = y1 * coarse.w + x0
        const i11 = y1 * coarse.w + x1

        const w00 = (1 - tx) * (1 - ty) * Math.max(1e-4, coarse.weight[i00])
        const w10 = tx * (1 - ty) * Math.max(1e-4, coarse.weight[i10])
        const w01 = (1 - tx) * ty * Math.max(1e-4, coarse.weight[i01])
        const w11 = tx * ty * Math.max(1e-4, coarse.weight[i11])
        const wSum = w00 + w10 + w01 + w11

        const invSum = wSum > 0 ? 1 / wSum : 0
        const cr =
          (coarse.rgb[i00 * 3] * w00 +
            coarse.rgb[i10 * 3] * w10 +
            coarse.rgb[i01 * 3] * w01 +
            coarse.rgb[i11 * 3] * w11) *
          invSum
        const cg =
          (coarse.rgb[i00 * 3 + 1] * w00 +
            coarse.rgb[i10 * 3 + 1] * w10 +
            coarse.rgb[i01 * 3 + 1] * w01 +
            coarse.rgb[i11 * 3 + 1] * w11) *
          invSum
        const cb =
          (coarse.rgb[i00 * 3 + 2] * w00 +
            coarse.rgb[i10 * 3 + 2] * w10 +
            coarse.rgb[i01 * 3 + 2] * w01 +
            coarse.rgb[i11 * 3 + 2] * w11) *
          invSum

        const fp = fi * 3
        fine.rgb[fp] = fine.rgb[fp] * fw + cr * (1 - fw)
        fine.rgb[fp + 1] = fine.rgb[fp + 1] * fw + cg * (1 - fw)
        fine.rgb[fp + 2] = fine.rgb[fp + 2] * fw + cb * (1 - fw)
        fine.weight[fi] = 1
      }
    }
  }

  return baseRgb
}

/**
 * Run structure-tensor edge-directed anisotropic diffusion exclusively inside `holeMask`
 * so straight UI card borders, dividers, and gradient contours propagate crisply across holes.
 */
function runStructureTensorDirectionalPasses(
  rgb: Float32Array,
  holeMask: Uint8Array,
  width: number,
  height: number,
  passes: number,
  bounds: MaskBounds,
): void {
  if (passes <= 0 || width < 3 || height < 3) return

  const xStart = Math.max(1, bounds.minX - 1)
  const xEnd = Math.min(width - 2, bounds.maxX + 1)
  const yStart = Math.max(1, bounds.minY - 1)
  const yEnd = Math.min(height - 2, bounds.maxY + 1)
  if (xEnd < xStart || yEnd < yStart) return

  const subW = xEnd - xStart + 1
  const subH = yEnd - yStart + 1
  const scratch = new Float32Array(subW * subH * 3)

  const offsets: ReadonlyArray<readonly [number, number, number]> = [
    [-1, 0, 1],
    [1, 0, 1],
    [0, -1, 1],
    [0, 1, 1],
    [-1, -1, Math.SQRT1_2],
    [1, -1, Math.SQRT1_2],
    [-1, 1, Math.SQRT1_2],
    [1, 1, Math.SQRT1_2],
  ]

  for (let iter = 0; iter < passes; iter += 1) {
    for (let y = yStart; y <= yEnd; y += 1) {
      const row = y * width
      const sRow = (y - yStart) * subW
      for (let x = xStart; x <= xEnd; x += 1) {
        const idx = row + x
        if (!holeMask[idx]) continue

        let jxx = 0
        let jxy = 0
        let jyy = 0
        for (let c = 0; c < 3; c += 1) {
          const gx = (rgb[(idx + 1) * 3 + c] - rgb[(idx - 1) * 3 + c]) * 0.5
          const gy = (rgb[(idx + width) * 3 + c] - rgb[(idx - width) * 3 + c]) * 0.5
          jxx += gx * gx
          jxy += gx * gy
          jyy += gy * gy
        }

        const trace = jxx + jyy
        const diff = jxx - jyy
        const disc = Math.sqrt(diff * diff + 4 * jxy * jxy)
        const lambda1 = 0.5 * (trace + disc)
        const lambda2 = 0.5 * (trace - disc)
        const anisotropy = trace > 1 ? clampNumber((lambda1 - lambda2) / (trace + 16), 0, 1) : 0

        let nx = jxx - lambda2
        let ny = jxy
        const nLen = Math.hypot(nx, ny)
        let tx = 0
        let ty = 0
        if (nLen > 1e-5) {
          nx /= nLen
          ny /= nLen
          tx = -ny
          ty = nx
        }

        let sr = 0
        let sg = 0
        let sb = 0
        let wSum = 0

        for (const [dx, dy, invLen] of offsets) {
          const ni = (y + dy) * width + (x + dx)
          const ux = dx * invLen
          const uy = dy * invLen
          const tangentAlign = Math.abs(ux * tx + uy * ty)
          const w = (1 - anisotropy * 0.82) * invLen + anisotropy * 2.4 * tangentAlign * tangentAlign
          const np = ni * 3
          sr += rgb[np] * w
          sg += rgb[np + 1] * w
          sb += rgb[np + 2] * w
          wSum += w
        }

        if (wSum > 0) {
          const sp = (sRow + (x - xStart)) * 3
          const inv = 1 / wSum
          scratch[sp] = sr * inv
          scratch[sp + 1] = sg * inv
          scratch[sp + 2] = sb * inv
        }
      }
    }

    for (let y = yStart; y <= yEnd; y += 1) {
      const row = y * width
      const sRow = (y - yStart) * subW
      for (let x = xStart; x <= xEnd; x += 1) {
        const idx = row + x
        if (!holeMask[idx]) continue
        const p = idx * 3
        const sp = (sRow + (x - xStart)) * 3
        rgb[p] = scratch[sp]
        rgb[p + 1] = scratch[sp + 1]
        rgb[p + 2] = scratch[sp + 2]
      }
    }
  }
}

/**
 * 0 MB instant background inpainting combining exact EDT hole dilation, multi-scale Pull-Push
 * harmonic pyramid interpolation, structure-tensor directional edge propagation, and cosine feather blending.
 */
export function inpaintPullPushDirectional(
  srcRgba: Uint8ClampedArray,
  rawMask: Uint8Array,
  width: number,
  height: number,
  options: {
    dilationPx?: number
    featherPx?: number
    directionalPasses?: number
  } = {},
): { rgba: Uint8ClampedArray; dilatedMask: Uint8Array } {
  const n = width * height
  const out = new Uint8ClampedArray(srcRgba.length)
  out.set(srcRgba)
  if (n === 0) return { rgba: out, dilatedMask: new Uint8Array(0) }

  const dilationPx = clampNumber(options.dilationPx ?? DEFAULT_INPAINT_DILATION_PX, 0, 32)
  const featherPx = clampNumber(options.featherPx ?? DEFAULT_INPAINT_FEATHER_PX, 0, 16)
  const directionalPasses = Math.round(clampNumber(options.directionalPasses ?? 8, 0, 32))

  const dilatedMask = dilateBinaryMask(rawMask, width, height, dilationPx)
  const bounds = findNonZeroMaskBounds(dilatedMask, width, height)
  if (!bounds) {
    return { rgba: out, dilatedMask }
  }

  const filledRgb = pullPushPyramidFill(srcRgba, dilatedMask, width, height)
  runStructureTensorDirectionalPasses(
    filledRgb,
    dilatedMask,
    width,
    height,
    directionalPasses,
    bounds,
  )

  applyCosineFeatherComposite(
    out,
    srcRgba,
    filledRgb,
    rawMask,
    dilatedMask,
    width,
    height,
    featherPx,
    bounds,
  )
  return { rgba: out, dilatedMask }
}

function applyCosineFeatherComposite(
  dstRgba: Uint8ClampedArray,
  origRgba: Uint8ClampedArray,
  filledRgb: Float32Array,
  coreMask: Uint8Array,
  dilatedMask: Uint8Array,
  width: number,
  height: number,
  featherPx: number,
  knownBounds?: MaskBounds | null,
): void {
  const bounds = knownBounds ?? findNonZeroMaskBounds(dilatedMask, width, height)
  if (!bounds) return

  if (featherPx <= 0.5) {
    for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
      const row = y * width
      for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
        const i = row + x
        if (!dilatedMask[i]) continue
        const dp = i * 4
        const sp = i * 3
        dstRgba[dp] = Math.round(clampNumber(filledRgb[sp], 0, 255))
        dstRgba[dp + 1] = Math.round(clampNumber(filledRgb[sp + 1], 0, 255))
        dstRgba[dp + 2] = Math.round(clampNumber(filledRgb[sp + 2], 0, 255))
        dstRgba[dp + 3] = origRgba[dp + 3]
      }
    }
    return
  }

  // Run inward EDT strictly on the [bounds + 1px] sub-rectangle (100% mathematically identical
  // to full-frame EDT because the 1px ring around bounds is guaranteed !dilatedMask, while 200x faster on 2K/4K!).
  const bx0 = Math.max(0, bounds.minX - 1)
  const by0 = Math.max(0, bounds.minY - 1)
  const bx1 = Math.min(width - 1, bounds.maxX + 1)
  const by1 = Math.min(height - 1, bounds.maxY + 1)
  const bw = bx1 - bx0 + 1
  const bh = by1 - by0 + 1

  const subExterior = new Uint8Array(bw * bh)
  let hasExterior = false
  for (let sy = 0; sy < bh; sy += 1) {
    const fullRow = (by0 + sy) * width + bx0
    const subRow = sy * bw
    for (let sx = 0; sx < bw; sx += 1) {
      if (!dilatedMask[fullRow + sx]) {
        subExterior[subRow + sx] = 1
        hasExterior = true
      }
    }
  }

  const subInwardDistSq = hasExterior ? edt2D(subExterior, bw, bh).distSq : null

  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    const fullRow = y * width
    const subRow = (y - by0) * bw
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const i = fullRow + x
      if (!dilatedMask[i]) continue

      let blend = 1
      if (!coreMask[i] && subInwardDistSq) {
        const dist = Math.sqrt(subInwardDistSq[subRow + (x - bx0)])
        const t = clampNumber(dist / featherPx, 0, 1)
        blend = 0.5 * (1 - Math.cos(Math.PI * t))
      }

      const dp = i * 4
      const sp = i * 3
      const inv = 1 - blend
      dstRgba[dp] = Math.round(clampNumber(origRgba[dp] * inv + filledRgb[sp] * blend, 0, 255))
      dstRgba[dp + 1] = Math.round(
        clampNumber(origRgba[dp + 1] * inv + filledRgb[sp + 1] * blend, 0, 255),
      )
      dstRgba[dp + 2] = Math.round(
        clampNumber(origRgba[dp + 2] * inv + filledRgb[sp + 2] * blend, 0, 255),
      )
      dstRgba[dp + 3] = origRgba[dp + 3]
    }
  }
}

// ============================================================================
// Opt-In LaMa ONNX 512x512 ROI Crop-and-Feather Neural Inpainting
// ============================================================================

function sampleCropToLamaInputs(
  rgba: Uint8ClampedArray,
  dilatedMask: Uint8Array,
  fullW: number,
  tile: InpaintRoiTile,
): { imageTensor: Float32Array; maskTensor: Float32Array } {
  const { cropRect, inferWidth, inferHeight } = tile
  const plane = inferWidth * inferHeight
  const imageTensor = new Float32Array(3 * plane)
  const maskTensor = new Float32Array(plane)

  for (let iy = 0; iy < inferHeight; iy += 1) {
    const sy =
      cropRect.y +
      (inferHeight > 1 ? (iy * (cropRect.height - 1)) / (inferHeight - 1) : 0)
    const y0 = Math.floor(sy)
    const y1 = Math.min(cropRect.y + cropRect.height - 1, y0 + 1)
    const fy = sy - y0

    for (let ix = 0; ix < inferWidth; ix += 1) {
      const sx =
        cropRect.x +
        (inferWidth > 1 ? (ix * (cropRect.width - 1)) / (inferWidth - 1) : 0)
      const x0 = Math.floor(sx)
      const x1 = Math.min(cropRect.x + cropRect.width - 1, x0 + 1)
      const fx = sx - x0

      const p00 = y0 * fullW + x0
      const p10 = y0 * fullW + x1
      const p01 = y1 * fullW + x0
      const p11 = y1 * fullW + x1

      const isHole =
        dilatedMask[p00] || dilatedMask[p10] || dilatedMask[p01] || dilatedMask[p11] ? 1 : 0
      const dst = iy * inferWidth + ix
      maskTensor[dst] = isHole

      if (isHole) {
        // Zero out masked hole pixels per standard LaMa preprocessing contract
        imageTensor[dst] = 0
        imageTensor[plane + dst] = 0
        imageTensor[2 * plane + dst] = 0
        continue
      }

      const w00 = (1 - fx) * (1 - fy)
      const w10 = fx * (1 - fy)
      const w01 = (1 - fx) * fy
      const w11 = fx * fy

      const c00 = p00 * 4
      const c10 = p10 * 4
      const c01 = p01 * 4
      const c11 = p11 * 4

      const r = rgba[c00] * w00 + rgba[c10] * w10 + rgba[c01] * w01 + rgba[c11] * w11
      const g = rgba[c00 + 1] * w00 + rgba[c10 + 1] * w10 + rgba[c01 + 1] * w01 + rgba[c11 + 1] * w11
      const b = rgba[c00 + 2] * w00 + rgba[c10 + 2] * w10 + rgba[c01 + 2] * w01 + rgba[c11 + 2] * w11

      imageTensor[dst] = r / 255
      imageTensor[plane + dst] = g / 255
      imageTensor[2 * plane + dst] = b / 255
    }
  }

  return { imageTensor, maskTensor }
}

function detectLamaOutputMultiplier(data: ArrayLike<number>): number {
  const len = data.length
  const step = Math.max(1, Math.floor(len / 512))
  let maxVal = 0
  for (let i = 0; i < len; i += step) {
    const v = Number(data[i] ?? 0)
    if (v > maxVal) maxVal = v
  }
  // Standard Carve/advimman LaMa ONNX exports return either [0..255] or [0..1] float32 RGB
  return maxVal > 2.0 ? 1 : 255
}

function splatLamaTileOutputToFullRgb(
  fullFilledRgb: Float32Array,
  outputData: ArrayLike<number>,
  tile: InpaintRoiTile,
  dilatedMask: Uint8Array,
  fullW: number,
): void {
  const { cropRect, inferWidth, inferHeight } = tile
  const plane = inferWidth * inferHeight
  const scale = detectLamaOutputMultiplier(outputData)

  for (let y = 0; y < cropRect.height; y += 1) {
    const fullY = cropRect.y + y
    const iy = cropRect.height > 1 ? (y * (inferHeight - 1)) / (cropRect.height - 1) : 0
    const y0 = Math.floor(iy)
    const y1 = Math.min(inferHeight - 1, y0 + 1)
    const fy = iy - y0

    for (let x = 0; x < cropRect.width; x += 1) {
      const fullX = cropRect.x + x
      const fullIdx = fullY * fullW + fullX
      if (!dilatedMask[fullIdx]) continue

      const ix = cropRect.width > 1 ? (x * (inferWidth - 1)) / (cropRect.width - 1) : 0
      const x0 = Math.floor(ix)
      const x1 = Math.min(inferWidth - 1, x0 + 1)
      const fx = ix - x0

      const t00 = y0 * inferWidth + x0
      const t10 = y0 * inferWidth + x1
      const t01 = y1 * inferWidth + x0
      const t11 = y1 * inferWidth + x1

      const w00 = (1 - fx) * (1 - fy)
      const w10 = fx * (1 - fy)
      const w01 = (1 - fx) * fy
      const w11 = fx * fy

      const dstP = fullIdx * 3
      for (let c = 0; c < 3; c += 1) {
        const chOffset = c * plane
        const val =
          (Number(outputData[chOffset + t00] ?? 0) * w00 +
            Number(outputData[chOffset + t10] ?? 0) * w10 +
            Number(outputData[chOffset + t01] ?? 0) * w01 +
            Number(outputData[chOffset + t11] ?? 0) * w11) *
          scale
        fullFilledRgb[dstP + c] = clampNumber(val, 0, 255)
      }
    }
  }
}

async function runLamaTiles(
  srcRgba: Uint8ClampedArray,
  rawMask: Uint8Array,
  dilatedMask: Uint8Array,
  tiles: readonly InpaintRoiTile[],
  width: number,
  height: number,
  featherPx: number,
  bundle: LocalOnnxSessionBundle,
  options: InpaintBufferOptions,
): Promise<Uint8ClampedArray> {
  const n = width * height
  const workingRgba = new Uint8ClampedArray(srcRgba.length)
  workingRgba.set(srcRgba)
  const fullFilledRgb = new Float32Array(n * 3)

  for (let t = 0; t < tiles.length; t += 1) {
    if (options.signal?.aborted) {
      const err = new Error('Inpainting cancelled by user.')
      err.name = 'AbortError'
      throw err
    }

    const tile = tiles[t]
    const { imageTensor, maskTensor } = sampleCropToLamaInputs(
      workingRgba,
      dilatedMask,
      width,
      tile,
    )

    const imgInput = new bundle.Tensor('float32', imageTensor, [
      1,
      3,
      tile.inferHeight,
      tile.inferWidth,
    ])
    const maskInput = new bundle.Tensor('float32', maskTensor, [
      1,
      1,
      tile.inferHeight,
      tile.inferWidth,
    ])

    const outputs = await bundle.session.run({
      image: imgInput,
      mask: maskInput,
    })
    const firstKey = Object.keys(outputs)[0]
    const outTensor = outputs.output ?? outputs.inpainted ?? (firstKey ? outputs[firstKey] : undefined)
    if (!outTensor) {
      throw new Error('LaMa ONNX session returned no output tensor.')
    }

    splatLamaTileOutputToFullRgb(fullFilledRgb, outTensor.data, tile, dilatedMask, width)
    const tileBounds: MaskBounds = {
      minX: tile.holeRect.x,
      minY: tile.holeRect.y,
      maxX: tile.holeRect.x + tile.holeRect.width - 1,
      maxY: tile.holeRect.y + tile.holeRect.height - 1,
    }
    applyCosineFeatherComposite(
      workingRgba,
      srcRgba,
      fullFilledRgb,
      rawMask,
      dilatedMask,
      width,
      height,
      featherPx,
      tileBounds,
    )
    options.onTileProgress?.(t + 1, tiles.length)
  }

  return workingRgba
}

// ============================================================================
// Delta-Patch Snapshot Extraction & Immutable Undo / Redo History
// ============================================================================

function extractModifiedPatchSnapshot(
  beforeRgba: Uint8ClampedArray,
  afterRgba: Uint8ClampedArray,
  dilatedMask: Uint8Array,
  width: number,
  height: number,
): InpaintPatchSnapshot | null {
  const bounds = findNonZeroMaskBounds(dilatedMask, width, height)
  if (!bounds) return null

  const pw = bounds.maxX - bounds.minX + 1
  const ph = bounds.maxY - bounds.minY + 1
  const beforePatch = new Uint8ClampedArray(pw * ph * 4)
  const afterPatch = new Uint8ClampedArray(pw * ph * 4)

  for (let py = 0; py < ph; py += 1) {
    const srcStart = ((bounds.minY + py) * width + bounds.minX) * 4
    const srcEnd = srcStart + pw * 4
    const dstOffset = py * pw * 4
    beforePatch.set(beforeRgba.subarray(srcStart, srcEnd), dstOffset)
    afterPatch.set(afterRgba.subarray(srcStart, srcEnd), dstOffset)
  }

  return {
    rect: { x: bounds.minX, y: bounds.minY, width: pw, height: ph },
    beforeRgba: beforePatch,
    afterRgba: afterPatch,
  }
}

export function createInpaintHistory(width: number, height: number): InpaintHistoryState {
  return {
    width: Math.max(1, Math.floor(width)),
    height: Math.max(1, Math.floor(height)),
    past: [],
    future: [],
  }
}

export function pushInpaintPatch(
  history: InpaintHistoryState,
  patch: InpaintPatchSnapshot | null,
  maxEntries = DEFAULT_MAX_PATCH_HISTORY,
): InpaintHistoryState {
  if (!patch) return history
  const cap = Math.max(1, Math.floor(maxEntries))
  const nextPast = [...history.past, patch]
  return {
    ...history,
    past: nextPast.length > cap ? nextPast.slice(nextPast.length - cap) : nextPast,
    future: [],
  }
}

function applyPatchToRgba(
  targetRgba: Uint8ClampedArray,
  fullWidth: number,
  rect: Rect,
  patchBytes: Uint8ClampedArray,
): Uint8ClampedArray {
  const next = new Uint8ClampedArray(targetRgba.length)
  next.set(targetRgba)
  for (let py = 0; py < rect.height; py += 1) {
    const dstOffset = ((rect.y + py) * fullWidth + rect.x) * 4
    const srcStart = py * rect.width * 4
    const srcEnd = srcStart + rect.width * 4
    next.set(patchBytes.subarray(srcStart, srcEnd), dstOffset)
  }
  return next
}

export function undoInpaintHistory(
  history: InpaintHistoryState,
  currentRgba: Uint8ClampedArray,
): { history: InpaintHistoryState; rgba: Uint8ClampedArray } {
  if (history.past.length === 0) {
    return { history, rgba: currentRgba }
  }
  const patch = history.past[history.past.length - 1]
  return {
    history: {
      ...history,
      past: history.past.slice(0, -1),
      future: [patch, ...history.future],
    },
    rgba: applyPatchToRgba(currentRgba, history.width, patch.rect, patch.beforeRgba),
  }
}

export function redoInpaintHistory(
  history: InpaintHistoryState,
  currentRgba: Uint8ClampedArray,
): { history: InpaintHistoryState; rgba: Uint8ClampedArray } {
  if (history.future.length === 0) {
    return { history, rgba: currentRgba }
  }
  const [patch, ...restFuture] = history.future
  return {
    history: {
      ...history,
      past: [...history.past, patch],
      future: restFuture,
    },
    rgba: applyPatchToRgba(currentRgba, history.width, patch.rect, patch.afterRgba),
  }
}

export const canUndoInpaint = (history: InpaintHistoryState): boolean => history.past.length > 0
export const canRedoInpaint = (history: InpaintHistoryState): boolean => history.future.length > 0

// ============================================================================
// Main Buffer & Canvas/Blob Entry Points
// ============================================================================

/**
 * Pure RGBA buffer entry point safe to run inside either a Web Worker or main thread.
 * Enforces zero background downloads in `'auto'` mode and strict consent gating in `'lama'` mode.
 */
export async function inpaintRgbaBuffer(
  srcRgba: Uint8ClampedArray,
  rawMask: Uint8Array,
  width: number,
  height: number,
  options: InpaintBufferOptions = {},
): Promise<InpaintBufferResult> {
  const w = Math.max(1, Math.floor(width))
  const h = Math.max(1, Math.floor(height))
  const n = w * h
  if (srcRgba.length < n * 4 || rawMask.length < n) {
    throw new Error(`Invalid buffer lengths for ${w}x${h} inpaint request.`)
  }

  const requestedMode: InpaintMode = options.mode ?? 'auto'
  const lamaSpec = options.modelSpec ?? BUILTIN_LOCAL_MODELS['lama-inpaint-fp16']
  const dilationPx = clampNumber(options.dilationPx ?? DEFAULT_INPAINT_DILATION_PX, 0, 32)
  const featherPx = clampNumber(options.featherPx ?? DEFAULT_INPAINT_FEATHER_PX, 0, 16)

  let resolvedMode: ResolvedInpaintMode = 'pull-push'
  let lamaAvailableToUpgrade = false

  if (requestedMode === 'lama') {
    resolvedMode = 'lama'
  } else if (requestedMode === 'auto') {
    const status = await inspectLocalModelStatus(lamaSpec, options.modelDeps)
    if (status.cached || status.sessionWarm) {
      resolvedMode = 'lama'
    } else {
      resolvedMode = 'pull-push'
      lamaAvailableToUpgrade = true
    }
  }

  if (resolvedMode === 'pull-push') {
    const { rgba, dilatedMask } = inpaintPullPushDirectional(srcRgba, rawMask, w, h, {
      dilationPx,
      featherPx,
      directionalPasses: options.directionalPasses,
    })
    const patch = extractModifiedPatchSnapshot(srcRgba, rgba, dilatedMask, w, h)
    const tilesProcessed = patch ? 1 : 0
    if (tilesProcessed > 0) {
      options.onTileProgress?.(1, 1)
    }
    return {
      rgba,
      width: w,
      height: h,
      modeUsed: 'pull-push',
      lamaAvailableToUpgrade,
      tilesProcessed,
      patch,
    }
  }

  // Neural LaMa path: load session first (enforces userInitiated consent if uncached even on empty probe)
  const sessionBundle = await loadLocalOnnxSession(lamaSpec, {
    userInitiated: options.userInitiated,
    signal: options.signal,
    onProgress: options.onModelProgress,
    deps: options.modelDeps,
  })

  const dilatedMask = dilateBinaryMask(rawMask, w, h, dilationPx)
  const tiles = computeInpaintRoiTiles(dilatedMask, w, h, options)

  if (tiles.length === 0) {
    const copy = new Uint8ClampedArray(srcRgba.length)
    copy.set(srcRgba)
    return {
      rgba: copy,
      width: w,
      height: h,
      modeUsed: 'lama',
      provider: sessionBundle.provider,
      lamaAvailableToUpgrade: false,
      tilesProcessed: 0,
      patch: null,
    }
  }

  const outRgba = await runLamaTiles(
    srcRgba,
    rawMask,
    dilatedMask,
    tiles,
    w,
    h,
    featherPx,
    sessionBundle,
    options,
  )
  const patch = extractModifiedPatchSnapshot(srcRgba, outRgba, dilatedMask, w, h)

  return {
    rgba: outRgba,
    width: w,
    height: h,
    modeUsed: 'lama',
    provider: sessionBundle.provider,
    lamaAvailableToUpgrade: false,
    tilesProcessed: tiles.length,
    patch,
  }
}

function isLoadedImageItem(input: LoadedImageItem | ImageInputSource): input is LoadedImageItem {
  return (
    typeof input === 'object' &&
    input !== null &&
    'source' in input &&
    'width' in input &&
    'height' in input &&
    'dispose' in input
  )
}

function writeRgbaToCanvas(
  canvasFactory: CanvasFactory | undefined,
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
  format: ImageFormat,
  background?: string,
) {
  const outCanvas = createCanvas(width, height, canvasFactory)
  const outCtx = get2dContext(outCanvas)

  if (format === 'image/jpeg') {
    fillBackground(outCtx, width, height, background ?? '#ffffff', '#ffffff')
  }

  if (typeof outCtx.putImageData === 'function') {
    const imgData =
      typeof outCtx.createImageData === 'function'
        ? outCtx.createImageData(width, height)
        : { width, height, data: new Uint8ClampedArray(rgba.length) }
    imgData.data.set(rgba)
    if (format === 'image/jpeg') {
      const bgData =
        typeof outCtx.getImageData === 'function'
          ? outCtx.getImageData(0, 0, width, height)
          : null
      if (bgData) {
        for (let i = 0; i < width * height; i += 1) {
          const p = i * 4
          const a = rgba[p + 3] / 255
          const inv = 1 - a
          imgData.data[p] = Math.round(rgba[p] * a + bgData.data[p] * inv)
          imgData.data[p + 1] = Math.round(rgba[p + 1] * a + bgData.data[p + 1] * inv)
          imgData.data[p + 2] = Math.round(rgba[p + 2] * a + bgData.data[p + 2] * inv)
          imgData.data[p + 3] = 255
        }
      }
    }
    outCtx.putImageData(imgData, 0, 0)
  }

  return outCanvas
}

/**
 * High-level local image/screenshot eraser accepting a `File | Blob | dataURL | LoadedImageItem`
 * plus normalized `strokes` (or a pre-rasterized binary `mask`) and encoding a clean output `Blob`.
 */
export async function inpaintImage(
  image: LoadedImageItem | ImageInputSource,
  options: InpaintImageOptions = {},
): Promise<InpaintImageResult> {
  const ownsItem = !isLoadedImageItem(image)
  const item = ownsItem ? await loadImageItem(image) : image

  try {
    const clamped = clampCanvasDimensions(item.width, item.height)
    const width = clamped.width
    const height = clamped.height

    const srcCanvas = createCanvas(width, height, options.createCanvas)
    const srcCtx = get2dContext(srcCanvas)
    srcCtx.drawImage(item.source, 0, 0, item.width, item.height, 0, 0, width, height)

    let sourceRgba: Uint8ClampedArray
    if (typeof srcCtx.getImageData === 'function') {
      const imgData = srcCtx.getImageData(0, 0, width, height)
      sourceRgba = new Uint8ClampedArray(imgData.data)
    } else {
      sourceRgba = new Uint8ClampedArray(width * height * 4)
      sourceRgba.fill(255)
    }

    let binaryMask: Uint8Array
    if (options.mask && options.mask.length === width * height) {
      binaryMask = options.mask
    } else if (options.strokes && options.strokes.length > 0) {
      binaryMask = rasterizeInpaintStrokes(options.strokes, width, height)
    } else {
      binaryMask = new Uint8Array(width * height)
    }

    const result = await inpaintRgbaBuffer(sourceRgba, binaryMask, width, height, options)

    const requestedFormat: ImageFormat = options.format ?? 'image/png'
    const outCanvas = writeRgbaToCanvas(
      options.createCanvas,
      width,
      height,
      result.rgba,
      requestedFormat,
      options.background,
    )
    const blob = await canvasToBlob(outCanvas, requestedFormat, options.quality)
    const finalFormat = resolveEncodedImageFormat(requestedFormat, blob)
    const filename = replaceFileExtension(
      options.filename ?? item.name,
      finalFormat,
      'erased-image',
    )

    return {
      blob,
      width,
      height,
      format: finalFormat,
      bytes: blob.size,
      filename,
      modeUsed: result.modeUsed,
      provider: result.provider,
      lamaAvailableToUpgrade: result.lamaAvailableToUpgrade,
      tilesProcessed: result.tilesProcessed,
      patch: result.patch,
    }
  } finally {
    if (ownsItem) {
      item.dispose()
    }
  }
}
