/**
 * [INPUT]: depends on react (ReactNode), clampBatchIndex and stepBatchIndex from ../batchHelpers, formatBytes from ../canvasUtils, getWorkspaceStrings from ../i18n, getWorkspaceThemeTokens from ../themeTokens, UI primitives from ../uiPrimitives, and workspace types from ../types
 * [OUTPUT]: exports ResizePreviewStage and ResizePreviewStageProps rendering the live transform preview, optional compliance badge bar, multi-image filmstrip switcher, inline annotate trigger, DropZone, and localized trust microcopy
 * [POS]: modular preview stage subcomponent extracted from src/workspace/tools/ResizeQuickTool.tsx to keep both files crisp and well under 600 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { ReactNode } from 'react'
import { clampBatchIndex, stepBatchIndex } from '../batchHelpers'
import { formatBytes } from '../canvasUtils'
import { getWorkspaceStrings } from '../i18n'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { WorkspaceBlobOutput, WorkspaceLocale, WorkspaceTheme } from '../types'
import { DropZone, PreviewBusyOverlay } from '../uiPrimitives'

export interface ResizePreviewStageProps {
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  outputs: readonly WorkspaceBlobOutput[]
  selectedIndex: number
  hasSourceImages: boolean
  busy?: boolean
  decodingLabel?: string | null
  complianceBar?: ReactNode
  onSelectIndex: (index: number) => void
  onDownloadAt: (index: number) => void
  onRemoveAt: (index: number) => void
  onClearAll: () => void
  onLoadDemo: () => void
  onFiles: (files: File[]) => void
  onAnnotateCurrent?: () => void
}

export function ResizePreviewStage({
  theme,
  locale,
  outputs,
  selectedIndex,
  hasSourceImages,
  busy = false,
  decodingLabel = null,
  complianceBar,
  onSelectIndex,
  onDownloadAt,
  onRemoveAt,
  onClearAll,
  onLoadDemo,
  onFiles,
  onAnnotateCurrent,
}: ResizePreviewStageProps) {
  const s = getWorkspaceStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const safeIndex = clampBatchIndex(selectedIndex, outputs.length)
  const current = outputs[safeIndex] ?? null

  return (
    <div className={`rounded-2xl border p-4 ${tokens.stage}`}>
      {complianceBar && <div className="mb-3">{complianceBar}</div>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-semibold uppercase tracking-wider ${tokens.textMuted}`}>
            {s.common.preview}
          </span>
          {current && (
            <span
              data-testid="resize-preview-meta"
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${tokens.card} ${tokens.textSubtle}`}
            >
              {outputs.length > 1 ? `${safeIndex + 1}/${outputs.length} · ` : ''}
              {current.width} × {current.height} · {formatBytes(current.sizeBytes)}
            </span>
          )}
          {outputs.length > 1 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                data-testid="resize-prev-btn"
                aria-label={s.common.previousImage}
                onClick={() => onSelectIndex(stepBatchIndex(safeIndex, -1, outputs.length))}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-sm font-bold transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
              >
                ‹
              </button>
              <button
                type="button"
                data-testid="resize-next-btn"
                aria-label={s.common.nextImage}
                onClick={() => onSelectIndex(stepBatchIndex(safeIndex, 1, outputs.length))}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-sm font-bold transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
              >
                ›
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasSourceImages && onAnnotateCurrent && (
            <button
              type="button"
              data-testid="resize-annotate-btn"
              onClick={onAnnotateCurrent}
              className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${tokens.buttonSecondary}`}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M11 2.8a1.5 1.5 0 0 1 2.1 2.1l-6.2 6.2-2.7.7.7-2.7L11 2.8Z" strokeLinejoin="round" />
              </svg>
              <span>{s.annotate.inlineButton}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLoadDemo}
            className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${tokens.buttonSecondary}`}
          >
            {s.common.tryDemo}
          </button>
          {hasSourceImages && (
            <button
              type="button"
              onClick={onClearAll}
              className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium ${tokens.focusRing} ${tokens.textMuted} hover:text-danger`}
            >
              {s.common.clearAll}
            </button>
          )}
        </div>
      </div>

      <div
        aria-busy={busy}
        className={`relative flex min-h-[240px] flex-col items-center justify-center overflow-hidden rounded-xl border p-4 ${tokens.cardMuted}`}
      >
        {busy && <PreviewBusyOverlay theme={theme} label={s.common.processing} />}
        {current ? (
          <>
            <img
              data-testid="resize-preview-image"
              src={current.dataUrl}
              alt={current.filename}
              className="max-h-[300px] max-w-full rounded-lg object-contain shadow-sm"
            />
            <p className={`mt-2 max-w-full truncate text-[11px] font-medium ${tokens.textSubtle}`}>
              {current.filename}
            </p>
          </>
        ) : (
          <p className={`text-xs ${tokens.textSubtle}`}>{s.common.emptyPreview}</p>
        )}
      </div>

      {outputs.length > 0 && (
        <div className="mt-3" data-testid="resize-thumbnail-strip" aria-label={s.resize.batchStripLabel}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className={`font-semibold ${tokens.textMuted}`}>
              {outputs.length} {s.resize.batchReady}
            </span>
          </div>
          <ul className="flex gap-2 overflow-x-auto pb-1">
            {outputs.map((item, idx) => {
              const selected = idx === safeIndex
              return (
                <li
                  key={`${item.filename}-${idx}`}
                  data-testid={`resize-thumb-${idx}`}
                  className={`flex w-[148px] shrink-0 flex-col rounded-xl border p-1.5 transition-[border-color,box-shadow] ${
                    selected ? `${tokens.accentRing} ${tokens.card}` : tokens.card
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`resize-thumb-select-${idx}`}
                    aria-pressed={selected}
                    onClick={() => onSelectIndex(idx)}
                    className={`group flex flex-col rounded-lg text-left ${tokens.focusRing}`}
                  >
                    <div className="relative overflow-hidden rounded-lg bg-black/5">
                      <img src={item.dataUrl} alt={item.filename} className="h-16 w-full object-cover" />
                      <span className="absolute left-1 top-1 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                        #{idx + 1}
                      </span>
                    </div>
                    <span className={`mt-1.5 truncate text-[11px] font-semibold ${tokens.text}`}>{item.filename}</span>
                    <span className={`text-[10px] tabular-nums ${tokens.textSubtle}`}>
                      {item.width}×{item.height}
                    </span>
                  </button>
                  <div className="mt-1.5 flex items-center justify-end gap-1 border-t pt-1.5 border-current/10">
                    <button
                      type="button"
                      data-testid={`resize-thumb-download-${idx}`}
                      title={s.common.downloadSingle}
                      aria-label={`${s.common.downloadSingle}: ${item.filename}`}
                      onClick={() => onDownloadAt(idx)}
                      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-xs font-semibold ${tokens.focusRing} ${tokens.pillIdle}`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      data-testid={`resize-thumb-remove-${idx}`}
                      title={s.common.remove}
                      aria-label={`${s.common.remove}: ${item.filename}`}
                      onClick={() => onRemoveAt(idx)}
                      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-xs font-semibold ${tokens.focusRing} ${tokens.dangerGhost}`}
                    >
                      ×
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="mt-3">
        <DropZone
          theme={theme}
          compact
          multiple
          title={s.common.dropMultipleTitle}
          hint={s.common.dropHint}
          buttonLabel={s.common.chooseFiles}
          invalidFileMessage={s.common.invalidFileError}
          decodingLabel={decodingLabel}
          onFiles={onFiles}
        />
        <p data-testid="resize-trust-microcopy" className={`mt-2 text-center text-[11px] ${tokens.textSubtle}`}>
          {s.common.localTrustMicrocopy}
        </p>
      </div>
    </div>
  )
}
