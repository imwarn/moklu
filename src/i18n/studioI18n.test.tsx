/**
 * [INPUT]: depends on vitest, react-dom/server renderToStaticMarkup, @/i18n exports, @/i18n/locales/templatesLocale, @/store useEditorStore, @/store/templates useTemplatesStore, @/types, and localized Studio UI components (Toolbar, panels, TemplatesModal, property inspectors, AI settings, and localization subcomponents)
 * [OUTPUT]: Vitest verification suite for 4-language Studio UI i18n completeness, placeholder parity, Intl relative time formatting, E2E selector parity, and localized SSR rendering including TemplatesModal cards and bilingual search
 * [POS]: automated test suite within src/i18n guarding every localized Studio UI surface
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  STUDIO_UI_LOCALES,
  StudioLocaleProvider,
  formatMessage,
  formatRelativeTime,
  getStudioDictionary,
  splitMessageTemplate,
  useStudioLocale,
  type StudioUiLocale,
} from '@/i18n'
import { useEditorStore } from '@/store'
import { useTemplatesStore, type TemplateManifestEntry } from '@/store/templates'
import {
  matchesTemplateSearch,
  resolveLocalizedTemplateMeta,
  type TemplateManifestI18nEntry,
} from '@/i18n/locales/templatesLocale'

// In Vitest's node environment, React 19's renderToStaticMarkup reads Zustand's
// frozen getInitialState() snapshot instead of live store mutations. Routing
// useTemplatesStore reads through getState() lets SSR markup assertions reflect
// the localized manifest entries populated by the TemplatesModal test.
vi.mock('@/store/templates', async () => {
  const actual = await vi.importActual<typeof import('@/store/templates')>('@/store/templates')
  const liveHook = Object.assign(
    <T,>(selector?: (state: ReturnType<typeof actual.useTemplatesStore.getState>) => T) =>
      selector ? selector(actual.useTemplatesStore.getState()) : actual.useTemplatesStore.getState(),
    actual.useTemplatesStore,
  )
  return { ...actual, useTemplatesStore: liveHook }
})
import type {
  BackgroundLayer,
  BrandLayer,
  EmojiLayer,
  GroupLayer,
  ImageLayer,
  PhoneLayer,
  ShapeLayer,
  SlideGroup,
  TextLayer,
} from '@/types'
import { Toolbar } from '@/components/toolbar/Toolbar'
import { ToolbarMoreMenu } from '@/components/toolbar/ToolbarMoreMenu'
import { LayersPanel } from '@/components/panels/LayersPanel'
import { PropertiesPanel } from '@/components/panels/PropertiesPanel'
import { SlideNavigator } from '@/components/panels/SlideNavigator'
import { EditingContextBar } from '@/components/canvas/EditingContext'
import { QuickDesignModal } from '@/components/panels/QuickDesignModal'
import { TemplatesModal } from '@/components/panels/TemplatesModal'
import { BackgroundProperties } from '@/components/properties/BackgroundProperties'
import { BrandProperties } from '@/components/properties/BrandProperties'
import { EmojiProperties } from '@/components/properties/EmojiProperties'
import { GroupProperties } from '@/components/properties/GroupProperties'
import { ImageProperties } from '@/components/properties/ImageProperties'
import { PhoneProperties } from '@/components/properties/PhoneProperties'
import { ShapeProperties } from '@/components/properties/ShapeProperties'
import { TextProperties } from '@/components/properties/TextProperties'
import { ContentSyncModal } from '@/components/panels/ContentSyncModal'
import { CreateFormatLayoutModal } from '@/components/panels/CreateFormatLayoutModal'
import { ApiKeysModal } from '@/components/panels/ApiKeysModal'
import { AiProviderSettings } from '@/components/ai/AiProviderSettings'
import { BulkTranslateBar } from '@/pages/localization/BulkTranslateBar'
import { LocaleBar } from '@/pages/localization/LocaleBar'
import { ModeSelector } from '@/pages/localization/ModeSelector'
import { ImageOverrideCell } from '@/pages/localization/ImageOverrideCell'
import { TextOverrideCell } from '@/pages/localization/TextOverrideCell'
import { SlideGroupSection } from '@/pages/localization/SlideGroupSection'
import { PromoteLocaleDialog } from '@/pages/localization/PromoteLocaleDialog'
import type { LocalizableRow } from '@/pages/localization/types'

function collectLeafEntries(obj: unknown, prefix = ''): Array<[string, string]> {
  if (typeof obj === 'string') return [[prefix, obj]]
  if (!obj || typeof obj !== 'object') return []
  return Object.entries(obj).flatMap(([key, value]) =>
    collectLeafEntries(value, prefix ? `${prefix}.${key}` : key),
  )
}

function extractPlaceholders(template: string): string[] {
  return Array.from(template.matchAll(/\{(\w+)\}/g), (match) => match[1]).sort()
}

function DefaultLocaleProbe() {
  const { uiLocale, t } = useStudioLocale()
  return (
    <div data-locale={uiLocale}>
      <span>{t.toolbar.quickDesign}</span>
      <span>{t.modals.quickDesign.applyEdit}</span>
      <span>{t.modals.quickDesign.startEmpty}</span>
    </div>
  )
}

describe('Studio UI i18n dictionaries', () => {
  it('registers all 4 Studio UI locales with complete non-empty dictionary trees', () => {
    expect(STUDIO_UI_LOCALES.map((entry) => entry.code)).toEqual(['en', 'zh', 'ja', 'ko'])

    const enEntries = collectLeafEntries(getStudioDictionary('en'))
    expect(enEntries.length).toBeGreaterThan(200)
    const enKeys = enEntries.map(([key]) => key)

    for (const locale of ['en', 'zh', 'ja', 'ko'] as StudioUiLocale[]) {
      const dict = getStudioDictionary(locale)
      const entries = collectLeafEntries(dict)
      expect(entries.map(([key]) => key)).toEqual(enKeys)
      for (let i = 0; i < entries.length; i += 1) {
        const [key, value] = entries[i]
        expect(value.trim().length, `${locale}:${key} should be non-empty`).toBeGreaterThan(0)
        expect(
          extractPlaceholders(value),
          `${locale}:${key} placeholders must match en`,
        ).toEqual(extractPlaceholders(enEntries[i][1]))
      }
    }
  })

  it('formats interpolated templates and Intl.RelativeTimeFormat timestamps across all 4 locales', () => {
    expect(formatMessage('Accent {index} of {total}', { index: 2, total: 5 })).toBe('Accent 2 of 5')
    expect(formatMessage('Keep {unknown} intact', { known: 'x' })).toBe('Keep {unknown} intact')
    // Single-pass safety: values containing braces are not re-expanded
    expect(formatMessage('Hello {a} {b}', { a: '{b}', b: 'world' })).toBe('Hello {b} world')

    expect(splitMessageTemplate('{action} canvas')).toEqual([
      { type: 'token', key: 'action' },
      { type: 'text', value: ' canvas' },
    ])

    const now = Date.UTC(2026, 4, 10, 12, 0, 0)
    const secsAgo = new Date(now - 30_000).toISOString()
    const minsAgo = new Date(now - 5 * 60_000).toISOString()
    const hoursAgo = new Date(now - 3 * 3_600_000).toISOString()
    const daysAgo = new Date(now - 2 * 86_400_000).toISOString()

    expect(formatRelativeTime(secsAgo, 'en', 'just now', now)).toBe('just now')
    expect(formatRelativeTime(secsAgo, 'zh', '刚刚', now)).toBe('刚刚')
    expect(formatRelativeTime('not-a-date', 'en', 'just now', now)).toBe('')

    const expectedZhMin = new Intl.RelativeTimeFormat('zh', { numeric: 'auto', style: 'narrow' }).format(-5, 'minute')
    const expectedJaHour = new Intl.RelativeTimeFormat('ja', { numeric: 'auto', style: 'narrow' }).format(-3, 'hour')
    const expectedKoDay = new Intl.RelativeTimeFormat('ko', { numeric: 'auto', style: 'narrow' }).format(-2, 'day')

    expect(formatRelativeTime(minsAgo, 'zh', '刚刚', now)).toBe(expectedZhMin)
    expect(formatRelativeTime(hoursAgo, 'ja', 'たった今', now)).toBe(expectedJaHour)
    expect(formatRelativeTime(daysAgo, 'ko', '방금 전', now)).toBe(expectedKoDay)
  })

  it('provides genuinely localized translations for zh, ja, and ko', () => {
    const en = getStudioDictionary('en')
    const zh = getStudioDictionary('zh')
    const ja = getStudioDictionary('ja')
    const ko = getStudioDictionary('ko')

    expect(zh.toolbar.quickDesign).not.toBe(en.toolbar.quickDesign)
    expect(ja.toolbar.quickDesign).not.toBe(en.toolbar.quickDesign)
    expect(ko.toolbar.quickDesign).not.toBe(en.toolbar.quickDesign)

    expect(zh.layers.insert).toBe('插入')
    expect(ja.layers.insert).toBe('挿入')
    expect(ko.layers.insert).toBe('삽입')

    expect(en.properties.mockupCategories.desktop).toBe('Desktop')
    expect(zh.properties.mockupCategories.desktop).toBe('桌面')
    expect(ja.properties.mockupCategories.desktop).toBe('デスクトップ')
    expect(ko.properties.mockupCategories.desktop).toBe('데스크톱')
    expect(zh.context.wearOsFramelessHint).toContain('Wear OS')
    expect(zh.modals.export.sizeUnder1Mb).toContain('OPPO')
    expect(zh.modals.export.exportImages).not.toBe(en.modals.export.exportImages)
  })

  it('maintains 4-locale parity and zero em-dashes for all TemplatesModal keys', () => {
    const requiredNewKeys = [
      'closeAria',
      'footerHintPrefix',
      'footerHintSuffix',
      'exportIntroPrefix',
      'exportIntroSuffix',
      'namePlaceholder',
      'categoryPlaceholder',
      'slideCountOne',
      'slideCountOther',
      'singleSlideOnlyError',
      'replaceCanvasConfirm',
      'applyFailedError',
      'importFailedError',
      'applyLayoutTitle',
      'applyAppearanceTitle',
    ] as const

    const enTemplates = getStudioDictionary('en').modals.templates
    for (const locale of ['en', 'zh', 'ja', 'ko'] as StudioUiLocale[]) {
      const tm = getStudioDictionary(locale).modals.templates
      for (const [, value] of collectLeafEntries(tm)) {
        expect(value, `${locale}:modals.templates must not contain em-dash`).not.toContain('—')
      }
      for (const key of requiredNewKeys) {
        expect(tm[key].trim().length, `${locale}:modals.templates.${key} must be non-empty`).toBeGreaterThan(0)
        if (locale !== 'en') {
          expect(tm[key], `${locale}:modals.templates.${key} should be localized`).not.toBe(enTemplates[key])
        }
      }
      expect(formatMessage(tm.slideCountOne, { count: 1 })).toContain('1')
      expect(formatMessage(tm.slideCountOther, { count: 7 })).toContain('7')
    }
  })

  it('preserves exact English Playwright E2E selector strings on en and when unmounted', () => {
    const en = getStudioDictionary('en')
    expect(en.toolbar.backToToolsTitle).toBe('Back to Home & Quick Tools')
    expect(en.toolbar.quickDesign).toBe('Quick Design')
    expect(en.toolbar.quickPngTitle).toBe('Export the active canvas at its original size')
    expect(en.modals.quickDesign.title).toBe('Quick Design')
    expect(en.modals.quickDesign.applyEdit).toBe('Apply & Edit Design')
    expect(en.modals.quickDesign.startEmpty).toBe('Start with Empty Mockup')
    expect(en.modals.quickDesign.closeAria).toBe('Close quick design')
    expect(en.studio.toggleLayersAria).toBe('Toggle layers panel')
    expect(en.studio.togglePropertiesAria).toBe('Toggle properties panel')
    expect(en.studio.layersSidebarAria).toBe('Layers sidebar')
    expect(en.studio.propertiesSidebarAria).toBe('Properties sidebar')
    expect(en.studio.editorPanelsAria).toBe('Editor panels')
    expect(en.context.canvasFormatAria).toBe('Canvas format')
    expect(en.context.addFormatTitle).toBe('Add a canvas format')
    expect(en.context.createNewLayout).toBe('Create new layout')

    const html = renderToStaticMarkup(<DefaultLocaleProbe />)
    expect(html).toContain('data-locale="en"')
    expect(html).toContain('Quick Design')
    expect(html).toContain('Apply &amp; Edit Design')
    expect(html).toContain('Start with Empty Mockup')
  })
})

describe('Studio UI localized rendering and content-locale isolation', () => {
  it('renders localized Toolbar with language switcher and spaced Settings button across zh/ja/ko', () => {
    const initialContentLocale = useEditorStore.getState().activeLocale

    const renderToolbar = (locale: StudioUiLocale) =>
      renderToStaticMarkup(
        <StudioLocaleProvider locale={locale}>
          <Toolbar
            mode="editor"
            onSetMode={() => {}}
            homeHref={locale === 'en' ? '/' : `/${locale}/`}
            onNavigateHome={() => {}}
          />
          <ToolbarMoreMenu
            defaultOpen
            mode="editor"
            canUndo={false}
            canRedo={false}
            replaceScreenshot={{ disabled: false, working: false, error: null, label: 'Replace', title: 'Replace', onUpload: async () => {} }}
            onUndo={() => {}}
            onRedo={() => {}}
            onOpenCanvasSize={() => {}}
            onOpenProjects={() => {}}
            onOpenTemplates={() => {}}
            onOpenBrandKit={() => {}}
            onTriggerReplaceScreenshot={() => {}}
            onOpenSettings={() => {}}
            onToggleLocalization={() => {}}
            onOpenHelp={() => {}}
          />
        </StudioLocaleProvider>,
      )

    const enHtml = renderToolbar('en')
    expect(enHtml).toContain('title="Back to Home &amp; Quick Tools"')
    expect(enHtml).toContain('Quick Design')
    expect(enHtml).toContain('title="Export the active canvas at its original size"')
    expect(enHtml).toContain('aria-label="Switch Studio UI language"')
    expect(enHtml).toContain('aria-label="Settings"')
    expect(enHtml).toContain('<span>Settings</span>')

    const zhHtml = renderToolbar('zh')
    expect(zhHtml).toContain('工具箱')
    expect(zhHtml).toContain('快速设计')
    expect(zhHtml).toContain('画布尺寸')
    expect(zhHtml).toContain('aria-label="设置"')
    expect(zhHtml).toContain('<span>设置</span>')
    expect(zhHtml).toContain('中文')

    const jaHtml = renderToolbar('ja')
    expect(jaHtml).toContain('ツール')
    expect(jaHtml).toContain('クイック作成')
    expect(jaHtml).toContain('aria-label="設定"')
    expect(jaHtml).toContain('<span>設定</span>')

    const koHtml = renderToolbar('ko')
    expect(koHtml).toContain('도구')
    expect(koHtml).toContain('빠른 디자인')
    expect(koHtml).toContain('aria-label="설정"')
    expect(koHtml).toContain('<span>설정</span>')

    // Rendering Studio in any UI locale must never mutate project content activeLocale
    expect(useEditorStore.getState().activeLocale).toBe(initialContentLocale)
  })

  it('renders localized Panels, EditingContextBar, SlideNavigator, and QuickDesignModal without mutating activeLocale', () => {
    const initialContentLocale = useEditorStore.getState().activeLocale
    const stageRef = createRef<null>()

    const zhHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="zh">
        <EditingContextBar />
        <LayersPanel />
        <PropertiesPanel />
        <SlideNavigator
          thumbnails={{}}
          staleGroupIds={new Set()}
          stageRef={stageRef}
          onCaptureThumbnail={() => {}}
          onOpenPreview={() => {}}
        />
        <QuickDesignModal open onClose={() => {}} />
      </StudioLocaleProvider>,
    )

    expect(zhHtml).toContain('规格')
    expect(zhHtml).toContain('插入')
    expect(zhHtml).toContain('图层')
    expect(zhHtml).toContain('属性')
    expect(zhHtml).toContain('画布页')
    expect(zhHtml).toContain('预览全部')
    expect(zhHtml).toContain('从空白样机开始')

    const jaHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="ja">
        <LayersPanel />
        <PropertiesPanel />
      </StudioLocaleProvider>,
    )
    expect(jaHtml).toContain('挿入')
    expect(jaHtml).toContain('レイヤー')
    expect(jaHtml).toContain('プロパティ')

    const koHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="ko">
        <LayersPanel />
        <PropertiesPanel />
      </StudioLocaleProvider>,
    )
    expect(koHtml).toContain('삽입')
    expect(koHtml).toContain('레이어')
    expect(koHtml).toContain('속성')

    expect(useEditorStore.getState().activeLocale).toBe(initialContentLocale)
  })

  it('renders localized property sub-panels, AI settings, sync/format modals, and localization views across zh/ja/ko', () => {
    const baseCommon = { x: 0, y: 0, rotation: 0, opacity: 1, visible: true, locked: false }
    const bgLayer: BackgroundLayer = {
      ...baseCommon,
      id: 'bg-1',
      name: 'Background',
      type: 'background',
      fill: '#141417',
      accents: [{ color: '#e76536', opacity: 0.3, cx: 50, cy: 50, rx: 300, ry: 300 }],
    }
    const brandLayer: BrandLayer = {
      ...baseCommon,
      id: 'brand-1',
      name: 'Brand',
      type: 'brand',
      appName: 'Moklu',
      logoSize: 48,
      nameColor: '#ffffff',
      nameFontSize: 24,
      nameFontFamily: 'Inter',
      nameFontWeight: 700,
      direction: 'row',
      gap: 12,
    }
    const emojiLayer: EmojiLayer = {
      ...baseCommon,
      id: 'emoji-1',
      name: 'Emoji',
      type: 'emoji',
      emoji: '🚀',
      fontSize: 64,
    }
    const imageLayer: ImageLayer = {
      ...baseCommon,
      id: 'img-1',
      name: 'Photo',
      type: 'image',
      src: 'data:image/png;base64,AAA',
      width: 200,
      height: 200,
      cornerRadius: 16,
    }
    const phoneLayer: PhoneLayer = {
      ...baseCommon,
      id: 'phone-1',
      name: 'Device',
      type: 'phone',
      model: 'iphone-16-pro-plain',
      scale: 1,
      screenshotFit: 'cover',
      screenshotOffsetX: 0,
      screenshotOffsetY: 0,
    }
    const desktopLayer: PhoneLayer = {
      ...phoneLayer,
      id: 'desktop-1',
      model: 'macbook-pro',
      frameFinish: 'silver',
    }
    const shapeLayer: ShapeLayer = {
      ...baseCommon,
      id: 'shape-1',
      name: 'Rect',
      type: 'shape',
      shapeType: 'rect',
      width: 200,
      height: 100,
      fill: '#e76536',
      cornerRadius: 12,
    }
    const textLayer: TextLayer = {
      ...baseCommon,
      id: 'text-1',
      name: 'Headline',
      type: 'text',
      text: 'Hello',
      fontFamily: 'Inter',
      fontSize: 48,
      fontWeight: 700,
      fill: '#ffffff',
      letterSpacing: 0,
      lineHeight: 1.2,
      align: 'center',
      height: 120,
    }
    const groupLayer: GroupLayer = {
      ...baseCommon,
      id: 'group-1',
      name: 'Group',
      type: 'group',
      children: [textLayer],
    }
    const slideGroup: SlideGroup = {
      id: 'sg-1',
      name: 'Slide 1',
      numSlides: 1,
      slideWidth: 1320,
      slideHeight: 2868,
      layers: [bgLayer, textLayer, imageLayer],
      slideNames: ['slide-1'],
    }
    const textRow: LocalizableRow = {
      slideGroupId: slideGroup.id,
      slideGroupName: slideGroup.name,
      layerId: textLayer.id,
      layerName: textLayer.name,
      layerType: 'text',
      depth: 0,
      containerGroupId: null,
      defaultText: textLayer.text,
      layer: textLayer,
    }
    const imageRow: LocalizableRow = {
      slideGroupId: slideGroup.id,
      slideGroupName: slideGroup.name,
      layerId: imageLayer.id,
      layerName: imageLayer.name,
      layerType: 'image',
      depth: 0,
      containerGroupId: null,
      defaultImageRef: imageLayer.src,
      layer: imageLayer,
    }

    const renderSurface = (locale: StudioUiLocale) =>
      renderToStaticMarkup(
        <StudioLocaleProvider locale={locale}>
          <BackgroundProperties layer={bgLayer} />
          <BrandProperties layer={brandLayer} />
          <EmojiProperties layer={emojiLayer} />
          <GroupProperties layer={groupLayer} />
          <ImageProperties layer={imageLayer} />
          <PhoneProperties layer={phoneLayer} />
          <PhoneProperties layer={desktopLayer} />
          <ShapeProperties layer={shapeLayer} />
          <TextProperties layer={textLayer} />
          <ContentSyncModal open onClose={() => {}} />
          <CreateFormatLayoutModal open targetFormatId="ipad-13" onClose={() => {}} />
          <ApiKeysModal open onClose={() => {}} />
          <AiProviderSettings />
          <BulkTranslateBar
            nonDefaultLocales={['ja']}
            bulkEligibleCount={2}
            hasApiKey={false}
            isBulkRunning={false}
            overwriteExisting={false}
            setOverwriteExisting={() => {}}
            onBulkTranslate={() => {}}
            bulkCancelRef={{ current: false }}
            onOpenAiSettings={() => {}}
          />
          <LocaleBar
            locales={['en', 'ja']}
            defaultLocale="en"
            activeLocale="ja"
            progressByLocale={new Map([['ja', { complete: 1, total: 2 }]])}
            showDefaultLocalePicker={false}
            showAddLocale={false}
            defaultLocaleAnchorRef={{ current: null }}
            addLocaleAnchorRef={{ current: null }}
            onPreview={() => {}}
            onBack={() => {}}
            setActiveLocale={() => {}}
            setShowDefaultLocalePicker={() => {}}
            setShowAddLocale={() => {}}
            handleRemoveLocale={() => {}}
            handleDefaultLocaleChange={() => {}}
            addLocale={() => {}}
            setAddLocaleOpen={() => {}}
          />
          <ModeSelector layer={textLayer} onUpdate={() => {}} />
          <ImageOverrideCell
            row={imageRow}
            locale="ja"
            defaultLocale="en"
            activeLocale="ja"
            getAsset={() => undefined}
            onUpload={() => {}}
            onClear={() => {}}
          />
          <TextOverrideCell
            row={textRow}
            locale="ja"
            defaultLocale="en"
            activeLocale="ja"
            backgroundPreview={{ style: { backgroundColor: '#18181f' } }}
            cellStatus="idle"
            toolbarSlot={null}
            onEditingChange={() => {}}
            updateBaseLayer={() => {}}
            setLocaleContent={() => {}}
            clearLocaleContent={() => {}}
            onAiTranslate={() => {}}
          />
          <SlideGroupSection
            slideGroup={slideGroup}
            rows={[textRow, imageRow]}
            collapsed={false}
            onToggleCollapse={() => {}}
            activeLocale="ja"
            defaultLocale="en"
            brandColors={[]}
            locales={['en', 'ja']}
            gridTemplateColumns="260px 280px 280px"
            cellStatus={new Map()}
            cellError={new Map()}
            previewOverrides={new Map()}
            lostFormattingCells={new Set()}
            toolbarSlotEl={null}
            onSingleAiTranslate={() => {}}
            onNavigateToLayer={() => {}}
            onModeUpdate={() => {}}
            updateLayerInSlideGroup={() => {}}
            setLocaleContent={() => {}}
            clearLocaleContent={() => {}}
            getAsset={() => undefined}
            openUploadPicker={() => {}}
            setEditingTextCell={() => {}}
            scrollContainerRef={() => {}}
            onHorizontalScroll={() => {}}
          />
          <PromoteLocaleDialog
            open
            locale="ja"
            currentDefaultLocale="en"
            complete={1}
            total={2}
            incompleteLabels={['Slide 1 · Headline']}
            remainingCount={0}
            onCancel={() => {}}
            onConfirm={() => {}}
          />
        </StudioLocaleProvider>,
      )

    const zhHtml = renderSurface('zh')
    expect(zhHtml).toContain('背景类型')
    expect(zhHtml).toContain('应用名称')
    expect(zhHtml).toContain('表情符号')
    expect(zhHtml).toContain('已选中编组')
    expect(zhHtml).toContain('圆角半径')
    expect(zhHtml).toContain('形状类型')
    expect(zhHtml).toContain('水平对齐')
    expect(zhHtml).toContain('从其他布局同步内容')
    expect(zhHtml).toContain('AI 服务商')
    expect(zhHtml).toContain('批量 AI 翻译：')
    expect(zhHtml).toContain('语言列表')
    expect(zhHtml).toContain('将该语言设为默认语言')
    for (const cat of ['browser', 'phone', 'tablet', 'desktop', 'watch', 'screen']) {
      expect(zhHtml).toContain(`data-testid="studio-mockup-category-${cat}"`)
    }
    expect(zhHtml).toContain('data-testid="studio-orientation-control"')
    expect(zhHtml).toContain('data-testid="studio-cutout-control"')
    expect(zhHtml).toContain('data-testid="studio-finish-control"')
    expect(zhHtml).toContain('设备方向')
    expect(zhHtml).toContain('机身材质')
    // Legacy iphone-16-pro-plain normalizes to iphone-16-pro with cutout switch unchecked.
    expect(zhHtml).toContain('value="iphone-16-pro"')
    expect(zhHtml).not.toContain('value="iphone-16-pro-plain"')
    expect(zhHtml).toContain('value="macbook-pro"')

    const jaHtml = renderSurface('ja')
    expect(jaHtml).toContain('背景タイプ')
    expect(jaHtml).toContain('図形の種類')
    expect(jaHtml).toContain('画面の向き')
    expect(jaHtml).toContain('フレーム仕上げ')
    expect(jaHtml).toContain('AI プロバイダ')
    expect(jaHtml).toContain('一括 AI 翻訳：')
    expect(jaHtml).toContain('この言語を既定に昇格')

    const koHtml = renderSurface('ko')
    expect(koHtml).toContain('배경 유형')
    expect(koHtml).toContain('도형 유형')
    expect(koHtml).toContain('기기 방향')
    expect(koHtml).toContain('프레임 마감')
    expect(koHtml).toContain('AI 공급자')
    expect(koHtml).toContain('일괄 AI 번역:')
    expect(koHtml).toContain('기본 언어로 승격')
  })

  it('renders TemplatesModal fully localized in zh with WebP thumbnail cards, fallback cards, and bilingual search', () => {
    const previousTemplatesState = useTemplatesStore.getState()
    const harmonyEntry: TemplateManifestEntry & TemplateManifestI18nEntry = {
      slug: 'harmony-multi-device',
      name: 'HarmonyOS & CN Store Multi-Device',
      description: 'Store-compliant Chinese Android & HarmonyOS NEXT kit with Foldable spread.',
      category: 'Multi-Device',
      thumbnail: '/templates/thumbs/harmony-multi-device.webp',
      file: '/templates/harmony-multi-device.template.json',
      slides: 3,
      previewSize: '1080×1920',
      i18n: {
        zh: {
          name: '鸿蒙与国内安卓多设备套装',
          description: '符合华为、OPPO、vivo 规范的直板与折叠屏多设备套图。',
          category: '多设备',
        },
        ja: {
          name: 'HarmonyOS マルチデバイスセット',
          description: '折りたたみ端末を含むマルチデバイス構成。',
          category: 'マルチデバイス',
        },
        ko: {
          name: 'HarmonyOS 멀티 디바이스 키트',
          description: '폴더블 포함 멀티 디바이스 구성.',
          category: '멀티 디바이스',
        },
      },
    }
    const fallbackEntry: TemplateManifestEntry & TemplateManifestI18nEntry = {
      slug: 'minimal-fallback',
      name: 'Minimal Fallback',
      description: 'Clean single-slide hero without a thumbnail.',
      category: 'Productivity',
      file: '/templates/minimal-fallback.template.json',
      slides: 1,
      previewSize: '1290×2796',
      i18n: {
        zh: {
          name: '极简无缩略图卡片',
          description: '无缩略图时展示的本地化回退卡片。',
          category: '效率',
        },
      },
    }

    try {
      useTemplatesStore.setState({
        manifest: [harmonyEntry, fallbackEntry],
        loading: false,
        error: null,
      })

      const zhHtml = renderToStaticMarkup(
        <StudioLocaleProvider locale="zh">
          <TemplatesModal open onClose={() => {}} />
        </StudioLocaleProvider>,
      )

      expect(zhHtml).not.toContain('Add templates to')
      expect(zhHtml).not.toContain('Import template')
      expect(zhHtml).not.toContain('Use template composition')
      expect(zhHtml).not.toContain(' slides')
      expect(zhHtml).toContain('将模板放入 ')
      expect(zhHtml).toContain('public/templates/')
      expect(zhHtml).toContain(' 即可在模板库中展示')
      expect(zhHtml).toContain('aria-label="关闭模板库"')
      expect(zhHtml).toContain('title="使用模板排版构图，同时保留当前主截图"')
      expect(zhHtml).toContain('<option value="Multi-Device">多设备</option>')
      expect(zhHtml).toContain('<option value="Productivity">效率</option>')
      expect(zhHtml).toContain('src="/templates/thumbs/harmony-multi-device.webp"')
      expect(zhHtml).toContain('alt="鸿蒙与国内安卓多设备套装"')
      expect(zhHtml).toContain('loading="lazy"')
      expect(zhHtml).toContain('鸿蒙与国内安卓多设备套装')
      expect(zhHtml).toContain('符合华为、OPPO、vivo 规范的直板与折叠屏多设备套图。')
      expect(zhHtml).toContain('3 张画布 · 1080×1920')
      expect(zhHtml).toContain('极简无缩略图卡片')
      expect(zhHtml).toContain('1 张画布')

      // Fallback to canonical English when a locale entry is omitted
      expect(resolveLocalizedTemplateMeta(fallbackEntry, 'ko')).toEqual({
        displayName: 'Minimal Fallback',
        displayDescription: 'Clean single-slide hero without a thumbnail.',
        displayCategory: 'Productivity',
      })

      // Bilingual search in zh matches both localized Chinese and canonical English terms
      expect(matchesTemplateSearch(harmonyEntry, 'zh', '鸿蒙')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', 'harmonyos')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', '多设备')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', 'multi-device')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', '折叠屏')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', 'foldable')).toBe(true)
      expect(matchesTemplateSearch(harmonyEntry, 'zh', 'finance')).toBe(false)
    } finally {
      useTemplatesStore.setState({
        manifest: previousTemplatesState.manifest,
        loading: previousTemplatesState.loading,
        error: previousTemplatesState.error,
      })
    }
  })
})
