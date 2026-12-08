/**
 * [INPUT]: depends on react RefObject, getLanguageName, LanguagePopover, and useStudioLocale/formatMessage from @/i18n
 * [OUTPUT]: exports LocaleBar project language switcher and action bar harmonized with Studio's Neutral Zinc + Signal Orange palette across EN/ZH/JA/KO
 * [POS]: top locale management bar within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { RefObject } from 'react'
import { getLanguageName } from '@/utils/locale'
import { formatMessage, useStudioLocale } from '@/i18n'
import { LanguagePopover } from './LanguagePopover'

export interface LocaleBarProps {
  locales: string[]
  defaultLocale: string
  activeLocale: string
  progressByLocale: Map<string, { complete: number; total: number }>
  showDefaultLocalePicker: boolean
  showAddLocale: boolean
  defaultLocaleAnchorRef: RefObject<HTMLDivElement | null>
  addLocaleAnchorRef: RefObject<HTMLDivElement | null>
  onPreview?: (locale: string) => void
  onBack: () => void
  setActiveLocale: (locale: string) => void
  setShowDefaultLocalePicker: (open: boolean | ((prev: boolean) => boolean)) => void
  setShowAddLocale: (open: boolean | ((prev: boolean) => boolean)) => void
  handleRemoveLocale: (locale: string) => void
  handleDefaultLocaleChange: (locale: string) => void
  addLocale: (code: string) => void
  setAddLocaleOpen: (open: boolean) => void
}

export function LocaleBar({
  locales,
  defaultLocale,
  activeLocale,
  progressByLocale,
  showDefaultLocalePicker,
  showAddLocale,
  defaultLocaleAnchorRef,
  addLocaleAnchorRef,
  onPreview,
  onBack,
  setActiveLocale,
  setShowDefaultLocalePicker,
  setShowAddLocale,
  handleRemoveLocale,
  handleDefaultLocaleChange,
  addLocale,
  setAddLocaleOpen,
}: LocaleBarProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization

  return (
    <section className="shrink-0 border-b border-border bg-panel/90 px-4 py-3 backdrop-blur-xl sm:px-8 sm:py-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="shrink-0 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          {tl.languagesLabel}
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {locales.map((locale) => {
            const progress = progressByLocale.get(locale) ?? { complete: 0, total: 0 }
            const ratio = progress.total === 0 ? 1 : progress.complete / progress.total
            const selected = locale === activeLocale
            const isDefault = locale === defaultLocale
            return (
              <div key={locale} ref={isDefault ? defaultLocaleAnchorRef : undefined} className="group relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveLocale(locale)}
                  className={`inline-flex items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-border bg-panel-subtle text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  <span className="font-semibold">{getLanguageName(locale)}</span>
                  <span className="ml-1.5 font-mono text-xs opacity-70">{locale}</span>
                  {isDefault ? (
                    <span
                      className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                        selected ? 'bg-surface/15 text-surface' : 'bg-accent-soft text-accent-text'
                      }`}
                    >
                      {tl.defaultBadge}
                    </span>
                  ) : (
                    <span
                      className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium ${
                        selected
                          ? 'bg-surface/15 text-surface'
                          : ratio >= 0.5
                            ? 'text-accent-text'
                            : 'text-warning'
                      }`}
                    >
                      {progress.complete}/{progress.total}
                    </span>
                  )}
                </button>
                {isDefault ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddLocale(false)
                      setShowDefaultLocalePicker((open) => !open)
                    }}
                    className="whitespace-nowrap rounded-full border border-border bg-panel px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-border-strong hover:text-ink"
                    title={tl.changeDefaultTitle}
                  >
                    {tl.changeDefault}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRemoveLocale(locale)}
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-panel-elevated text-[9px] text-muted opacity-0 transition hover:border-danger/40 hover:text-danger group-hover:opacity-100"
                    title={formatMessage(tl.removeLanguageTitle, { language: getLanguageName(locale) })}
                  >
                    ×
                  </button>
                )}
              </div>
            )
          })}

          {/* Add locale */}
          <div ref={addLocaleAnchorRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setShowDefaultLocalePicker(false)
                setShowAddLocale((open) => !open)
              }}
              className="whitespace-nowrap rounded-full border border-dashed border-border-strong bg-panel-subtle/60 px-3.5 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-accent/50 hover:bg-accent-soft hover:text-ink sm:text-sm"
            >
              {tl.addLanguage}
            </button>
          </div>

          <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
            {/* Preview the selected language (opens the shared preview modal) */}
            {onPreview && (
              <button
                type="button"
                onClick={() => onPreview(activeLocale)}
                title={formatMessage(tl.previewLanguageTitle, { language: getLanguageName(activeLocale) })}
                className="whitespace-nowrap rounded-full border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-text transition hover:border-accent/70 hover:bg-accent/15 hover:text-ink sm:px-4 sm:text-sm"
              >
                {tl.previewButton}
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="whitespace-nowrap rounded-full border border-border bg-panel px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-border-strong hover:bg-panel-hover sm:px-4 sm:text-sm"
            >
              {tl.backToEditor}
            </button>
          </div>
        </div>
      </div>

      <LanguagePopover
        open={showDefaultLocalePicker}
        anchorRef={defaultLocaleAnchorRef}
        existingLocales={locales.filter((l) => l !== defaultLocale)}
        allowSelectingExisting
        note={tl.defaultPickerNote}
        onAdd={handleDefaultLocaleChange}
        onCancel={() => setShowDefaultLocalePicker(false)}
      />

      <LanguagePopover
        open={showAddLocale}
        anchorRef={addLocaleAnchorRef}
        existingLocales={locales}
        onAdd={(code) => {
          addLocale(code)
          setActiveLocale(code)
          setAddLocaleOpen(false)
        }}
        onCancel={() => setAddLocaleOpen(false)}
      />
    </section>
  )
}
