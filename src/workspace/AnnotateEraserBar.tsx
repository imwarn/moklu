/**
 * [INPUT]: depends on react, ResolvedInpaintMode from @/tools/inpaintEngine, LocalModelProgressEvent from @/tools/localModelManager, formatBytes from ./canvasUtils, getWorkspaceStrings from ./i18n, getWorkspaceThemeTokens from ./themeTokens, and WorkspaceLocale/WorkspaceTheme from ./types
 * [OUTPUT]: exports AnnotateEraserBar and AnnotateEraserBarProps rendering the 0MB Instant vs Opt-In LaMa AI engine selector, explicit user-consented download progress & cancel controls, and offline cache eviction button
 * [POS]: magic-eraser engine control surface in src/workspace; embedded in AnnotateQuickTool (inspector card) and AnnotateModal (compact pill bar)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { ResolvedInpaintMode } from '@/tools/inpaintEngine'
import type { LocalModelProgressEvent } from '@/tools/localModelManager'
import { formatBytes } from './canvasUtils'
import { getWorkspaceStrings } from './i18n'
import { getWorkspaceThemeTokens } from './themeTokens'
import type { WorkspaceLocale, WorkspaceTheme } from './types'

export interface AnnotateEraserBarProps {
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  variant?: 'inspector' | 'compact'
  engineMode: ResolvedInpaintMode
  aiCached: boolean
  downloadingAi: boolean
  downloadProgress: LocalModelProgressEvent | null
  aiNotice: string | null
  isInpainting?: boolean
  onSelectFast: () => void
  onSelectOrDownloadAi: () => void
  onCancelDownload: () => void
  onClearAiCache: () => void
}

export function AnnotateEraserBar({
  theme,
  locale,
  variant = 'inspector',
  engineMode,
  aiCached,
  downloadingAi,
  downloadProgress,
  aiNotice,
  isInpainting = false,
  onSelectFast,
  onSelectOrDownloadAi,
  onCancelDownload,
  onClearAiCache,
}: AnnotateEraserBarProps) {
  const s = getWorkspaceStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)

  const fastActive = engineMode === 'pull-push' || !aiCached
  const aiActive = engineMode === 'lama' && aiCached
  const percent = downloadProgress ? Math.max(1, Math.min(100, Math.round(downloadProgress.progress * 100))) : 0

  if (variant === 'compact') {
    return (
      <div
        data-testid="annotate-eraser-bar"
        className={`flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border px-3 py-1.5 text-[11px] ${tokens.cardMuted}`}
      >
        <span className={`font-semibold ${tokens.text}`}>{s.annotate.eraseEngineLabel}:</span>
        <div role="group" aria-label={s.annotate.eraseEngineLabel} className="inline-flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="erase-mode-fast"
            aria-pressed={fastActive}
            onClick={onSelectFast}
            className={`inline-flex min-h-7 items-center rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
              fastActive ? tokens.pillActive : tokens.pillIdle
            }`}
          >
            {s.annotate.eraseModeFast}
          </button>

          {aiCached ? (
            <>
              <button
                type="button"
                data-testid="erase-mode-ai"
                aria-pressed={aiActive}
                onClick={onSelectOrDownloadAi}
                className={`inline-flex min-h-7 items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
                  aiActive ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                <span>{s.annotate.eraseModeAi}</span>
              </button>
              <button
                type="button"
                data-testid="erase-clear-ai-cache"
                onClick={onClearAiCache}
                className={`inline-flex min-h-7 items-center rounded-lg border px-2 py-0.5 text-[10px] font-medium transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
              >
                {s.annotate.eraseClearAiCache}
              </button>
            </>
          ) : downloadingAi ? (
            <div className="inline-flex items-center gap-2">
              <span data-testid="erase-ai-progress" className={`font-mono font-semibold tabular-nums ${tokens.text}`}>
                {s.annotate.eraseDownloadingAi} {percent}%
              </span>
              <button
                type="button"
                data-testid="erase-cancel-ai-download"
                onClick={onCancelDownload}
                className={`inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${tokens.focusRing} ${tokens.dangerGhost}`}
              >
                {s.annotate.eraseCancelDownload}
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="erase-download-ai-btn"
              onClick={onSelectOrDownloadAi}
              className={`inline-flex min-h-7 items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
            >
              <span aria-hidden="true">✦</span>
              <span>{s.annotate.eraseDownloadAi}</span>
            </button>
          )}
        </div>
        {isInpainting && (
          <span className={`font-medium ${tokens.textSubtle}`}>{s.annotate.eraseInpaintingStatus}</span>
        )}
        {aiNotice && (
          <span role="status" data-testid="erase-ai-notice" className={`w-full text-center text-[11px] ${tokens.textSubtle}`}>
            {aiNotice}
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      data-testid="annotate-eraser-bar"
      className={`space-y-2.5 rounded-xl border p-3.5 ${tokens.cardMuted}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold ${tokens.text}`}>{s.annotate.eraseEngineLabel}</span>
          {aiCached && (
            <span
              data-testid="erase-ai-cached-badge"
              className={`inline-flex h-5 items-center rounded-md px-1.5 text-[10px] font-semibold ${tokens.badgePositive}`}
            >
              {s.annotate.eraseAiReadyBadge}
            </span>
          )}
        </div>
        {aiCached && (
          <button
            type="button"
            data-testid="erase-clear-ai-cache"
            onClick={onClearAiCache}
            className={`inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${tokens.focusRing} ${tokens.pillIdle}`}
          >
            {s.annotate.eraseClearAiCache}
          </button>
        )}
      </div>

      <div role="group" aria-label={s.annotate.eraseEngineLabel} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          data-testid="erase-mode-fast"
          aria-pressed={fastActive}
          onClick={onSelectFast}
          className={`flex min-h-9 flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors ${tokens.focusRing} ${
            fastActive ? tokens.pillActive : tokens.pillIdle
          }`}
        >
          <span className="text-xs font-semibold">{s.annotate.eraseModeFast}</span>
        </button>

        {aiCached ? (
          <button
            type="button"
            data-testid="erase-mode-ai"
            aria-pressed={aiActive}
            onClick={onSelectOrDownloadAi}
            className={`flex min-h-9 flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors ${tokens.focusRing} ${
              aiActive ? tokens.pillActive : tokens.pillIdle
            }`}
          >
            <span className="text-xs font-semibold">✦ {s.annotate.eraseModeAi}</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="erase-download-ai-btn"
            disabled={downloadingAi}
            onClick={onSelectOrDownloadAi}
            className={`flex min-h-9 flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-60 ${tokens.focusRing} ${tokens.pillIdle}`}
          >
            <span className="text-xs font-semibold">✦ {s.annotate.eraseDownloadAi}</span>
          </button>
        )}
      </div>

      <p className={`text-[11px] leading-relaxed ${tokens.textSubtle}`}>
        {aiActive ? s.annotate.eraseModeAiDesc : s.annotate.eraseModeFastDesc}
      </p>

      {downloadingAi && (
        <div data-testid="erase-ai-progress" className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className={`font-medium ${tokens.text}`}>
              {s.annotate.eraseDownloadingAi} ({percent}%)
              {downloadProgress && downloadProgress.totalBytes > 0
                ? ` · ${formatBytes(downloadProgress.receivedBytes)} / ${formatBytes(downloadProgress.totalBytes)}`
                : ''}
            </span>
            <button
              type="button"
              data-testid="erase-cancel-ai-download"
              onClick={onCancelDownload}
              className={`inline-flex min-h-6 items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${tokens.focusRing} ${tokens.dangerGhost}`}
            >
              {s.annotate.eraseCancelDownload}
            </button>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-current/10">
            <div
              style={{ width: `${percent}%` }}
              className="h-full rounded-full bg-accent-strong transition-[width] duration-150"
            />
          </div>
        </div>
      )}

      {isInpainting && (
        <p className={`text-[11px] font-medium ${tokens.textMuted}`}>
          {s.annotate.eraseInpaintingStatus}
        </p>
      )}

      {aiNotice && (
        <p role="status" data-testid="erase-ai-notice" className={`text-[11px] leading-relaxed ${tokens.textSubtle}`}>
          {aiNotice}
        </p>
      )}
    </div>
  )
}
