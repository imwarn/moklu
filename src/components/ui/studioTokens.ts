/**
 * [INPUT]: depends on BRAND_DARK and BRAND_LIGHT from @/theme/brand for dual light/dark Studio surfaces and Signal Orange accent values
 * [OUTPUT]: exports STUDIO_COLORS (dark AA hexes), STUDIO_COLORS_LIGHT (light AA hexes), STUDIO_CSS (theme-reactive CSS vars), and static Tailwind class tokens (STUDIO_ISLAND_CLS, STUDIO_POPOVER_CLS, STUDIO_PILL_ACTIVE_CLS, STUDIO_TEXT_MUTED_CLS, STUDIO_TEXT_SUBTLE_CLS, STUDIO_LABEL_CLS, STUDIO_SECTION_LABEL_CLS, STUDIO_SUBTLE_SECTION_LABEL_CLS)
 * [POS]: shared dual-theme text contrast and floating-island token source of truth inside src/components/ui, safe for both Studio and landing bundles
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { BRAND_DARK, BRAND_LIGHT } from '@/theme/brand'

// ─── Studio dark surface color tokens (WCAG AA on BRAND_DARK.panel #141417) ───

export const STUDIO_COLORS = {
  /** Primary foreground text (16.73:1 on #141417). */
  textPrimary: BRAND_DARK.ink,
  /** Muted labels, inactive controls, and metadata (7.17:1 on #141417). */
  textMuted: BRAND_DARK.muted,
  /** Secondary hints, captions, and subdued states (7.17:1 on #141417). */
  textSubtle: BRAND_DARK.muted,
  /** Active Signal Orange accent label text (6.75:1 on #141417). */
  textAccent: BRAND_DARK.accentText,
  /** Destructive action text (5.67:1 on #141417). */
  textDanger: BRAND_DARK.danger,
  /** Primary dark Studio panel surface. */
  surfacePanel: BRAND_DARK.panel,
  /** Subtle dark panel divider border. */
  borderSubtle: BRAND_DARK.border,
} as const

// ─── Studio light surface color tokens (WCAG AA on BRAND_LIGHT.panel #FFFFFF) ─

export const STUDIO_COLORS_LIGHT = {
  textPrimary: BRAND_LIGHT.ink,
  textMuted: BRAND_LIGHT.muted,
  textSubtle: BRAND_LIGHT.muted,
  textAccent: BRAND_LIGHT.accentText,
  textDanger: BRAND_LIGHT.danger,
  surfacePanel: BRAND_LIGHT.panel,
  borderSubtle: BRAND_LIGHT.border,
} as const

// ─── Theme-reactive CSS variable references for inline styles ─────────────────

export const STUDIO_CSS = {
  textPrimary: 'var(--color-ink)',
  textSecondary: 'var(--color-ink-secondary)',
  textMuted: 'var(--color-muted)',
  textAccent: 'var(--color-accent-text)',
  textDanger: 'var(--color-danger)',
  surface: 'var(--color-surface)',
  panel: 'var(--color-panel)',
  panelElevated: 'var(--color-panel-elevated)',
  panelSubtle: 'var(--color-panel-subtle)',
  panelHover: 'var(--color-panel-hover)',
  border: 'var(--color-border)',
  borderSubtle: 'var(--color-border-subtle)',
  borderStrong: 'var(--color-border-strong)',
  pillActiveBg: 'var(--color-pill-active-bg)',
  pillActiveFg: 'var(--color-pill-active-fg)',
  shadowIsland: 'var(--shadow-island)',
  shadowPopover: 'var(--shadow-popover)',
} as const

// ─── Static Tailwind utility classes (literal strings for Tailwind scanner) ──

export const STUDIO_ISLAND_CLS =
  'rounded-2xl border border-border-subtle bg-panel/95 backdrop-blur-md shadow-[var(--shadow-island)]'
export const STUDIO_POPOVER_CLS =
  'rounded-xl border border-border bg-panel-elevated shadow-[var(--shadow-popover)]'
export const STUDIO_PILL_ACTIVE_CLS =
  'bg-pill-active-bg text-pill-active-fg'
export const STUDIO_TEXT_MUTED_CLS = 'text-muted'
export const STUDIO_TEXT_SUBTLE_CLS = 'text-muted'
export const STUDIO_LABEL_CLS = 'text-[11px] text-muted mb-1 block uppercase tracking-[0.08em]'
export const STUDIO_SECTION_LABEL_CLS = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted'
export const STUDIO_SUBTLE_SECTION_LABEL_CLS = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted'
