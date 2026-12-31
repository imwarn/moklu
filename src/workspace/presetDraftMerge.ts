/**
 * [INPUT]: depends on workspace contract types from ./types
 * [OUTPUT]: exports pure preset-priority draft merge helpers (mergeCompressDraftWithPreset, mergeIdPhotoDraftWithPreset, mergeResizeDraftWithPreset) and 4R/A4 print sheet grid calculator (computeExpectedSheetLayout)
 * [POS]: pure state-reconciliation module inside src/workspace ensuring route presets take strict precedence over restored IndexedDB draft settings while preserving restored user images
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type {
  WorkspaceAspectPreset,
  WorkspaceIdPhotoFormat,
  WorkspaceIdPhotoMattingMode,
  WorkspaceIdPhotoSheetLayoutMode,
  WorkspaceIdPhotoSheetPaper,
  WorkspaceImageFormat,
  WorkspacePreset,
  WorkspaceTransformOptions,
} from './types'

const VALID_MAX_WIDTH_KEYS = new Set(['0', '1920', '1280', '800', 'custom'])
const VALID_ASPECTS = new Set<WorkspaceAspectPreset>(['free', '1:1', '4:5', '3:4', '16:9', '9:16', '3:2'])

export interface CompressDraftSettingsInput {
  format?: WorkspaceImageFormat
  qualityPercent?: number
  maxWidthKey?: string
  customMaxEdgePx?: number
  trimMargins?: boolean
  compressMode?: 'quality' | 'target-kb'
  targetKb?: number
  preserveOriginalDimensions?: boolean
}

export interface CompressDraftMergePatch {
  compressMode?: 'quality' | 'target-kb'
  targetKb?: number
  preserveOriginalDimensions?: boolean
  format?: WorkspaceImageFormat
  pngAutoSwitched?: boolean
  qualityPercent?: number
  maxWidthKey?: string
  customMaxEdgePx?: number
  trimMargins?: boolean
}

function clampCompressTargetKb(raw: number): number {
  if (!Number.isFinite(raw)) return 200
  return Math.max(10, Math.min(10240, Math.round(raw)))
}

function clampCustomMaxEdgePx(raw: number): number {
  if (!Number.isFinite(raw)) return 1920
  return Math.max(64, Math.min(8192, Math.round(raw)))
}

/**
 * Merges a persisted Compress draft with the active route preset.
 * Explicit preset fields (`targetSizeKb`, `targetFormat`) are never overwritten by older drafts.
 */
export function mergeCompressDraftWithPreset(
  cfg: CompressDraftSettingsInput,
  preset: WorkspacePreset,
): CompressDraftMergePatch {
  const hasPresetTargetKb =
    typeof preset.targetSizeKb === 'number' && Number.isFinite(preset.targetSizeKb) && preset.targetSizeKb > 0
  const hasPresetFormat = preset.targetFormat !== undefined

  const patch: CompressDraftMergePatch = {}

  if (!hasPresetTargetKb) {
    if (cfg.compressMode === 'quality' || cfg.compressMode === 'target-kb') {
      patch.compressMode = cfg.compressMode
    }
    if (typeof cfg.targetKb === 'number' && Number.isFinite(cfg.targetKb)) {
      patch.targetKb = clampCompressTargetKb(cfg.targetKb)
    }
  }

  if (typeof cfg.preserveOriginalDimensions === 'boolean') {
    patch.preserveOriginalDimensions = cfg.preserveOriginalDimensions
  }

  if (
    !hasPresetFormat &&
    (cfg.format === 'image/png' || cfg.format === 'image/jpeg' || cfg.format === 'image/webp')
  ) {
    patch.format = cfg.format
  }

  if (typeof cfg.qualityPercent === 'number' && Number.isFinite(cfg.qualityPercent)) {
    patch.qualityPercent = Math.max(10, Math.min(100, Math.round(cfg.qualityPercent)))
  }

  if (typeof cfg.maxWidthKey === 'string' && VALID_MAX_WIDTH_KEYS.has(cfg.maxWidthKey)) {
    patch.maxWidthKey = cfg.maxWidthKey
  }

  if (typeof cfg.customMaxEdgePx === 'number' && Number.isFinite(cfg.customMaxEdgePx)) {
    patch.customMaxEdgePx = clampCustomMaxEdgePx(cfg.customMaxEdgePx)
  }

  if (typeof cfg.trimMargins === 'boolean') {
    patch.trimMargins = cfg.trimMargins
  }

  return patch
}

export interface IdPhotoDraftSettingsInput {
  presetId?: string
  customUnit?: 'mm' | 'px'
  customWidthMm?: number
  customHeightMm?: number
  customWidthPx?: number
  customHeightPx?: number
  background?: string
  mattingMode?: WorkspaceIdPhotoMattingMode
  edgeShift?: number
  edgeFeather?: number
  format?: WorkspaceIdPhotoFormat
  targetSizeKb?: number
  sheetPaper?: WorkspaceIdPhotoSheetPaper
  cropMarks?: boolean
}

