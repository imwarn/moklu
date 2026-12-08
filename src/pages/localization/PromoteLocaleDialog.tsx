/**
 * [INPUT]: depends on react Fragment, ModalShell, getLanguageName from @/utils/locale, and useStudioLocale/formatMessage/splitMessageTemplate from @/i18n
 * [OUTPUT]: exports PromoteLocaleDialog default-language promotion confirmation dialog localized across EN/ZH/JA/KO
 * [POS]: default-locale promotion modal within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment } from 'react'
import { ModalShell } from '@/components/ui/ModalShell'
import { getLanguageName } from '@/utils/locale'
import { formatMessage, splitMessageTemplate, useStudioLocale } from '@/i18n'

interface PromoteLocaleDialogProps {
  open: boolean
  locale: string | null
  currentDefaultLocale: string
  complete: number
  total: number
  incompleteLabels: string[]
  remainingCount: number
  onCancel: () => void
  onConfirm: () => void
}

export function PromoteLocaleDialog({
  open,
  locale,
  currentDefaultLocale,
  complete,
  total,
  incompleteLabels,
  remainingCount,
  onCancel,
  onConfirm,
}: PromoteLocaleDialogProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const targetName = locale ? getLanguageName(locale) : ''
  const currentDefaultName = getLanguageName(currentDefaultLocale)
  const ratio = total === 0 ? 1 : complete / total
  const isComplete = complete >= total
  const incompleteCount = total - complete

  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      title={tl.promoteTitle}
      maxWidth="max-w-2xl"
      bodyClassName="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5"
      footerClassName="flex flex-wrap items-center justify-end gap-2 sm:gap-3 border-t border-border-subtle bg-panel-subtle/60 px-4 py-3.5 sm:px-6 sm:py-4 shrink-0"
      footer={(
        <>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-border bg-panel px-4 py-2 text-sm font-medium text-ink-secondary transition hover:border-border-strong hover:bg-panel-hover hover:text-ink"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full border border-accent-strong bg-accent-strong px-4 py-2 text-sm font-medium text-accent-fg transition hover:bg-accent-strong/90"
          >
            {tl.promoteConfirm}
          </button>
        </>
      )}
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-text">
            {targetName} · {locale}
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">
            {splitMessageTemplate(tl.promoteLead).map((part, idx) => (
              <Fragment key={idx}>
                {part.type === 'token' && part.key === 'language' ? (
                  <span className="font-semibold text-ink">{targetName}</span>
                ) : (
                  part.type === 'text' ? part.value : ''
                )}
              </Fragment>
            ))}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-panel-subtle/60 p-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{tl.translationCoverage}</div>
              <div className="mt-1 text-2xl font-semibold text-ink">{complete}/{total}</div>
            </div>
            <div className="text-right text-xs text-muted">
              {isComplete
                ? tl.everythingTranslated
                : formatMessage(incompleteCount === 1 ? tl.layersNeedReviewOne : tl.layersNeedReviewOther, {
                    count: incompleteCount,
                  })}
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-border-subtle">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${ratio === 0 ? 0 : Math.max(6, Math.round(ratio * 100))}%`,
                background: isComplete ? 'var(--color-accent)' : 'var(--color-warning)',
              }}
            />
          </div>
        </div>

        {!isComplete && (
          <div className="rounded-2xl border border-warning/35 bg-warning/10 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 text-sm text-warning">⚠</div>
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-semibold text-warning">{tl.someIncompleteTitle}</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                    {splitMessageTemplate(tl.someIncompleteBody).map((part, idx) => (
                      <Fragment key={idx}>
                        {part.type === 'token' && part.key === 'language' ? (
                          <span className="font-medium text-ink">{currentDefaultName}</span>
                        ) : (
                          part.type === 'text' ? part.value : ''
                        )}
                      </Fragment>
                    ))}
                  </p>
                </div>

                <div className="rounded-xl border border-border-subtle bg-panel px-3 py-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{tl.affectedLayers}</div>
                  <ul className="space-y-2 text-sm text-ink-secondary">
                    {incompleteLabels.map((label) => (
                      <li key={label} className="flex gap-2">
                        <span className="text-warning">•</span>
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                  {remainingCount > 0 && (
                    <div className="mt-3 text-xs text-muted">
                      {formatMessage(tl.moreCount, { count: remainingCount })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
