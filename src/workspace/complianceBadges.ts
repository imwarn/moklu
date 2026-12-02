/**
 * [INPUT]: depends on formatBytes from ./canvasUtils, getWorkspaceStrings from ./i18n, computeExpectedSheetLayout from ./presetDraftMerge, and workspace types from ./types
 * [OUTPUT]: exports ComplianceBadgeStatus, ComplianceBadgeItem, buildCompressComplianceBadges, buildIdPhotoComplianceBadges, and buildDiscordEmojiComplianceBadges for live spec compliance checks across all 6 long-tail landing profiles
 * [POS]: pure non-component compliance evaluation logic paired with src/workspace/ComplianceBadgeBar.tsx so Fast Refresh stays clean
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { formatBytes } from './canvasUtils'
import { getWorkspaceStrings } from './i18n'
import { computeExpectedSheetLayout } from './presetDraftMerge'
import type {
  WorkspaceBlobOutput,
  WorkspaceCompressItem,
  WorkspaceIdPhotoFormat,
  WorkspaceIdPhotoRenderOutput,
  WorkspaceIdPhotoSheetLayoutMode,
  WorkspaceIdPhotoSheetOutput,
  WorkspaceIdPhotoSheetPaper,
  WorkspaceImageFormat,
  WorkspaceLocale,
  WorkspaceTransformOptions,
} from './types'

export type ComplianceBadgeStatus = 'pass' | 'warn' | 'info'

export interface ComplianceBadgeItem {
  id: string
  label: string
  status: ComplianceBadgeStatus
}

export interface CompressComplianceInput {
  profile: 'target-50kb' | 'target-100kb'
  locale: WorkspaceLocale
  compressMode: 'quality' | 'target-kb'
  targetKb: number
  format: WorkspaceImageFormat
  results: readonly WorkspaceCompressItem[]
}

export function buildCompressComplianceBadges({
  profile,
  locale,
  compressMode,
  targetKb,
  format,
  results,
}: CompressComplianceInput): { title: string; badges: ComplianceBadgeItem[] } {
  const c = getWorkspaceStrings(locale).compliance
  const limitKb = profile === 'target-50kb' ? 50 : 100
  const limitBytes = limitKb * 1024
  const title = profile === 'target-50kb' ? c.target50kbTitle : c.target100kbTitle

  if (results.length === 0) {
    const targetSettingMet = compressMode === 'target-kb' && targetKb <= limitKb
    const formatMet = format === 'image/jpeg' || format === 'image/webp'
    return {
      title,
      badges: [
        {
          id: 'size-limit',
          label: `${c.targetPrefix}: <=${limitKb}KB`,
          status: targetSettingMet ? 'pass' : 'warn',
        },
        {
          id: 'format',
          label: c.jpegWebp,
          status: formatMet ? 'pass' : 'warn',
        },
        {
          id: 'batch',
          label: c.batchReady,
          status: 'pass',
        },
        {
          id: 'local',
          label: c.browserLocal,
          status: 'pass',
        },
      ],
    }
  }

  const maxOutputBytes = Math.max(...results.map((item) => item.outputBytes))
  const allUnderCap = maxOutputBytes <= limitBytes
  const allLossyWebFormat = results.every((item) => item.mimeType === 'image/jpeg' || item.mimeType === 'image/webp')

  return {
    title,
    badges: [
      {
        id: 'size-limit',
        label: allUnderCap
          ? `${c.actualPrefix}: ${formatBytes(maxOutputBytes)} / <=${limitKb}KB`
          : `${c.actualPrefix}: ${formatBytes(maxOutputBytes)} (>${limitKb}KB)`,
        status: allUnderCap ? 'pass' : 'warn',
      },
      {
        id: 'format',
        label: c.jpegWebp,
        status: allLossyWebFormat ? 'pass' : 'warn',
      },
      {
        id: 'no-watermark',
        label: c.noWatermark,
        status: 'pass',
      },
      {
        id: 'local',
        label: c.browserLocal,
        status: 'pass',
      },
    ],
  }
}

export interface IdPhotoComplianceInput {
  profile: 'ds-160' | 'dv-lottery' | 'print-sheet-4x6'
  locale: WorkspaceLocale
  targetWidthPx: number
  targetHeightPx: number
  targetSizeKb: number
  background: string
  effectiveFormat: WorkspaceIdPhotoFormat
  renderedPhoto: WorkspaceIdPhotoRenderOutput | null
  sheetPaper: WorkspaceIdPhotoSheetPaper
  sheetLayoutMode: WorkspaceIdPhotoSheetLayoutMode
  sheetOutput: WorkspaceIdPhotoSheetOutput | null
}

export function buildIdPhotoComplianceBadges({
  profile,
  locale,
  targetWidthPx,
  targetHeightPx,
  targetSizeKb,
  background,
  effectiveFormat,
  renderedPhoto,
  sheetPaper,
  sheetLayoutMode,
  sheetOutput,
}: IdPhotoComplianceInput): { title: string; badges: ComplianceBadgeItem[] } {
  const c = getWorkspaceStrings(locale).compliance

  if (profile === 'print-sheet-4x6') {
    const is4r = sheetPaper === '4r-6inch'
    const expected = computeExpectedSheetLayout(targetWidthPx, targetHeightPx, sheetPaper, sheetLayoutMode)
    const count = sheetOutput?.count ?? expected.count
    const sheetW = sheetOutput?.width ?? expected.sheetWidthPx
    const sheetH = sheetOutput?.height ?? expected.sheetHeightPx
    const isUs2x2 = targetWidthPx === 600 && targetHeightPx === 600
    const countLabel = isUs2x2
      ? `${count}× (2×2")`
      : `${count}× ${c.photosPerSheet}`

    return {
      title: c.printSheetTitle,
      badges: [
        {
          id: 'paper-dpi',
          label: is4r
            ? `4×6" @ 300DPI (${sheetW}×${sheetH}px)`
            : `A4 @ 300DPI (${sheetW}×${sheetH}px)`,
          status: is4r ? 'pass' : 'info',
        },
        {
          id: 'sheet-count',
          label: countLabel,
          status: 'pass',
        },
        {
          id: 'print-ready',
          label: c.printReady,
          status: 'pass',
        },
      ],
    }
  }

  const title = profile === 'ds-160' ? c.ds160Title : c.dvLotteryTitle
  const dimMet = targetWidthPx === 600 && targetHeightPx === 600
  const bgMet = background.trim().toUpperCase() === '#FFFFFF'
  const formatMet = effectiveFormat === 'image/jpeg'

  const maxBytes = 240 * 1024
  let sizeMet: boolean
  let sizeLabel: string
  if (renderedPhoto) {
    sizeMet = renderedPhoto.sizeBytes <= maxBytes
    sizeLabel = sizeMet
      ? `${formatBytes(renderedPhoto.sizeBytes)} / <=240KB`
      : `${formatBytes(renderedPhoto.sizeBytes)} (>240KB)`
  } else {
    sizeMet = targetSizeKb > 0 && targetSizeKb <= 240
    sizeLabel = sizeMet ? '<=240KB' : targetSizeKb > 240 ? `${targetSizeKb}KB (>240KB)` : '<=240KB'
  }

  return {
    title,
    badges: [
      {
        id: 'dimensions',
        label: dimMet ? '600×600px' : `${targetWidthPx}×${targetHeightPx}px (600×600px)`,
        status: dimMet ? 'pass' : 'warn',
      },
      {
        id: 'size-limit',
        label: sizeLabel,
        status: sizeMet ? 'pass' : 'warn',
      },
      {
        id: 'background',
        label: c.pureWhiteBg,
        status: bgMet ? 'pass' : 'warn',
      },
      {
        id: 'format',
        label: c.jpegFormat,
        status: formatMet ? 'pass' : 'warn',
      },
    ],
  }
}

export interface DiscordEmojiComplianceInput {
  locale: WorkspaceLocale
  mode: WorkspaceTransformOptions['mode']
  resizeBy: 'pixels' | 'scale'
  widthPx: number
  heightPx: number
  background: string
  currentOutput: WorkspaceBlobOutput | null
}

export function buildDiscordEmojiComplianceBadges({
  locale,
  mode,
  resizeBy,
  widthPx,
  heightPx,
  background,
  currentOutput,
}: DiscordEmojiComplianceInput): { title: string; badges: ComplianceBadgeItem[] } {
  const c = getWorkspaceStrings(locale).compliance
  const maxBytes = 256 * 1024

  let dimMet: boolean
  let dimLabel: string
  if (currentOutput) {
    dimMet = currentOutput.width <= 128 && currentOutput.height <= 128
    dimLabel = dimMet
      ? `${currentOutput.width}×${currentOutput.height}px (<=128px)`
      : `${currentOutput.width}×${currentOutput.height}px (>128px)`
  } else if (mode === 'resize' && resizeBy === 'pixels') {
    dimMet = widthPx <= 128 && heightPx <= 128
    dimLabel = dimMet ? '<=128×128px' : `${widthPx}×${heightPx}px (>128px)`
  } else {
    dimMet = false
    dimLabel = '<=128×128px'
  }

  const transparentMet = mode !== 'pad' || background.trim().toLowerCase() === 'transparent'

  let sizeMet = true
  let sizeLabel = '<256KB'
  if (currentOutput) {
    sizeMet = currentOutput.sizeBytes < maxBytes
    sizeLabel = sizeMet
      ? `${formatBytes(currentOutput.sizeBytes)} / <256KB`
      : `${formatBytes(currentOutput.sizeBytes)} (>=256KB)`
  }

  return {
    title: c.discordTitle,
    badges: [
      {
        id: 'dimensions',
        label: dimLabel,
        status: dimMet ? 'pass' : 'warn',
      },
      {
        id: 'transparent-png',
        label: c.transparentPng,
        status: transparentMet ? 'pass' : 'warn',
      },
      {
        id: 'size-limit',
        label: sizeLabel,
        status: sizeMet ? 'pass' : 'warn',
      },
    ],
  }
}