export interface IdPhotoDraftMergePatch {
  presetId?: string
  customUnit?: 'mm' | 'px'
  customWidthMm?: number
  customHeightMm?: number
  customWidthPx?: number
  customHeightPx?: number
  background?: string
  mattingMode?: WorkspaceIdPhotoMattingMode
  edgeShift?: number
  edgeFeather?: number
  format?: WorkspaceIdPhotoFormat
  targetSizeKb?: number
  sheetPaper?: WorkspaceIdPhotoSheetPaper
  cropMarks?: boolean
}

/**
 * Merges a persisted ID Photo draft with the active route preset.
 * Explicit preset fields (`idPhotoPreset`, `idPhotoBg`, `targetSizeKb`, `targetFormat`) are protected.
 */
export function mergeIdPhotoDraftWithPreset(
  cfg: IdPhotoDraftSettingsInput,
  preset: WorkspacePreset,
): IdPhotoDraftMergePatch {
  const hasPresetSpec = Boolean(preset.idPhotoPreset)
  const hasPresetBg = Boolean(preset.idPhotoBg)
  const hasPresetTargetKb =
    typeof preset.targetSizeKb === 'number' && Number.isFinite(preset.targetSizeKb) && preset.targetSizeKb > 0
  const hasPresetFormat = preset.targetFormat !== undefined

  const patch: IdPhotoDraftMergePatch = {}

  if (!hasPresetSpec && typeof cfg.presetId === 'string' && cfg.presetId) {
    patch.presetId = cfg.presetId
  }
  if (cfg.customUnit === 'mm' || cfg.customUnit === 'px') patch.customUnit = cfg.customUnit
  if (typeof cfg.customWidthMm === 'number' && Number.isFinite(cfg.customWidthMm)) patch.customWidthMm = cfg.customWidthMm
  if (typeof cfg.customHeightMm === 'number' && Number.isFinite(cfg.customHeightMm)) patch.customHeightMm = cfg.customHeightMm
  if (typeof cfg.customWidthPx === 'number' && Number.isFinite(cfg.customWidthPx)) patch.customWidthPx = cfg.customWidthPx
  if (typeof cfg.customHeightPx === 'number' && Number.isFinite(cfg.customHeightPx)) patch.customHeightPx = cfg.customHeightPx

  if (!hasPresetBg && typeof cfg.background === 'string' && cfg.background) {
    patch.background = cfg.background
  }
  if (cfg.mattingMode === 'ai' || cfg.mattingMode === 'pure-backdrop') patch.mattingMode = cfg.mattingMode
  if (typeof cfg.edgeShift === 'number' && Number.isFinite(cfg.edgeShift)) patch.edgeShift = cfg.edgeShift
  if (typeof cfg.edgeFeather === 'number' && Number.isFinite(cfg.edgeFeather)) patch.edgeFeather = cfg.edgeFeather

  if (!hasPresetTargetKb && typeof cfg.targetSizeKb === 'number' && Number.isFinite(cfg.targetSizeKb)) {
    patch.targetSizeKb = Math.max(0, Math.round(cfg.targetSizeKb))
  }

  if (!hasPresetFormat && !hasPresetTargetKb && (cfg.format === 'image/jpeg' || cfg.format === 'image/png')) {
    patch.format = cfg.format
  }

  if (cfg.sheetPaper === '4r-6inch' || cfg.sheetPaper === 'a4') patch.sheetPaper = cfg.sheetPaper
  if (typeof cfg.cropMarks === 'boolean') patch.cropMarks = cfg.cropMarks

  return patch
}

export interface ResizeDraftSettingsInput {
  mode?: WorkspaceTransformOptions['mode']
  resizeBy?: 'pixels' | 'scale'
  scalePercent?: number
  aspectRatio?: WorkspaceAspectPreset
  widthPx?: number
  heightPx?: number
  lockAspect?: boolean
  borderPx?: number
  borderRadius?: number
  background?: string
  shadow?: boolean
  removeSolidBackdrop?: boolean
}

export interface ResizeDraftMergePatch {
  mode?: WorkspaceTransformOptions['mode']
  resizeBy?: 'pixels' | 'scale'
  scalePercent?: number
  aspectRatio?: WorkspaceAspectPreset
  widthPx?: number
  heightPx?: number
  lockAspect?: boolean
  borderPx?: number
  borderRadius?: number
  background?: string
  shadow?: boolean
  removeSolidBackdrop?: boolean
}

function clampResizePxValue(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.max(16, Math.min(8192, Math.round(value)))
}

/**
 * Merges a persisted Resize draft with the active route preset.
 * Explicit preset fields (`resizeMode`, `resizeWidth`, `resizeHeight`, `enableSolidBgRemoval`) are protected.
 */
