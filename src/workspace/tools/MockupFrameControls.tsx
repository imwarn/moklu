/**
 * [INPUT]: depends on react, isBrowserModel from @/assets/mockups/browser, getMockupCategory/supportsCameraCutout/supportsDeviceOrientation/supportsFrameFinish from @/assets/mockups/registry, DeviceFrameFinish/DeviceOrientation from @/types, QUICK_MOCKUP_CATEGORIES/getQuickMockupsByCategory/MockupCategory/QuickMockup from @/utils/quickDesign, getWorkspaceStrings from ../i18n, getWorkspaceThemeTokens from ../themeTokens, SegmentedControl from ../uiPrimitives, and WorkspaceLocale/WorkspaceTheme from ../types
 * [OUTPUT]: exports MockupFrameControlsProps and MockupFrameControls rendering the 6-category 23-device 2-level picker, parametric controls (Orientation, Camera Cutout, Frame Finish), and Browser Chrome inputs
 * [POS]: modular frame selector and parametric control sub-panel for MockupQuickTool inside src/workspace/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useId, useMemo, type ReactNode } from 'react'
import { isBrowserModel } from '@/assets/mockups/browser'
import {
  getMockupCategory,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
} from '@/assets/mockups/registry'
import type { DeviceFrameFinish, DeviceOrientation } from '@/types'
import {
  QUICK_MOCKUP_CATEGORIES,
  getQuickMockupsByCategory,
  type MockupCategory,
  type QuickMockup,
} from '@/utils/quickDesign'
import { getWorkspaceStrings } from '../i18n'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { WorkspaceLocale, WorkspaceTheme } from '../types'
import { SegmentedControl } from '../uiPrimitives'

export interface MockupFrameControlsProps {
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  mockup: QuickMockup
  deviceOrientation: DeviceOrientation
  showCameraCutout: boolean
  frameFinish: DeviceFrameFinish
  browserTitle: string
  browserAddress: string
  browserChromeMode: 'light' | 'dark'
  onSelectMockup: (next: QuickMockup) => void
  onChangeOrientation: (next: DeviceOrientation) => void
  onChangeCameraCutout: (next: boolean) => void
  onChangeFinish: (next: DeviceFrameFinish) => void
  onChangeBrowserTitle: (next: string) => void
  onChangeBrowserAddress: (next: string) => void
  onChangeBrowserChromeMode: (next: 'light' | 'dark') => void
}

function CategoryIcon({ category }: { category: MockupCategory }): ReactNode {
  switch (category) {
    case 'browser':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2" y="3" width="14" height="12" rx="2" />
          <path d="M2 6.5h14" />
        </svg>
      )
    case 'phone':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="5" y="2" width="8" height="14" rx="2" />
          <path d="M8 13.5h2" strokeLinecap="round" />
        </svg>
      )
    case 'tablet':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="2.5" width="12" height="13" rx="2" />
          <circle cx="9" cy="13.2" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'desktop':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="3" width="12" height="8.5" rx="1.5" />
          <path d="M1.5 14h15" strokeLinecap="round" />
        </svg>
      )
    case 'watch':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="5" y="4.5" width="8" height="9" rx="2.5" />
          <path d="M7 4.5V2.5h4v2M7 13.5v2h4v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'screen':
      return (
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2.5" y="4" width="13" height="10" rx="1.5" strokeDasharray="2.5 1.8" />
        </svg>
      )
  }
}

export function MockupFrameControls({
  theme,
  locale,
  mockup,
  deviceOrientation,
  showCameraCutout,
  frameFinish,
  browserTitle,
  browserAddress,
  browserChromeMode,
  onSelectMockup,
  onChangeOrientation,
  onChangeCameraCutout,
  onChangeFinish,
  onChangeBrowserTitle,
  onChangeBrowserAddress,
  onChangeBrowserChromeMode,
}: MockupFrameControlsProps) {
  const s = getWorkspaceStrings(locale)
  const tokens = getWorkspaceThemeTokens(theme)
  const browserTitleId = useId()
  const browserUrlId = useId()
  const cutoutId = useId()

  const activeCategory: MockupCategory = getMockupCategory(mockup)
  const categoryModels = useMemo(() => getQuickMockupsByCategory(activeCategory), [activeCategory])
  const canOrient = supportsDeviceOrientation(mockup)
  const canCutout = supportsCameraCutout(mockup)
  const canFinish = supportsFrameFinish(mockup)
  const hasParametric = canOrient || canCutout || canFinish

  const handleCategorySelect = (category: MockupCategory) => {
    const models = getQuickMockupsByCategory(category)
    if (models.length > 0 && getMockupCategory(mockup) !== category) {
      onSelectMockup(models[0].id)
    }
  }

  return (
    <>
      {/* 2-Level 23-Device Selector: Level 1 Categories + Level 2 Model Pills */}
      <div className="space-y-2" data-testid="mockup-device-selector">
        <span className={`block text-xs font-semibold ${tokens.textMuted}`}>{s.mockup.deviceLabel}</span>
        <div role="tablist" aria-label={s.mockup.deviceLabel} className="flex flex-wrap gap-1.5">
          {QUICK_MOCKUP_CATEGORIES.map((category) => {
            const selected = category === activeCategory
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`mockup-category-${category}`}
                onClick={() => handleCategorySelect(category)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                  selected ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                <CategoryIcon category={category} />
                <span>{s.mockup.categories[category]}</span>
              </button>
            )
          })}
        </div>
        <div
          role="radiogroup"
          aria-label={s.mockup.categories[activeCategory]}
          data-testid="mockup-model-pills"
          className="flex flex-wrap gap-1.5"
        >
          {categoryModels.map((item) => {
            const active = item.id === mockup
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                data-testid={`mockup-model-${item.id}`}
                onClick={() => onSelectMockup(item.id)}
                className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${tokens.focusRing} ${
                  active ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Parametric Device Frame Options: Orientation, Camera Cutout, Frame Finish */}
      {hasParametric && (
        <div className="space-y-3" data-testid="mockup-frame-options">
          {canOrient && (
            <div data-testid="mockup-orientation-control">
              <SegmentedControl
                theme={theme}
                label={s.mockup.orientationLabel}
                value={deviceOrientation}
                options={[
                  { value: 'portrait', label: s.mockup.orientationPortrait },
                  { value: 'landscape', label: s.mockup.orientationLandscape },
                ]}
                onChange={onChangeOrientation}
              />
            </div>
          )}

          {canFinish && (
            <div data-testid="mockup-finish-control">
              <SegmentedControl
                theme={theme}
                label={s.mockup.finishLabel}
                value={frameFinish}
                options={[
                  { value: 'dark', label: s.mockup.finishDark },
                  { value: 'silver', label: s.mockup.finishSilver },
                  { value: 'gold', label: s.mockup.finishGold },
                ]}
                onChange={onChangeFinish}
              />
            </div>
          )}

          {canCutout && (
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={cutoutId} className={`text-xs font-semibold ${tokens.textMuted}`}>
                {s.mockup.cameraCutoutLabel}
              </label>
              <button
                id={cutoutId}
                type="button"
                role="switch"
                aria-checked={showCameraCutout}
                data-testid="mockup-camera-cutout-toggle"
                onClick={() => onChangeCameraCutout(!showCameraCutout)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${tokens.focusRing} ${
                  showCameraCutout
                    ? 'border-accent bg-accent-strong'
                    : 'border-border bg-surface'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    showCameraCutout ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Browser Chrome Controls */}
      {isBrowserModel(mockup) && (
        <div className="space-y-3" data-testid="browser-chrome-controls">
          <SegmentedControl
            theme={theme}
            label={s.mockup.browserThemeLabel}
            value={browserChromeMode}
            options={[
              { value: 'light', label: s.mockup.browserThemeLight },
              { value: 'dark', label: s.mockup.browserThemeDark },
            ]}
            onChange={onChangeBrowserChromeMode}
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor={browserTitleId} className={`mb-1 block text-[11px] font-semibold ${tokens.textMuted}`}>
                {s.mockup.browserTitle}
              </label>
              <input
                id={browserTitleId}
                type="text"
                value={browserTitle}
                onChange={(e) => onChangeBrowserTitle(e.target.value)}
                className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${tokens.input}`}
              />
            </div>
            <div>
              <label htmlFor={browserUrlId} className={`mb-1 block text-[11px] font-semibold ${tokens.textMuted}`}>
                {s.mockup.browserUrl}
              </label>
              <input
                id={browserUrlId}
                type="text"
                value={browserAddress}
                onChange={(e) => onChangeBrowserAddress(e.target.value)}
                className={`min-h-8 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${tokens.input}`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
