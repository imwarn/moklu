/**
 * [INPUT]: depends on Layer/LocalizationMode types, effectiveLocalizationMode from @/utils/locale, and useStudioLocale from @/i18n
 * [OUTPUT]: exports ModeSelector per-layer auto/manual/skip mode toggle localized across EN/ZH/JA/KO
 * [POS]: layer localization mode control inside SlideGroupSection within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { Layer, LocalizationMode } from '@/types'
import { effectiveLocalizationMode } from '@/utils/locale'
import { useStudioLocale } from '@/i18n'

export interface ModeSelectorProps {
  layer: Layer
  onUpdate: (mode: LocalizationMode | undefined) => void
}

export function ModeSelector({ layer, onUpdate }: ModeSelectorProps) {
  const { t } = useStudioLocale()
  const tl = t.modals.localization
  const effective = effectiveLocalizationMode(layer)
  const isImageType = layer.type === 'image' || layer.type === 'phone'

  const modeOptions: { value: LocalizationMode; label: string; title: string }[] = [
    { value: 'auto',   label: tl.modeAuto,   title: tl.modeAutoTitle },
    { value: 'manual', label: tl.modeManual, title: tl.modeManualTitle },
    { value: 'skip',   label: tl.modeSkip,   title: tl.modeSkipTitle },
  ]

  return (
    <div className="flex gap-0.5 mt-1.5">
      {modeOptions.map((opt) => {
        const active = effective === opt.value
        const disabled = isImageType && opt.value === 'auto'
        return (
          <button
            key={opt.value}
            type="button"
            title={disabled ? tl.modeImageAutoDisabledTitle : opt.title}
            disabled={disabled}
            onClick={() => onUpdate(opt.value === 'auto' ? undefined : opt.value)}
            className={`rounded px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide transition ${
              disabled
                ? 'cursor-not-allowed text-muted/40 border border-border-subtle'
                : active
                  ? opt.value === 'skip'
                    ? 'bg-danger/15 border border-danger/40 text-danger'
                    : opt.value === 'manual'
                      ? 'bg-warning/15 border border-warning/40 text-warning'
                      : 'bg-accent-soft border border-accent/50 text-accent-text'
                  : 'border border-border-subtle text-muted hover:text-ink hover:border-border-strong'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
