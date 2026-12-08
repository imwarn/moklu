/**
 * [INPUT]: depends on react, zustand useShallow, useEditorStore, resolveDefaultTextFill from @/store/slices/layerSlice, useAssetStore, DeviceFrameFinish/DeviceOrientation/PhoneLayer/Layer types, screenshotAssets, PropertyControls, OverrideDot, ToggleSwitch, SegmentedControl, FileUploadButton, mockup specs/registry/browser, panelConstants, and useStudioLocale from @/i18n
 * [OUTPUT]: exports PhoneProperties inspector with 6-category 2-level 23-device picker, parametric Orientation/Camera Cutout/Frame Finish controls, browser chrome, composition, status bar, screenshot fit, and border controls
 * [POS]: Content-tab inspector for phone, tablet, desktop, watch, screen, and browser mockup layers inside src/components/properties
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useRef, useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useEditorStore } from '@/store'
import { resolveDefaultTextFill } from '@/store/slices/layerSlice'
import { useAssetStore } from '@/store/assets'
import type { DeviceFrameFinish, DeviceOrientation, PhoneLayer, Layer } from '@/types'
import { prepareScreenshotUpload } from '@/utils/screenshotAssets'
import { ColorField, SliderField } from '@/components/properties/PropertyControls'
import { OverrideDot } from '@/components/properties/OverrideDot'
import { ToggleSwitch } from '@/components/ui/ToggleSwitch'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { FileUploadButton } from '@/components/ui/FileUploadButton'
import { computePhoneFitScale, PRIMARY_PHONE_MODELS, getPhoneSpec } from '@/assets/mockups/specs'
import {
  getMockupCategory,
  normalizeLegacyPlainModel,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
  type MockupCategory,
} from '@/assets/mockups/registry'
import { isBrowserModel } from '@/assets/mockups/browser'
import {
  inputCls,
  labelCls,
  panelSectionCls,
  pauseTemporal,
  resumeTemporal,
} from '@/components/properties/panelConstants'
import { useStudioLocale } from '@/i18n'

const STUDIO_MOCKUP_CATEGORIES: readonly MockupCategory[] = [
  'browser',
  'phone',
  'tablet',
  'desktop',
  'watch',
  'screen',
]

function StudioCategoryIcon({ category }: { category: MockupCategory }): ReactNode {
  switch (category) {
    case 'browser':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2" y="3" width="14" height="12" rx="2" />
          <path d="M2 6.5h14" />
        </svg>
      )
    case 'phone':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="5" y="2" width="8" height="14" rx="2" />
          <path d="M8 13.5h2" strokeLinecap="round" />
        </svg>
      )
    case 'tablet':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="2.5" width="12" height="13" rx="2" />
          <circle cx="9" cy="13.2" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'desktop':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="3" width="12" height="8.5" rx="1.5" />
          <path d="M1.5 14h15" strokeLinecap="round" />
        </svg>
      )
    case 'watch':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="5" y="4.5" width="8" height="9" rx="2.5" />
          <path d="M7 4.5V2.5h4v2M7 13.5v2h4v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'screen':
      return (
        <svg viewBox="0 0 18 18" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2.5" y="4" width="13" height="10" rx="1.5" strokeDasharray="2.5 1.8" />
        </svg>
      )
  }
}

// ─── Locale Screenshot Row ────────────────────────────────────────────────────

function LocaleScreenshotRow({
  locale,
  previewSrc,
  onUpload,
  onClear,
}: {
  locale: string
  previewSrc?: string
  onUpload: (file: File) => Promise<void>
  onClear: () => void
}) {
  const { t } = useStudioLocale()
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-muted uppercase w-8 shrink-0 font-mono">{locale}</span>
      {previewSrc ? (
        <>
          <img src={previewSrc} alt={locale} className="h-8 w-5 rounded object-cover border border-border shrink-0" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex-1 text-left text-[10px] text-accent-text hover:text-accent transition-colors"
          >
            {t.properties.change}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="text-[10px] text-danger hover:text-danger/80 transition-colors shrink-0"
          >
            ✕
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex-1 text-left text-[10px] text-muted hover:text-ink border border-dashed border-border rounded px-2 py-1 transition-colors hover:border-accent/40"
        >
          {t.properties.uploadFor} {locale}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          await onUpload(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

// ─── PhoneProperties ──────────────────────────────────────────────────────────

export function PhoneProperties({ layer }: { layer: PhoneLayer }) {
  const { t } = useStudioLocale()
  const { updateLayer, project, activeSlideGroupId, setLocaleContent, clearLocaleContent } = useEditorStore(
    useShallow((s) => ({
      updateLayer: s.updateLayer,
      project: s.project,
      activeSlideGroupId: s.activeSlideGroupId,
      setLocaleContent: s.setLocaleContent,
      clearLocaleContent: s.clearLocaleContent,
    }))
  )
  const upd = (patch: Partial<PhoneLayer>) => updateLayer(layer.id, patch as Partial<Layer>)
  const screenshotInputRef = useRef<HTMLInputElement>(null)
  const addAsset = useAssetStore((s) => s.addAsset)
  const assets = useAssetStore((s) => s.assets)  // reactive to IDB hydration
  const [screenshotError, setScreenshotError] = useState<string | null>(null)

  const handleScreenshotFile = async (file: File) => {
    try {
      const { key, dataUrl } = await prepareScreenshotUpload(file)
      addAsset(key, dataUrl)
      upd({ screenshotPath: key, screenshotDataUrl: dataUrl })
      setScreenshotError(null)
    } catch (error) {
      setScreenshotError(error instanceof Error ? error.message : 'Could not read screenshot.')
    }
  }

  const previewSrc = layer.screenshotPath ? assets[layer.screenshotPath]?.dataUrl ?? layer.screenshotDataUrl : layer.screenshotDataUrl
  const screenshotLabel = layer.screenshotPath ? layer.screenshotPath : layer.screenshotDataUrl ? 'Inline (legacy)' : null

  const { model: baseModel, impliedHideCutout } = normalizeLegacyPlainModel(layer.model)
  const activeCategory = getMockupCategory(baseModel)
  const categoryModels = PRIMARY_PHONE_MODELS.filter((m) => getMockupCategory(m.id) === activeCategory)
  const canOrient = supportsDeviceOrientation(baseModel)
  const canCutout = supportsCameraCutout(baseModel)
  const canFinish = supportsFrameFinish(baseModel)
  const orientation: DeviceOrientation = canOrient ? (layer.deviceOrientation ?? 'portrait') : 'portrait'
  const cutoutEnabled = layer.showCameraCutout ?? !impliedHideCutout
  const finish: DeviceFrameFinish = layer.frameFinish ?? 'dark'

  // Only phone/tablet devices have a status bar. Watches, desktops, browsers, and
  // frameless screens have `statusBar.height === 0` in their spec.
  const activeSpec = getPhoneSpec(baseModel, { orientation, showCameraCutout: cutoutEnabled })
  const hasStatusBar = activeSpec.statusBar.height > 0
  const isBrowser = isBrowserModel(baseModel)
  const chrome = layer.browserChrome ?? {}
  const updChrome = (patch: Partial<NonNullable<PhoneLayer['browserChrome']>>) =>
    upd({ browserChrome: { ...chrome, ...patch } })

  const applyModelChange = (nextModel: PhoneLayer['model']) => {
    const nextOrientation: DeviceOrientation | undefined = supportsDeviceOrientation(nextModel)
      ? (layer.deviceOrientation ?? 'portrait')
      : undefined
    const nextCutout = supportsCameraCutout(nextModel)
      ? (layer.showCameraCutout ?? !impliedHideCutout)
      : undefined
    const nextFinish = supportsFrameFinish(nextModel)
      ? (layer.frameFinish ?? 'dark')
      : undefined
    const activeGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)
    const nextSpec = getPhoneSpec(nextModel, { orientation: nextOrientation, showCameraCutout: nextCutout })
    const nextScale = activeGroup ? computePhoneFitScale(activeGroup.slideHeight, nextSpec) : layer.scale
    upd({
      model: nextModel,
      scale: nextScale,
      deviceOrientation: nextOrientation,
      showCameraCutout: nextCutout,
      frameFinish: nextFinish,
      ...(nextSpec.statusBar.height === 0
        ? { showStatusBar: undefined, statusBarBg: undefined, statusBarTheme: undefined, statusBarColor: undefined }
        : {}),
    })
  }

  const handleCategorySelect = (category: MockupCategory) => {
    if (category === activeCategory) return
    const firstModel = PRIMARY_PHONE_MODELS.find((m) => getMockupCategory(m.id) === category)
    if (firstModel) applyModelChange(firstModel.id)
  }

  return (
    <div className="space-y-4">
      <div className={panelSectionCls}>
        <div className="flex items-center mb-2">
          <label className={labelCls + ' !mb-0'}>{t.properties.deviceBrowserModel}</label>
          <OverrideDot layerId={layer.id} propKey="model" />
        </div>
        <div
          role="tablist"
          aria-label={t.properties.deviceBrowserModel}
          className="mb-2 grid grid-cols-3 gap-1"
        >
          {STUDIO_MOCKUP_CATEGORIES.map((category) => {
            const selected = category === activeCategory
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`studio-mockup-category-${category}`}
                onClick={() => handleCategorySelect(category)}
                className={`flex h-7 min-w-0 items-center justify-center gap-1 rounded-lg border px-1.5 text-[10px] font-medium transition-colors ${
                  selected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border text-muted hover:border-accent/40 hover:bg-panel-hover hover:text-ink'
                }`}
              >
                <StudioCategoryIcon category={category} />
                <span className="truncate">{t.properties.mockupCategories[category]}</span>
              </button>
            )
          })}
        </div>
        <select
          value={baseModel}
          aria-label={t.properties.deviceBrowserModel}
          data-testid="studio-mockup-model-select"
          onChange={(e) => applyModelChange(e.target.value as PhoneLayer['model'])}
          className={inputCls}
        >
          {categoryModels.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>

        {(canOrient || canCutout || canFinish) && (
          <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
            {canOrient && (
              <div data-testid="studio-orientation-control">
                <div className="mb-1 flex items-center">
                  <label className={labelCls + ' !mb-0'}>{t.properties.deviceOrientation}</label>
                  <OverrideDot layerId={layer.id} propKey="deviceOrientation" />
                </div>
                <SegmentedControl
                  value={orientation}
                  options={[
                    { value: 'portrait', label: t.properties.portrait },
                    { value: 'landscape', label: t.properties.landscape },
                  ]}
                  onChange={(nextOrientation) => {
                    const activeGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)
                    const nextSpec = getPhoneSpec(baseModel, {
                      orientation: nextOrientation,
                      showCameraCutout: cutoutEnabled,
                    })
                    const nextScale = activeGroup ? computePhoneFitScale(activeGroup.slideHeight, nextSpec) : layer.scale
                    upd({
                      ...(impliedHideCutout ? { model: baseModel, showCameraCutout: cutoutEnabled } : {}),
                      deviceOrientation: nextOrientation,
                      scale: nextScale,
                    })
                  }}
                  className="grid grid-cols-2 gap-1.5"
                  optionClassName="rounded-lg border px-1.5 py-1.5 text-[11px] whitespace-nowrap transition-colors"
                />
              </div>
            )}

            {canCutout && (
              <div className="flex items-center justify-between" data-testid="studio-cutout-control">
                <label className={labelCls + ' !mb-0'}>{t.properties.cameraCutout}</label>
                <ToggleSwitch
                  checked={cutoutEnabled}
                  onChange={(checked) => upd({ model: baseModel, showCameraCutout: checked })}
                  ariaLabel={t.properties.cameraCutout}
                />
              </div>
            )}

            {canFinish && (
              <div data-testid="studio-finish-control">
                <label className={labelCls}>{t.properties.frameFinish}</label>
                <SegmentedControl
                  value={finish}
                  options={[
                    { value: 'dark', label: t.properties.finishDark },
                    { value: 'silver', label: t.properties.finishSilver },
                    { value: 'gold', label: t.properties.finishGold },
                  ]}
                  onChange={(frameFinish) => upd({ frameFinish })}
                  className="grid grid-cols-3 gap-1.5"
                  optionClassName="rounded-lg border px-1 py-1.5 text-[11px] whitespace-nowrap transition-colors"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {isBrowser && (
        <div className={panelSectionCls}>
          <label className={labelCls}>{t.properties.browserWindow}</label>
          <div className="space-y-3">
            <label className="block text-xs text-ink-secondary">{t.properties.windowTitle}
              <input type="text" maxLength={120} className={inputCls + ' mt-1'}
                value={chrome.title ?? 'Your website'}
                onChange={(event) => updChrome({ title: event.target.value })}
                placeholder="My product" />
            </label>
            <label className="block text-xs text-ink-secondary">{t.properties.addressBarText}
              <input type="text" maxLength={240} className={inputCls + ' mt-1'}
                value={chrome.address ?? 'https://example.com'}
                onChange={(event) => updChrome({ address: event.target.value })}
                placeholder="https://moklu.app" />
            </label>
            <div>
              <label className={labelCls}>{t.properties.appearance}</label>
              <SegmentedControl
                value={chrome.theme ?? (layer.model === 'browser-chrome' ? 'dark' : 'light')}
                options={[{ value: 'light', label: t.common.light }, { value: 'dark', label: t.common.dark }]}
                onChange={(theme) => updChrome({ theme })}
                className="grid grid-cols-2 gap-2"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className={labelCls + ' !mb-0'}>{t.properties.showAddress}</label>
              <ToggleSwitch checked={chrome.showAddressBar ?? true}
                onChange={(showAddressBar) => updChrome({ showAddressBar })}
                ariaLabel={t.properties.showAddress} />
            </div>
            <p className="text-[10px] leading-4 text-muted">
              {t.properties.browserChromeNote}
            </p>
          </div>
        </div>
      )}

      {/* Position presets */}
      {(() => {
        const activeGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)
        const slideWidth = activeGroup?.slideWidth ?? 1290
        const slideHeight = activeGroup?.slideHeight ?? 2796
        const fw = activeSpec.frameWidth * layer.scale
        const fh = activeSpec.frameHeight * layer.scale
        const cx = (slideWidth - fw) / 2

        const primaryPresets = [
          { label: t.properties.compositionPresets.center,   patch: { x: cx, y: (slideHeight - fh) / 2, rotation: 0 } },
          { label: t.properties.compositionPresets.hero,     patch: { x: cx, y: Math.round(slideHeight * 0.05), rotation: 0 } },
          { label: t.properties.compositionPresets.bleed,    patch: { x: cx, y: Math.round(slideHeight * 0.38), rotation: 0 } },
        ]
        const tiltPresets = [
          { label: t.properties.compositionPresets.tiltLeft,  patch: { x: cx, y: Math.round(slideHeight * 0.18), rotation: -10 } },
          { label: t.properties.compositionPresets.tiltRight, patch: { x: cx, y: Math.round(slideHeight * 0.18), rotation: 10 } },
        ]
        const presetBtnCls =
          'flex h-7 min-w-0 items-center justify-center whitespace-nowrap rounded-lg border border-border px-1.5 text-[11px] text-muted transition-colors hover:border-accent/50 hover:bg-panel-hover hover:text-ink'

        return (
          <div className={panelSectionCls}>
            <label className={labelCls}>{t.properties.composition}</label>
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1.5">
                {primaryPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => upd(preset.patch as Partial<PhoneLayer>)}
                    className={presetBtnCls}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {tiltPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => upd(preset.patch as Partial<PhoneLayer>)}
                    className={presetBtnCls}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {hasStatusBar && (
        <div className={panelSectionCls}>
          {/* Status bar toggle */}
          <div className="mb-3 flex items-center justify-between">
            <label className={labelCls + ' !mb-0'}>{t.properties.statusBar}</label>
            <ToggleSwitch
              checked={layer.showStatusBar ?? true}
              onChange={(checked) => upd({ showStatusBar: checked })}
              ariaLabel={t.properties.statusBar}
            />
          </div>
          {/* Controls — only shown when status bar is on */}
          {(layer.showStatusBar ?? true) && (
            <div className="space-y-3">
              {/* Background type */}
              <div>
                <label className={labelCls}>{t.properties.background}</label>
                <SegmentedControl
                  value={layer.statusBarBg ?? 'transparent'}
                  options={[
                    { value: 'transparent', label: t.properties.transparent },
                    { value: 'solid', label: t.properties.solid },
                  ]}
                  onChange={(b) => upd({ statusBarBg: b })}
                  className="grid grid-cols-2 gap-2"
                  optionClassName="rounded-lg border px-2 py-2 text-xs whitespace-nowrap transition-colors"
                />
              </div>

              {/* Colour picker — only for solid */}
              {(layer.statusBarBg ?? 'transparent') === 'solid' && (
                <div>
                  <label className={labelCls}>{t.properties.color}</label>
                  <ColorField
                    value={layer.statusBarColor ?? '#000000'}
                    onChange={(v) => upd({ statusBarColor: v })}
                    onInteractionStart={pauseTemporal}
                    onInteractionEnd={resumeTemporal}
                  />
                </div>
              )}

              {/* Icon theme */}
              <div>
                <label className={labelCls}>{t.properties.icons}</label>
                <SegmentedControl
                  value={layer.statusBarTheme ?? 'dark'}
                  options={[
                    { value: 'dark', label: `🌙 ${t.common.dark}` },
                    { value: 'light', label: `☀️ ${t.common.light}` },
                  ]}
                  onChange={(themeVal) => upd({ statusBarTheme: themeVal })}
                  className="grid grid-cols-2 gap-2"
                  optionClassName="rounded-lg border px-2 py-2 text-xs whitespace-nowrap transition-colors"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className={panelSectionCls}>
        <div className="mb-1 flex items-center justify-between">
          <label className={labelCls + ' !mb-0'}>{t.properties.scale}</label>
          <span className="text-xs text-ink">{layer.scale.toFixed(2)}×</span>
        </div>
        <input type="range" min={0.5} max={4} step={0.05} value={layer.scale} onChange={(e) => upd({ scale: Number(e.target.value) })} onMouseDown={pauseTemporal} onMouseUp={resumeTemporal} className="w-full accent-accent" />
      </div>

      <div className={panelSectionCls}>
        <label className={labelCls}>{t.properties.screenshot}</label>
        <FileUploadButton
          ref={screenshotInputRef}
          variant="dropzone"
          accept="image/*"
          ariaLabel={t.properties.screenshot}
          className="rounded-xl border border-dashed border-border-strong bg-surface p-4 text-center transition-colors hover:border-accent/55 cursor-pointer"
          onFiles={async (files) => {
            const file = files[0]
            if (!file) return
            await handleScreenshotFile(file)
          }}
        >
          {previewSrc ? <img src={previewSrc} alt={t.properties.screenshot} className="mx-auto max-h-24 rounded-lg object-contain" /> : <span className="text-xs text-muted">{t.properties.uploadScreenshotHint}</span>}
        </FileUploadButton>
        {screenshotLabel && <p className="mt-2 truncate text-[10px] text-muted">{screenshotLabel}</p>}
        {screenshotError && <p role="alert" className="mt-2 text-[10px] text-danger">{screenshotError}</p>}
      </div>

      <div className={panelSectionCls}>
        <label className={labelCls}>{t.properties.fit}</label>
        <SegmentedControl
          value={layer.screenshotFit}
          options={(['cover', 'contain', 'fill'] as const).map((fit) => ({
            value: fit,
            label: t.properties.fitOptions[fit],
          }))}
          onChange={(fit) => upd({ screenshotFit: fit })}
          className="grid grid-cols-3 gap-1.5"
          optionClassName="rounded-lg border px-1 py-1.5 text-[11px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
        />
      </div>

      <div className={panelSectionCls}>
        <SliderField label={t.properties.offsetX} value={layer.screenshotOffsetX} min={-500} max={500} unit="px" onChange={(v) => upd({ screenshotOffsetX: v })} onInteractionStart={pauseTemporal} onInteractionEnd={resumeTemporal} />
        <SliderField label={t.properties.offsetY} value={layer.screenshotOffsetY} min={-500} max={500} unit="px" onChange={(v) => upd({ screenshotOffsetY: v })} onInteractionStart={pauseTemporal} onInteractionEnd={resumeTemporal} className="!mb-0" />
      </div>

      {/* Screenshot border */}
      <div className={panelSectionCls}>
        <div className="mb-3 flex items-center justify-between">
          <label className={labelCls + ' !mb-0'}>{t.properties.border}</label>
          <ToggleSwitch
            checked={Boolean(layer.border)}
            onChange={(checked) => {
              if (!checked) {
                upd({ border: undefined })
                return
              }
              const activeGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)
              const defaultColor = resolveDefaultTextFill(activeGroup, project.settings.brandColors)
              upd({ border: { color: defaultColor, width: 2, opacity: 0.5 } })
            }}
            ariaLabel={t.properties.border}
          />
        </div>
        {layer.border && (
          <div className="space-y-3">
            <ColorField
              value={layer.border.color}
              onChange={(v) => upd({ border: { ...layer.border!, color: v } })}
              onInteractionStart={pauseTemporal}
              onInteractionEnd={resumeTemporal}
            />
            <SliderField label={t.properties.width} value={layer.border.width} min={1} max={30} unit="px"
              onChange={(v) => upd({ border: { ...layer.border!, width: v } })}
              onInteractionStart={pauseTemporal} onInteractionEnd={resumeTemporal} />
            <SliderField label={t.properties.opacity} value={Math.round(layer.border.opacity * 100)} min={0} max={100} unit="%"
              onChange={(v) => upd({ border: { ...layer.border!, opacity: v / 100 } })}
              onInteractionStart={pauseTemporal} onInteractionEnd={resumeTemporal} className="!mb-0" />
          </div>
        )}
      </div>

      {/* Per-locale screenshots */}
      {(() => {
        const locales = project.settings.locales ?? [project.settings.defaultLocale]
        const nonDefaultLocales = locales.filter((l) => l !== project.settings.defaultLocale)
        if (nonDefaultLocales.length === 0) return null
        return (
          <div className={panelSectionCls}>
            <label className={labelCls}>{t.properties.localizedScreenshots}</label>
            <div className="space-y-2">
              {nonDefaultLocales.map((locale) => {
                const override = layer.localeContent?.[locale]
                const path = override?.screenshotPath
                const previewSrc = path ? assets[path]?.dataUrl ?? override?.screenshotDataUrl : override?.screenshotDataUrl
                return (
                  <LocaleScreenshotRow
                    key={locale}
                    locale={locale}
                    previewSrc={previewSrc}
                    onUpload={async (file) => {
                      try {
                        const { key, dataUrl } = await prepareScreenshotUpload(file)
                        addAsset(key, dataUrl)
                        setLocaleContent(activeSlideGroupId, layer.id, locale, { screenshotPath: key, screenshotDataUrl: dataUrl })
                        setScreenshotError(null)
                      } catch (error) {
                        setScreenshotError(error instanceof Error ? error.message : 'Could not read screenshot.')
                      }
                    }}
                    onClear={() => clearLocaleContent(activeSlideGroupId, layer.id, locale)}
                  />
                )
              })}
            </div>
          </div>
        )
      })()}
    </div>
  )
}
