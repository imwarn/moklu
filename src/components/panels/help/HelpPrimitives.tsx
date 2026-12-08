/**
 * [INPUT]: depends on ReactNode type from react
 * [OUTPUT]: exports Kbd, SectionHeader, ShortcutTable, GuideText, P, GuideList, GuideItem, Li, Strong, and Callout styling primitives
 * [POS]: visual design-system building blocks for src/components/panels/help; consumed by HelpMarkdown to style parsed help chapters
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { ReactNode } from 'react'

type ShortcutRow = { keys: ReactNode; desc: string }

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-h-6 items-center whitespace-nowrap rounded-md border border-border bg-panel-subtle px-1.5 font-mono text-[10px] font-medium text-ink-secondary shadow-[inset_0_-1px_0_var(--color-border-subtle)]">
      {children}
    </kbd>
  )
}

export function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 border-b border-border-subtle pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-text first:mt-0">
      {children}
    </div>
  )
}

export function ShortcutTable({ rows }: { rows: ShortcutRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <table className="w-full border-collapse text-[12px]">
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={index % 2 === 0 ? 'bg-panel-subtle/60' : 'bg-transparent'}>
              <td className="w-[46%] border-r border-border-subtle px-3 py-2.5 text-muted sm:w-[42%]">
                <span className="flex flex-wrap items-center gap-1">{row.keys}</span>
              </td>
              <td className="px-3 py-2.5 text-ink-secondary">{row.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function GuideText({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[13px] leading-7 text-ink-secondary">{children}</p>
}

export function P({ children }: { children: ReactNode }) {
  return <GuideText>{children}</GuideText>
}

export function GuideList({ children }: { children: ReactNode }) {
  return <ul className="m-0 space-y-3.5 p-0 text-[13px] leading-6 text-ink-secondary">{children}</ul>
}

export function GuideItem({ children, tone = 'accent' }: { children: ReactNode; tone?: 'accent' | 'amber' | 'teal' }) {
  const dot = tone === 'amber' ? 'bg-warning' : tone === 'teal' ? 'bg-success' : 'bg-accent'
  return (
    <li className="relative list-none pl-5">
      <span className={`absolute left-0 top-[10px] h-1.5 w-1.5 rounded-full ${dot} shadow-[0_0_8px_currentColor]`} />
      {children}
    </li>
  )
}

export function Li({ children }: { children: ReactNode }) {
  return <GuideItem>{children}</GuideItem>
}

export function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-ink">{children}</strong>
}

export function Callout({ children, tone = 'accent', label }: { children: ReactNode; tone?: 'accent' | 'amber' | 'teal'; label?: string }) {
  const styles = {
    accent: 'border-accent/25 bg-accent-soft text-accent-text',
    amber: 'border-warning/30 bg-warning/10 text-warning',
    teal: 'border-success/30 bg-success/10 text-success',
  }
  return (
    <div className={`my-5 rounded-xl border px-4 py-3.5 text-[12px] leading-6 ${styles[tone]}`}>
      {label && <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] opacity-80">{label}</div>}
      {children}
    </div>
  )
}
