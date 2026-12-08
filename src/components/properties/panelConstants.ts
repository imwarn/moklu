/**
 * [INPUT]: depends on useEditorStore from @/store; depends on studioTokens from @/components/ui/studioTokens
 * [OUTPUT]: exports pauseTemporal, resumeTemporal, PanelTab type, CSS constants (inputCls, labelCls, rowCls, fieldCls, panelSectionCls, subtleButtonCls), and re-exported Studio contrast tokens (STUDIO_COLORS, STUDIO_SECTION_LABEL_CLS, STUDIO_SUBTLE_SECTION_LABEL_CLS, STUDIO_TEXT_MUTED_CLS, STUDIO_TEXT_SUBTLE_CLS)
 * [POS]: shared styling and temporal helper module for src/components/properties and Studio panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { useEditorStore } from '@/store'
import {
  STUDIO_COLORS,
  STUDIO_LABEL_CLS,
  STUDIO_SECTION_LABEL_CLS,
  STUDIO_SUBTLE_SECTION_LABEL_CLS,
  STUDIO_TEXT_MUTED_CLS,
  STUDIO_TEXT_SUBTLE_CLS,
} from '@/components/ui/studioTokens'

export {
  STUDIO_COLORS,
  STUDIO_SECTION_LABEL_CLS,
  STUDIO_SUBTLE_SECTION_LABEL_CLS,
  STUDIO_TEXT_MUTED_CLS,
  STUDIO_TEXT_SUBTLE_CLS,
}

// ─── Temporal pause/resume helpers ───────────────────────────────────────────
export const pauseTemporal = () => useEditorStore.temporal.getState().pause()
export const resumeTemporal = () => useEditorStore.temporal.getState().resume()

// ─── Panel CSS class constants ─────────────────────────────────────────────
export const inputCls =
  'bg-panel-subtle border border-border rounded-lg px-2 py-1 text-sm text-ink w-full focus:outline-none focus:border-accent/60'
export const labelCls = STUDIO_LABEL_CLS
export const rowCls = 'flex gap-2 mb-3'
export const fieldCls = 'flex-1 min-w-0'
export const panelSectionCls = 'mb-3.5 rounded-xl border border-border-subtle bg-panel-subtle/60 p-3'
export const subtleButtonCls =
  'text-xs text-ink px-3 py-1.5 rounded-lg border border-border hover:border-border-strong hover:bg-panel-hover transition-colors'

// ─── Panel tab type ───────────────────────────────────────────────────────
export type PanelTab = 'layout' | 'style' | 'content'
