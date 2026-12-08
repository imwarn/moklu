/**
 * [INPUT]: depends on ModalShell from @/components/ui/ModalShell and useStudioLocale from @/i18n
 * [OUTPUT]: exports ConfirmDialog and ConfirmDialogProps accessible confirmation modal with focus trapping, AA danger styling, disabled states, and localized defaults
 * [POS]: reusable confirmation modal within src/components/common, invoked by StudioPage, ProjectsModal, and EditingContext
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { ModalShell } from '@/components/ui/ModalShell'
import { useStudioLocale } from '@/i18n'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  busyLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  busyLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useStudioLocale()
  const resolvedConfirmLabel = confirmLabel ?? t.common.apply
  const resolvedCancelLabel = cancelLabel ?? t.common.cancel
  const resolvedBusyLabel = busyLabel ?? `${resolvedConfirmLabel}…`

  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      title={title}
      showCloseButton={false}
      closeOnEscape={!busy}
      closeOnBackdrop={!busy}
      maxWidth="max-w-[400px]"
      backdropClassName="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-4 backdrop-blur-[1px]"
      backdropStyle={{ background: 'rgba(9,9,11,0.48)' }}
      panelClassName="relative flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-2xl border p-4 sm:p-6 shadow-[var(--shadow-popover)]"
      panelStyle={{
        background: 'var(--color-panel)',
        borderColor: 'var(--color-border)',
      }}
      header={
        <h3 className="m-0 mb-2.5 text-[15px] font-semibold text-ink">
          {title}
        </h3>
      }
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="cursor-pointer rounded-xl border border-border bg-transparent px-3.5 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:bg-panel-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resolvedCancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`cursor-pointer rounded-xl border-none px-3.5 py-1.5 text-xs font-semibold text-accent-fg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50 ${
              danger
                ? 'bg-[#dc2626] hover:bg-[#b91c1c] focus-visible:ring-danger'
                : 'bg-accent-strong hover:bg-accent focus-visible:ring-accent'
            }`}
          >
            {busy ? resolvedBusyLabel : resolvedConfirmLabel}
          </button>
        </div>
      }
    >
      <p className="m-0 mb-5 text-[13px] leading-relaxed text-muted">
        {message}
      </p>
    </ModalShell>
  )
}
