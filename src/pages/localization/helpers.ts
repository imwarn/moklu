/**
 * [INPUT]: depends on react CSSProperties, domain layer/format types, locale/canvasFormats/brandColors/gradients utilities, and LocalizableRow from ./types
 * [OUTPUT]: exports slide background preview, row collection, override completeness, safe image src/asset resolution (isRenderableImageSrc, resolveLocalizationImage), asset key builder, file label formatter, and platform badge helpers
 * [POS]: pure utility module within src/pages/localization supporting localization table components
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { CSSProperties } from 'react'
import type { BackgroundLayer, BrandColor, GroupLayer, Layer, SlideGroup, TextLayer, PhoneLayer, ImageLayer } from '@/types'
import { effectiveLocalizationMode, isLocaleContentComplete } from '@/utils/locale'
import { CANVAS_FORMAT_PRESETS } from '@/utils/canvasFormats'
import type { CanvasFormatId } from '@/types'
import { resolveFill } from '@/utils/brandColors'
import { fillToCss } from '@/utils/gradients'
import type { LocalizableRow } from './types'

export interface SlideBackgroundPreview {
  /** Base surface: background-color and/or background-image (gradient or slide image) + sizing. */
  style: CSSProperties
  /** Tint overlay color drawn above the background image (BackgroundLayer.imageOverlayColor), if any. */
  overlayColor?: string
  overlayOpacity?: number
}

/**
 * Approximates a SlideGroup's real background as CSS, for contrast-checking text
 * previews in the Localization view. Reads BackgroundLayer directly (fill + optional
 * image) — no Konva capture involved. Accents/noise/imageBlur are intentionally skipped
 * (this is a contrast smell-test, not a pixel-perfect preview).
 */
export function getSlideBackgroundPreview(
  slideGroup: SlideGroup,
  brandColors: BrandColor[],
): SlideBackgroundPreview {
  const bgLayer = slideGroup.layers.find((l): l is BackgroundLayer => l.type === 'background')
  if (!bgLayer) return { style: { backgroundColor: '#F5F5F7' } }

  const resolvedFill = resolveFill(bgLayer.fill, brandColors)
  const fillCss = fillToCss(resolvedFill)
  const isSolidFill = typeof resolvedFill === 'string'

  if (bgLayer.imageDataUrl) {
    const fit = bgLayer.imageFit ?? 'cover'
    return {
      style: {
        backgroundColor: isSolidFill ? fillCss : undefined,
        backgroundImage: `url(${bgLayer.imageDataUrl})`,
        backgroundSize: fit === 'fill' ? '100% 100%' : fit,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      },
      overlayColor: (bgLayer.imageOverlayOpacity ?? 0) > 0 ? (bgLayer.imageOverlayColor ?? '#000000') : undefined,
      overlayOpacity: bgLayer.imageOverlayOpacity,
    }
  }

  return {
    style: isSolidFill
      ? { backgroundColor: fillCss }
      : { backgroundImage: fillCss },
  }
}

export function findLayerById(
  layers: Layer[],
  layerId: string,
  containerGroupId: string | null = null,
): { layer: Layer; containerGroupId: string | null } | null {
  for (const layer of layers) {
    if (layer.id === layerId) return { layer, containerGroupId }
    if (layer.type === 'group') {
      const found = findLayerById((layer as GroupLayer).children, layerId, layer.id)
      if (found) return found
    }
  }
  return null
}

export function collectLocalizableRows(
  slideGroup: SlideGroup,
  layers: Layer[],
  depth = 0,
  containerGroupId: string | null = null,
): LocalizableRow[] {
  const rows: LocalizableRow[] = []
  for (const layer of layers) {
    if (layer.type === 'group') {
      rows.push(...collectLocalizableRows(slideGroup, (layer as GroupLayer).children, depth + 1, layer.id))
      continue
    }
    if (layer.type !== 'text' && layer.type !== 'phone' && layer.type !== 'image') continue
    rows.push({
      slideGroupId: slideGroup.id,
      slideGroupName: slideGroup.name,
      layerId: layer.id,
      layerName: layer.name,
      layerType: layer.type,
      depth,
      containerGroupId,
      defaultText: layer.type === 'text' ? (layer as TextLayer).text : undefined,
      defaultImageRef:
        layer.type === 'phone'
          ? (layer as PhoneLayer).screenshotPath ?? (layer as PhoneLayer).screenshotDataUrl
          : layer.type === 'image'
            ? (layer as ImageLayer).src
            : undefined,
      layer: layer as TextLayer | PhoneLayer | ImageLayer,
    })
  }
  // Sort: texts first, then images/phone
  return rows.sort((a, b) => {
    if (a.layerType === 'text' && b.layerType !== 'text') return -1
    if (a.layerType !== 'text' && b.layerType === 'text') return 1
    return 0
  })
}

