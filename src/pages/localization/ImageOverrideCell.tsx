/**
 * [INPUT]: depends on react (useEffect, useState, CSSProperties), react-dom createPortal, effectiveLocalizationMode from @/utils/locale, useStudioLocale from @/i18n, LayerTypeIcon and XIcon from @/components/ui/StudioIcons, LocalizableRow from ./types, and getFileLabel/resolveLocalizationImage from ./helpers
 * [OUTPUT]: exports ImageOverrideCell localized screenshot/image cell editor with safe resolution, 64x64 checkerboard thumbnail well, click-to-preview Lightbox, and non-broken missing-asset recovery across EN/ZH/JA/KO
 * [POS]: image override cell component inside SlideGroupSection within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { effectiveLocalizationMode } from '@/utils/locale'
import { useStudioLocale } from '@/i18n'
import { LayerTypeIcon, XIcon } from '@/components/ui/StudioIcons'
import type { LocalizableRow } from './types'
import { getFileLabel, resolveLocalizationImage } from './helpers'

export interface ImageOverrideCellProps {
  row: LocalizableRow
  locale: string
  defaultLocale: string
  activeLocale: string
  getAsset: (key: string) => string | undefined
  onUpload: () => void
  onClear: () => void
}

const CHECKERBOARD_STYLE: CSSProperties = {
  backgroundColor: 'var(--color-surface)',
  backgroundImage:
    'linear-gradient(45deg, color-mix(in srgb, var(--color-ink) 6%, transparent) 25%, transparent 25%), ' +
    'linear-gradient(-45deg, color-mix(in srgb, var(--color-ink) 6%, transparent) 25%, transparent 25%), ' +
    'linear-gradient(45deg, transparent 75%, color-mix(in srgb, var(--color-ink) 6%, transparent) 75%), ' +
    'linear-gradient(-45deg, transparent 75%, color-mix(in srgb, var(--color-ink) 6%, transparent) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
}

export function ImageOverrideCell({
  row,
  locale,
  defaultLocale,
  activeLocale,
  getAsset,
  onUpload,
  onClear,
}: ImageOverrideCellProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const fileLabels = { noImage: tl.noImage, embeddedImage: tl.embeddedImage }
  const isDefaultLocale = locale === defaultLocale
  const isActiveColumn = locale === activeLocale
  const mode = effectiveLocalizationMode(row.layer)
  const isSkipped = mode === 'skip'

  const resolved = resolveLocalizationImage(row, locale, defaultLocale, getAsset)
  const previewSrc = resolved.src
  const rawRef = resolved.ref
  const fileLabel = getFileLabel(rawRef, fileLabels)

  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [loadedDims, setLoadedDims] = useState<{ src: string; width: number; height: number } | null>(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const imgError = Boolean(previewSrc && failedSrc === previewSrc)
  const hasValidImage = Boolean(previewSrc && !imgError)
  const isMissing = resolved.isMissingAsset || imgError
  const dims = loadedDims && loadedDims.src === previewSrc ? loadedDims : null
  const showLightbox = lightboxOpen && hasValidImage

  useEffect(() => {
    if (!showLightbox) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showLightbox])

  if (!isDefaultLocale && isSkipped) {
    return (
      <div className="flex min-h-[88px] h-full items-center justify-center rounded-xl border border-dashed border-danger/30 bg-danger/10 px-4 py-3">
        <span className="text-xs text-danger">{tl.skippedCell}</span>
      </div>
    )
  }

  // ── Loaded / valid image state ─────────────────────────────────────────────
  if (hasValidImage && previewSrc) {
    const cardTone = isDefaultLocale
      ? isActiveColumn
        ? 'border-accent/45 bg-panel'
        : 'border-border-subtle bg-panel-subtle/60'
      : isActiveColumn
        ? 'border-accent/60 bg-panel'
        : 'border-border bg-panel'

    return (
      <>
        <div className={`flex min-h-[88px] h-full flex-col justify-center rounded-xl border px-3.5 py-3 transition-colors ${cardTone}`}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title={tl.previewImageTitle}
              aria-label={`${tl.previewImageTitle}: ${fileLabel}`}
              className="group relative h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-border-subtle transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              style={CHECKERBOARD_STYLE}
            >
              <img
                src={previewSrc}
                alt={isDefaultLocale ? tl.baseImageAlt : `${row.layerName} ${locale}`}
                className="h-full w-full object-contain p-0.5 transition-transform duration-150 group-hover:scale-[1.03]"
                onLoad={(event) => {
                  const img = event.currentTarget
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setLoadedDims({ src: previewSrc, width: img.naturalWidth, height: img.naturalHeight })
                  }
                }}
                onError={() => setFailedSrc(previewSrc)}
              />
            </button>

            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-ink" title={rawRef}>
                {fileLabel}
              </div>
              {dims && (
                <div className="mt-0.5 font-mono text-[10px] text-muted">
                  {dims.width} × {dims.height}
                </div>
              )}
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onUpload}
                    className="whitespace-nowrap text-[11px] font-medium text-accent-text transition hover:text-ink"
                  >
                    {tl.change}
                  </button>
                  {!isDefaultLocale && (
                    <button
                      type="button"
                      onClick={onClear}
                      className="whitespace-nowrap text-[11px] font-medium text-muted transition hover:text-danger"
                    >
                      {tl.clearCell}
                    </button>
                  )}
                </div>
                {isDefaultLocale && (
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-border-subtle bg-panel-subtle px-1.5 py-0.5 text-[10px] text-muted">
                    {tl.baseImage}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {showLightbox && typeof document !== 'undefined' && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fileLabel}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-8"
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="relative flex max-h-[90vh] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-border bg-panel shadow-[var(--shadow-popover)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 border-b border-border-subtle px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="truncate text-sm font-medium text-ink" title={rawRef}>
                    {fileLabel}
                  </span>
                  {dims && (
                    <span className="shrink-0 rounded-md border border-border-subtle bg-panel-subtle px-1.5 py-0.5 font-mono text-[11px] text-muted">
                      {dims.width} × {dims.height}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxOpen(false)
                      onUpload()
                    }}
                    className="whitespace-nowrap rounded-lg border border-border bg-panel-subtle px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent/50 hover:bg-accent-soft hover:text-accent-text"
                  >
                    {tl.change}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    aria-label={t.common.close}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-panel-subtle text-ink-secondary transition hover:border-border-strong hover:text-ink"
                  >
                    <XIcon size={15} />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-center p-4" style={CHECKERBOARD_STYLE}>
                <img
                  src={previewSrc}
                  alt={fileLabel}
                  className="max-h-[75vh] max-w-[85vw] rounded-lg object-contain"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
      </>
    )
  }

  // ── Missing / broken asset state (never renders a broken <img>) ────────────
  if (isMissing) {
    return (
      <div
        className={`flex min-h-[88px] h-full flex-col justify-center rounded-xl border px-3.5 py-3 transition-colors ${
          isActiveColumn ? 'border-warning/55 bg-panel' : 'border-warning/35 bg-panel-subtle/60'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface text-muted"
            aria-hidden="true"
          >
            <LayerTypeIcon type={row.layerType} size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-ink" title={rawRef}>
              {fileLabel}
            </div>
            <div className="mt-0.5 text-[11px] text-warning">{tl.assetUnavailable}</div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onUpload}
                  className="whitespace-nowrap rounded-full border border-border-strong bg-panel px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-accent/50 hover:bg-accent-soft hover:text-accent-text"
                >
                  {tl.reupload}
                </button>
                {!isDefaultLocale && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="whitespace-nowrap text-[11px] font-medium text-muted transition hover:text-danger"
                  >
                    {tl.clearCell}
                  </button>
                )}
              </div>
              {isDefaultLocale && (
                <span className="shrink-0 whitespace-nowrap text-[10px] text-muted">{tl.baseImage}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Empty slot (no image assigned yet) ─────────────────────────────────────
  return (
    <div
      className={`flex min-h-[88px] h-full flex-col justify-center rounded-xl border border-dashed px-3.5 py-3 transition-colors ${
        isActiveColumn ? 'border-accent/45 bg-panel' : 'border-border bg-panel-subtle/60'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onUpload}
          aria-label={tl.upload}
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface text-muted transition hover:border-accent/50 hover:text-accent-text"
        >
          <LayerTypeIcon type={row.layerType} size={18} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={onUpload}
            className="whitespace-nowrap rounded-lg border border-border-strong bg-panel px-2.5 py-1 text-xs font-medium text-ink transition hover:border-accent/50 hover:bg-accent-soft hover:text-accent-text"
          >
            {tl.upload}
          </button>
          {isDefaultLocale ? (
            <span className="text-[11px] text-muted">{tl.baseImage}</span>
          ) : (
            <span className="text-[11px] text-warning">{tl.missingBadge}</span>
          )}
        </div>
      </div>
    </div>
  )
}
