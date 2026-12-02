/**
 * [INPUT]: depends on ComplianceBadgeItem from ./complianceBadges, getWorkspaceStrings from ./i18n, getWorkspaceThemeTokens from ./themeTokens, and workspace types from ./types
 * [OUTPUT]: exports ComplianceBadgeBarProps and ComplianceBadgeBar rendering SSR-safe live spec compliance pills with WCAG AA Light/Dark pass/warn/info tokens
 * [POS]: shared compliance bar UI primitive in src/workspace consumed by CompressQuickTool, IdPhotoPreviewStage, and ResizeQuickTool
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { ComplianceBadgeItem } from './complianceBadges'
import { getWorkspaceStrings } from './i18n'
import { getWorkspaceThemeTokens } from './themeTokens'
import type { ComplianceProfileId, WorkspaceLocale, WorkspaceTheme } from './types'

export interface ComplianceBadgeBarProps {
  profile: ComplianceProfileId
  title: string
  badges: readonly ComplianceBadgeItem[]
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  className?: string
}

export function ComplianceBadgeBar({
  profile,
  title,
  badges,
  locale,
  theme,
  className = '',
}: ComplianceBadgeBarProps) {
  const tokens = getWorkspaceThemeTokens(theme)
  const c = getWorkspaceStrings(locale).compliance

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`${c.barAriaLabel}: ${title}`}
      data-testid={`compliance-bar-${profile}`}
      className={`flex flex-wrap items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] ${tokens.card} ${className}`}
    >
      <span className={`mr-0.5 font-bold uppercase tracking-wide ${tokens.textMuted}`}>
        {title}
      </span>
      {badges.map((badge) => {
        const toneClass =
          badge.status === 'pass'
            ? `border-success/30 ${tokens.badgePositive}`
            : badge.status === 'warn'
              ? `border-warning/35 ${tokens.badgeWarning}`
              : `${tokens.cardMuted} ${tokens.textMuted}`
        const glyph = badge.status === 'pass' ? '✓' : badge.status === 'warn' ? '!' : '·'
        return (
          <span
            key={badge.id}
            data-testid={`compliance-badge-${badge.id}`}
            data-status={badge.status}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold tabular-nums ${toneClass}`}
          >
            <span aria-hidden="true">{glyph}</span>
            <span>{badge.label}</span>
          </span>
        )
      })}
    </div>
  )
}
