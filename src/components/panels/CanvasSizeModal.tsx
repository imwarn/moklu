/**
 * [INPUT]: depends on react, SlideGroup type, useEditorStore, ModalShell from @/components/ui/ModalShell, canvasResize helpers, and useStudioLocale from @/i18n
 * [OUTPUT]: exports CanvasSizeModal non-destructive artboard resize dialog backed by ModalShell (body portal, Escape dismissal, focus trap) localized across EN/ZH/JA/KO
 * [POS]: canvas dimension modal launched from Studio Toolbar inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState } from 'react'
import type { SlideGroup } from '@/types'
import { useEditorStore } from '@/store'
import { ModalShell } from '@/components/ui/ModalShell'
import {
  CANVAS_PRESETS, resizeCanvasLayers, validateCanvasDimensions,
  type CanvasResizeMode,
} from '@/utils/canvasResize'
import { useStudioLocale } from '@/i18n'

interface CanvasSizeModalProps {
  open: boolean
  onClose: () => void
}

/** Non-destructive authoring artboard settings, independent of device/format. */
export function CanvasSizeModal({ open, onClose }: CanvasSizeModalProps) {
  const project = useEditorStore((s) => s.project)
  const activeId = useEditorStore((s) => s.activeSlideGroupId)
  const group = project.slideGroups.find((item) => item.id === activeId)
  if (!open) return null
  // Unmounting the dialog when closed naturally resets dimensions on reopen,
  // without a setState-in-effect render cascade.
  return <CanvasSizeDialog key={group?.id ?? 'none'} group={group} onClose={onClose} />
}

function CanvasSizeDialog({ group, onClose }: { group: SlideGroup | undefined; onClose: () => void }) {
  const { t } = useStudioLocale()
  const c = t.modals.canvasSize
  const [width, setWidth] = useState(String(group?.slideWidth ?? 1600))
  const [height, setHeight] = useState(String(group?.slideHeight ?? 900))
  const [mode, setMode] = useState<CanvasResizeMode>('center')
  const [error, setError] = useState<string | null>(null)

  const newWidth = Number(width)
  const newHeight = Number(height)
  const selectedPreset = CANVAS_PRESETS.find((p) => p.width === newWidth && p.height === newHeight)
  const resize = () => {
    if (!group) return
    if (group.numSlides !== 1) {
      setError(c.singleSlideError)
      return
    }
    const validationError = validateCanvasDimensions(newWidth, newHeight)
    if (validationError) {
      setError(validationError)
      return
    }
    if (newWidth !== group.slideWidth || newHeight !== group.slideHeight) {
      const state = useEditorStore.getState()
      // Base is the authoring space. Platform preview formats deliberately
      // keep their own preset size, unchanged by this operation.
      state.setActiveCanvasFormat('base')
      state.updateSlideGroup(group.id, {
        slideWidth: newWidth,
        slideHeight: newHeight,
        layers: resizeCanvasLayers(group.layers, group.slideWidth, group.slideHeight, newWidth, newHeight, mode),
      })
    }
    onClose()
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none'
  return (
    <ModalShell
      open
      onClose={onClose}
      title={c.title}
      closeLabel={c.closeAria}
      maxWidth="max-w-lg"
      backdropClassName="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overscroll-contain"
      backdropStyle={undefined}
      panelClassName="relative max-h-[90dvh] w-full overflow-y-auto rounded-2xl border border-border bg-panel p-4 sm:p-6 text-ink shadow-[var(--shadow-popover)] overscroll-contain"
      panelStyle={undefined}
      showCloseButton={false}
      header={
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="canvas-size-title" className="text-lg sm:text-xl font-semibold text-ink">{c.title}</h2>
            <p className="mt-1 text-sm text-muted">{c.description}</p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 rounded-md px-1.5 py-0.5 text-xl text-muted transition-colors hover:bg-panel-hover hover:text-ink" aria-label={c.closeAria}>×</button>
        </div>
      }
      footer={
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink">{t.common.cancel}</button>
          <button type="button" onClick={resize} disabled={!group} className="rounded-lg bg-accent-strong px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-strong/90 disabled:opacity-50">{c.applySize}</button>
        </div>
      }
    >
      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {CANVAS_PRESETS.map((preset) => (
          <button type="button" key={preset.id} onClick={() => { setWidth(String(preset.width)); setHeight(String(preset.height)); setError(null) }}
            aria-pressed={preset.id === selectedPreset?.id}
            className={`min-w-0 rounded-lg border px-2 py-3 text-center transition-colors ${preset.id === selectedPreset?.id ? 'border-accent bg-accent-soft text-ink' : 'border-border-subtle bg-panel-subtle/60 text-ink hover:border-border-strong'}`}>
            <span className="block text-sm font-semibold">{preset.id}</span>
            <span className="mt-1 block truncate text-[10px] text-muted">{preset.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <label className="text-xs text-muted">{c.widthPx}
          <input aria-label={c.widthPx} type="number" inputMode="numeric" min={240} max={4096} value={width} onChange={(e) => { setWidth(e.target.value); setError(null) }} className={inputCls} />
        </label>
        <label className="text-xs text-muted">{c.heightPx}
          <input aria-label={c.heightPx} type="number" inputMode="numeric" min={240} max={4096} value={height} onChange={(e) => { setHeight(e.target.value); setError(null) }} className={inputCls} />
        </label>
      </div>
      <fieldset className="mt-5 space-y-2">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{c.adjustLegend}</legend>
        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border-subtle p-3 text-xs transition-colors hover:border-border-strong">
          <input type="radio" name="moklu-resize-mode" value="center" checked={mode === 'center'} onChange={() => setMode('center')} />
          <span><strong className="block text-ink">{c.keepCenterTitle}</strong><span className="mt-1 block text-muted">{c.keepCenterDesc}</span></span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border-subtle p-3 text-xs transition-colors hover:border-border-strong">
          <input type="radio" name="moklu-resize-mode" value="fit" checked={mode === 'fit'} onChange={() => setMode('fit')} />
          <span><strong className="block text-ink">{c.scaleFitTitle}</strong><span className="mt-1 block text-muted">{c.scaleFitDesc}</span></span>
        </label>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
    </ModalShell>
  )
}