export function isOverrideComplete(row: LocalizableRow, locale: string, defaultLocale: string): boolean {
  if (locale === defaultLocale) return true
  if (effectiveLocalizationMode(row.layer) === 'skip') return true // skipped = not counted
  return isLocaleContentComplete(row.layer, row.layer.localeContent?.[locale])
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read file'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Build a locale-namespaced asset key.
 * Format: `locale::{locale}::{slideGroupId}::{layerId}::{fileName}`
 * Uses `::` as separator so it never collides with nanoid chars or file names.
 */
export function buildLocaleAssetKey(locale: string, slideGroupId: string, layerId: string, fileName: string): string {
  return `locale::${locale}::${slideGroupId}::${layerId}::${fileName}`
}

export function truncate(value: string, length = 120): string {
  if (value.length <= length) return value
  return `${value.slice(0, length - 1)}…`
}

export interface ResolvedLocalizationImage {
  /** First non-empty raw asset key or image reference (for display label & tooltip). */
  ref?: string
  /** Browser-renderable image URL/data URL resolved via asset store or direct safe src. */
  src?: string
  /** True when a reference exists on the layer/override but no renderable image can be resolved. */
  isMissingAsset: boolean
}

const NANOID_PREFIX_RE = /^([A-Za-z0-9_-]{10})-(.+)$/
const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|avif|svg|heic|heif|bmp)$/i
const HANDOFF_REDACT_RE = /^handoff-redact-[A-Za-z0-9_-]{6,16}-(.+)$/
const HANDOFF_SLUG_RE = /^handoff-[A-Za-z0-9_-]{10}-(.+)$/

/**
 * Returns true only for strings a browser <img> element can safely load directly.
 * Rejects bare AssetStore keys (e.g. `7HL6VqF1hH-shot.png`, `handoff-...`, `locale::...`, `assets/...`).
 */
export function isRenderableImageSrc(value?: string): boolean {
  if (!value || typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return false
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  )
}

/**
 * Resolves both the display reference and safe renderable <img> src for a phone or image row.
 * Falls back from missing AssetStore keys to inline `screenshotDataUrl` so default screenshots
 * are never lost when IDB hasn't hydrated or lacks an entry for `screenshotPath`.
 */
export function resolveLocalizationImage(
  row: LocalizableRow,
  locale: string,
  defaultLocale: string,
  getAsset: (key: string) => string | undefined,
): ResolvedLocalizationImage {
  const isDefaultLocale = locale === defaultLocale
  const defaultOverride = row.layer.localeContent?.[defaultLocale]
  const override = row.layer.localeContent?.[locale]

  let rawCandidates: Array<string | undefined> = []
  if (isDefaultLocale) {
    if (row.layerType === 'phone') {
      const phone = row.layer as PhoneLayer
      rawCandidates = [
        phone.screenshotPath,
        defaultOverride?.screenshotPath,
        phone.screenshotDataUrl,
        defaultOverride?.screenshotDataUrl,
      ]
    } else if (row.layerType === 'image') {
      const img = row.layer as ImageLayer
      rawCandidates = [img.src, defaultOverride?.src]
    }
  } else if (row.layerType === 'phone') {
    rawCandidates = [override?.screenshotPath, override?.screenshotDataUrl]
  } else if (row.layerType === 'image') {
    rawCandidates = [override?.src]
  }

  const candidates = rawCandidates.filter(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
  )
  const ref = candidates[0]

  for (const candidate of candidates) {
    const fromStore = getAsset(candidate)
    if (isRenderableImageSrc(fromStore)) {
      return { ref, src: fromStore, isMissingAsset: false }
    }
    if (isRenderableImageSrc(candidate)) {
      return { ref, src: candidate, isMissingAsset: false }
    }
  }

  return {
    ref,
    src: undefined,
    isMissingAsset: Boolean(ref),
  }
}

function stripGeneratedKeyPrefix(filename: string): string {
  const redactMatch = HANDOFF_REDACT_RE.exec(filename)
  if (redactMatch?.[1]) return redactMatch[1]

  const handoffMatch = HANDOFF_SLUG_RE.exec(filename)
  if (handoffMatch?.[1]) return handoffMatch[1]

  const nanoidMatch = NANOID_PREFIX_RE.exec(filename)
  if (nanoidMatch && /[A-Z0-9_]/.test(nanoidMatch[1]) && IMAGE_EXT_RE.test(nanoidMatch[2])) {
    return nanoidMatch[2]
  }

  return filename
}

export function getFileLabel(
  value?: string,
  labels?: { noImage?: string; embeddedImage?: string },
): string {
  if (!value) return labels?.noImage ?? 'No image'
  if (value.startsWith('data:')) return labels?.embeddedImage ?? 'Embedded image'
  // Locale-namespaced asset keys: `locale::{locale}::{slideGroupId}::{layerId}::{fileName}`
  if (value.startsWith('locale::')) {
    const parts = value.split('::')
    // parts[0]='locale', [1]=locale, [2]=slideGroupId, [3]=layerId, [4]=fileName
    const extracted = parts[4] || value
    return stripGeneratedKeyPrefix(extracted)
  }
  // Plain path: take the last segment after '/'
  const slashParts = value.split('/')
  const basename = slashParts[slashParts.length - 1] || value
  return stripGeneratedKeyPrefix(basename)
}

export function getPlatformBadge(
  ownerFormat?: CanvasFormatId,
): { label: string; platform: 'ios' | 'android'; color: string } | null {
  if (!ownerFormat) return null
  const preset = CANVAS_FORMAT_PRESETS.find((f) => f.id === ownerFormat)
  if (!preset) return null
  const isIos = ownerFormat === 'iphone-69' || ownerFormat === 'ipad-13'
  return {
    label: preset.label,
    platform: isIos ? 'ios' : 'android',
    color: isIos ? '#0369a1' : '#3f6212',
  }
}
