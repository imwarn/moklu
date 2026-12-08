/**
 * [INPUT]: depends on Layer/LocalizationMode types, effectiveLocalizationMode from @/utils/locale, and useStudioLocale from @/i18n
 * [OUTPUT]: exports ModeSelector compact segmented pill per-layer auto/manual/skip mode toggle localized across EN/ZH/JA/KO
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
    <div className="mt-2 inline-flex w-fit gap-0.5 rounded-lg border border-border-subtle bg-surface p-0.5">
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
            className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
              disabled
                ? 'cursor-not-allowed text-muted/40'
                : active
                  ? opt.value === 'skip'
                    ? 'bg-danger/15 text-danger'
                    : opt.value === 'manual'
                      ? 'bg-panel text-ink ring-1 ring-border'
                      : 'bg-accent-soft text-accent-text ring-1 ring-accent/35'
                  : 'text-muted hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
