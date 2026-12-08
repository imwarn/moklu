/**
 * [INPUT]: depends on AiProviderSettings, ModalShell, and useStudioLocale from @/i18n
 * [OUTPUT]: exports ApiKeysModal standalone AI configuration modal localized across EN/ZH/JA/KO
 * [POS]: modal wrapper for AI provider settings inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { AiProviderSettings } from '@/components/ai/AiProviderSettings'
import { ModalShell } from '@/components/ui/ModalShell'
import { useStudioLocale } from '@/i18n'

interface ApiKeysModalProps {
  open: boolean
  onClose: () => void
}

export function ApiKeysModal({ open, onClose }: ApiKeysModalProps) {
  const { t } = useStudioLocale()

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      backdropStyle={{ background: 'rgba(9,9,11,0.52)' }}
      panelClassName="rounded-2xl border shadow-[var(--shadow-popover)] w-full p-4 sm:p-6 max-h-[90dvh] overflow-y-auto"
      showCloseButton={false}
    >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-ink">{t.modals.settings.aiTitle}</h2>
          <button type="button" aria-label={t.common.close} onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-panel-hover hover:text-ink transition-colors text-lg leading-none">✕</button>
        </div>

        <p className="text-[12px] text-muted mb-4 leading-relaxed">
          {t.modals.settings.aiDesc}
        </p>

        <AiProviderSettings />

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-lg bg-accent-strong hover:bg-accent-strong/90 py-2 text-sm font-medium text-accent-fg transition-colors"
        >
          {t.common.save}
        </button>
    </ModalShell>
  )
}