export function mergeResizeDraftWithPreset(
  cfg: ResizeDraftSettingsInput,
  preset: WorkspacePreset,
): ResizeDraftMergePatch {
  const hasPresetMode = preset.resizeMode !== undefined
  const hasPresetWidth =
    typeof preset.resizeWidth === 'number' && Number.isFinite(preset.resizeWidth) && preset.resizeWidth > 0
  const hasPresetHeight =
    typeof preset.resizeHeight === 'number' && Number.isFinite(preset.resizeHeight) && preset.resizeHeight > 0
  const hasPresetDimensions = hasPresetWidth || hasPresetHeight
  const hasPresetBgRemoval = preset.enableSolidBgRemoval !== undefined

  const patch: ResizeDraftMergePatch = {}

  if (!hasPresetMode && (cfg.mode === 'resize' || cfg.mode === 'crop' || cfg.mode === 'pad')) {
    patch.mode = cfg.mode
  }
  if (!hasPresetDimensions && (cfg.resizeBy === 'pixels' || cfg.resizeBy === 'scale')) {
    patch.resizeBy = cfg.resizeBy
  }
  if (typeof cfg.scalePercent === 'number' && Number.isFinite(cfg.scalePercent)) {
    patch.scalePercent = Math.max(10, Math.min(200, Math.round(cfg.scalePercent)))
  }
  if (cfg.aspectRatio && VALID_ASPECTS.has(cfg.aspectRatio)) {
    patch.aspectRatio = cfg.aspectRatio
  }
  if (!hasPresetWidth && typeof cfg.widthPx === 'number' && Number.isFinite(cfg.widthPx)) {
    patch.widthPx = clampResizePxValue(cfg.widthPx, 1200)
  }
  if (!hasPresetHeight && typeof cfg.heightPx === 'number' && Number.isFinite(cfg.heightPx)) {
    patch.heightPx = clampResizePxValue(cfg.heightPx, 1200)
  }
  if (typeof cfg.lockAspect === 'boolean') patch.lockAspect = cfg.lockAspect
  if (typeof cfg.borderPx === 'number' && Number.isFinite(cfg.borderPx)) patch.borderPx = cfg.borderPx
  if (typeof cfg.borderRadius === 'number' && Number.isFinite(cfg.borderRadius)) patch.borderRadius = cfg.borderRadius
  if (typeof cfg.background === 'string' && cfg.background) patch.background = cfg.background
  if (typeof cfg.shadow === 'boolean') patch.shadow = cfg.shadow
  if (!hasPresetBgRemoval && typeof cfg.removeSolidBackdrop === 'boolean') {
    patch.removeSolidBackdrop = cfg.removeSolidBackdrop
  }

  return patch
}

export interface ExpectedSheetGridLayout {
  sheetWidthPx: number
  sheetHeightPx: number
  columns: number
  rows: number
  count: number
  marginPx: number
  gapPx: number
  tightFit: boolean
}

function solveGridForCandidates(
  photoW: number,
  photoH: number,
  candidates: ReadonlyArray<{ w: number; h: number }>,
  marginPx: number,
  gapPx: number,
  tightFit: boolean,
): ExpectedSheetGridLayout {
  let best: ExpectedSheetGridLayout = {
    sheetWidthPx: candidates[0].w,
    sheetHeightPx: candidates[0].h,
    columns: 1,
    rows: 1,
    count: 1,
    marginPx,
    gapPx,
    tightFit,
  }
  for (const c of candidates) {
    const columns = Math.max(1, Math.floor((c.w - marginPx * 2 + gapPx) / (photoW + gapPx)))
    const rows = Math.max(1, Math.floor((c.h - marginPx * 2 + gapPx) / (photoH + gapPx)))
    const count = columns * rows
    if (count > best.count) {
      best = {
        sheetWidthPx: c.w,
        sheetHeightPx: c.h,
        columns,
        rows,
        count,
        marginPx,
        gapPx,
        tightFit,
      }
    }
  }
  return best
}

/**
 * Mirrors src/tools/idPhotoPrintSheet.ts grid math so SSR previews, fallback engines,
 * and live compliance badges report identical 4R/A4 photo counts and tightFit states.
 */
export function computeExpectedSheetLayout(
  photoWidthPx: number,
  photoHeightPx: number,
  paper: WorkspaceIdPhotoSheetPaper,
  layoutMode: WorkspaceIdPhotoSheetLayoutMode = 'auto',
): ExpectedSheetGridLayout {
  const pw = Math.max(1, Math.round(photoWidthPx))
  const ph = Math.max(1, Math.round(photoHeightPx))

  if (paper === 'a4') {
    return solveGridForCandidates(pw, ph, [{ w: 2480, h: 3508 }], 90, 36, false)
  }

  const candidates = [
    { w: 1800, h: 1200 },
    { w: 1200, h: 1800 },
  ] as const
  const safe = solveGridForCandidates(pw, ph, candidates, 48, 28, false)
  const tight = solveGridForCandidates(pw, ph, candidates, 0, 0, true)

  if (layoutMode === 'tight') return tight
  if (layoutMode === 'safe-margin') return safe
  if (tight.count > safe.count && pw >= 550 && ph >= 550) return tight
  return safe
}
