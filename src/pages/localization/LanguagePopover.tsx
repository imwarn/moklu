/**
 * [INPUT]: depends on react hooks/Fragment, react-dom createPortal, LANGUAGES from @/utils/locale, and useStudioLocale/splitMessageTemplate from @/i18n
 * [OUTPUT]: exports LanguagePopover searchable locale selector popover localized across EN/ZH/JA/KO
 * [POS]: anchored language picker popover within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { RefObject } from 'react'
import { LANGUAGES } from '@/utils/locale'
import { splitMessageTemplate, useStudioLocale } from '@/i18n'

// ─── Language Combobox ────────────────────────────────────────────────────────

function LanguageCombobox({
  existingLocales,
  allowSelectingExisting = false,
  onAdd,
  onCancel,
}: {
  existingLocales: string[]
  allowSelectingExisting?: boolean
  onAdd: (code: string) => void
  onCancel: () => void
}) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return LANGUAGES.slice(0, 20)
    return LANGUAGES.filter(
      (l) => l.name.toLowerCase().includes(q) || l.code.includes(q),
    ).slice(0, 20)
  }, [query])

  const customCodeValid = useMemo(() => {
    const q = query.trim().toLowerCase().replace('_', '-')
    if (!q) return null
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,4})?$/.test(q)) return null
    if (LANGUAGES.some((l) => l.code === q)) return null // already in list
    return q
  }, [query])

  const handleSelect = (code: string) => {
    const normalized = code.trim().toLowerCase().replace('_', '-')
    if (existingLocales.includes(normalized) && !allowSelectingExisting) return
    onAdd(normalized)
  }

  return (
    <div className="relative z-50 w-72 rounded-2xl border border-border bg-panel-elevated shadow-[var(--shadow-popover)]">
      <div className="p-2 border-b border-border-subtle">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onCancel()
            if (e.key === 'Enter' && filtered.length > 0) handleSelect(filtered[0].code)
            if (e.key === 'Enter' && filtered.length === 0 && customCodeValid) handleSelect(customCodeValid)
          }}
          placeholder={tl.searchLanguagePlaceholder}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-accent"
        />
      </div>
      <div className="max-h-56 overflow-y-auto py-1">
        {filtered.map((lang) => {
          const already = existingLocales.includes(lang.code)
          const disabled = already && !allowSelectingExisting
          return (
            <button
              key={lang.code}
              type="button"
              disabled={disabled}
              onClick={() => handleSelect(lang.code)}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition ${
                disabled
                  ? 'cursor-default text-muted/50'
                  : already
                    ? 'text-ink hover:bg-accent-soft hover:text-ink'
                  : 'text-ink hover:bg-panel-hover hover:text-ink'
              }`}
            >
              <span>{lang.name}</span>
              <span className={`text-xs font-mono ${disabled ? 'text-muted/40' : already ? 'text-accent-text' : 'text-muted'}`}>
                {already ? '✓ ' : ''}{lang.code}
              </span>
            </button>
          )
        })}
        {customCodeValid && (
          <button
            type="button"
            onClick={() => handleSelect(customCodeValid)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-accent-text hover:bg-accent-soft hover:text-ink transition"
          >
            <span className="text-accent">＋</span>
            <span>
              {splitMessageTemplate(tl.useCustomCode).map((part, idx) => (
                <Fragment key={idx}>
                  {part.type === 'token' && part.key === 'code' ? (
                    <span className="font-mono">{customCodeValid}</span>
                  ) : (
                    part.type === 'text' ? part.value : ''
                  )}
                </Fragment>
              ))}
            </span>
          </button>
        )}
        {filtered.length === 0 && !customCodeValid && (
          <div className="px-3 py-4 text-center text-xs text-muted">
            {splitMessageTemplate(tl.noLanguagesFound).map((part, idx) => (
              <Fragment key={idx}>
                {part.type === 'token' && part.key === 'short' ? (
                  <span className="font-mono">xx</span>
                ) : part.type === 'token' && part.key === 'full' ? (
                  <span className="font-mono">xx-yy</span>
                ) : (
                  part.type === 'text' ? part.value : ''
                )}
              </Fragment>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-border-subtle p-2">
        <button
          type="button"
          onClick={onCancel}
          className="w-full rounded-lg px-3 py-1.5 text-xs text-muted hover:bg-panel-hover hover:text-ink transition"
        >
          {t.common.cancel}
        </button>
      </div>
    </div>
  )
}

// ─── Language Popover ────────────────────────────────────────────────────────

export interface LanguagePopoverProps {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  existingLocales: string[]
  note?: string
  allowSelectingExisting?: boolean
  onAdd: (code: string) => void
  onCancel: () => void
}

export function LanguagePopover({
  open,
  anchorRef,
  existingLocales,
  note,
  allowSelectingExisting = false,
  onAdd,
  onCancel,
}: LanguagePopoverProps) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)

  useEffect(() => {
    if (!open) return

    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (!rect) return

      const width = 288 // w-72
      const estimatedHeight = note ? 430 : 360
      const margin = 12
      const left = Math.min(
        Math.max(margin, rect.left),
        Math.max(margin, window.innerWidth - width - margin),
      )
      const below = rect.bottom + 8
      const top = below + estimatedHeight > window.innerHeight - margin
        ? Math.max(margin, rect.top - estimatedHeight - 8)
        : below

      setPosition({ left, top })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [anchorRef, note, open])

  if (!open || !position || typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-[100]" onMouseDown={onCancel}>
      <div
        className="fixed"
        style={{ left: position.left, top: position.top }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <LanguageCombobox
          existingLocales={existingLocales}
          allowSelectingExisting={allowSelectingExisting}
          onAdd={onAdd}
          onCancel={onCancel}
        />
        {note && (
          <div className="mt-2 w-72 rounded-xl border border-border bg-panel-elevated px-3 py-2 text-[10px] leading-relaxed text-muted shadow-[var(--shadow-popover)]">
            {note}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
