/**
 * [INPUT]: depends on vitest, react-dom/server renderToStaticMarkup, StudioLocaleProvider from @/i18n, useEditorStore from @/store, useAssetStore from @/store/assets, PhoneLayer/ImageLayer/SlideGroup from @/types, LocalizationView from ../LocalizationView, ImageOverrideCell, SlideGroupSection, and LocalizableRow from ./types
 * [OUTPUT]: Vitest suite covering ImageOverrideCell loaded/missing/fallback/empty/skipped states, SlideGroupSection thumbnail & geometric icon polish, and LocalizationView reactive asset store hydration
 * [POS]: automated UI regression test for localization image thumbnails within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { StudioLocaleProvider } from '@/i18n'
import { useEditorStore } from '@/store'
import { useAssetStore } from '@/store/assets'
import type { ImageLayer, PhoneLayer, SlideGroup } from '@/types'
import { LocalizationView } from '../LocalizationView'
import { ImageOverrideCell } from './ImageOverrideCell'
import { SlideGroupSection } from './SlideGroupSection'
import type { LocalizableRow } from './types'

const SAMPLE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

function makePhoneRow(overrides: Partial<PhoneLayer> = {}): LocalizableRow {
  const layer: PhoneLayer = {
    id: 'phone-1',
    name: 'App Screen',
    type: 'phone',
    x: 0,
    y: 0,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    model: 'iphone-16-pro',
    scale: 1,
    screenshotFit: 'cover',
    screenshotOffsetX: 0,
    screenshotOffsetY: 0,
    ...overrides,
  }
  return {
    slideGroupId: 'sg-1',
    slideGroupName: 'Hero Slide',
    layerId: layer.id,
    layerName: layer.name,
    layerType: 'phone',
    depth: 0,
    containerGroupId: null,
    defaultImageRef: layer.screenshotPath ?? layer.screenshotDataUrl,
    layer,
  }
}

function makeImageRow(overrides: Partial<ImageLayer> = {}): LocalizableRow {
  const layer: ImageLayer = {
    id: 'img-1',
    name: 'Hero Photo',
    type: 'image',
    x: 0,
    y: 0,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    src: '',
    width: 600,
    height: 400,
    cornerRadius: 12,
    ...overrides,
  }
  return {
    slideGroupId: 'sg-1',
    slideGroupName: 'Hero Slide',
    layerId: layer.id,
    layerName: layer.name,
    layerType: 'image',
    depth: 0,
    containerGroupId: null,
    defaultImageRef: layer.src,
    layer,
  }
}

describe('ImageOverrideCell & LocalizationView thumbnail rendering', () => {
  beforeEach(() => {
    useEditorStore.getState().resetProject()
    useAssetStore.getState().clearAssets()
  })

  it('renders a 64x64 clickable preview thumbnail with cleaned filename when asset resolves', () => {
    const row = makePhoneRow({ screenshotPath: '7HL6VqF1hH-556shots_so.png' })
    const html = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <ImageOverrideCell
          row={row}
          locale="en"
          defaultLocale="en"
          activeLocale="en"
          getAsset={(key) => (key === '7HL6VqF1hH-556shots_so.png' ? SAMPLE_PNG : undefined)}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )

    expect(html).toContain(`src="${SAMPLE_PNG}"`)
    expect(html).toContain('h-16 w-16')
    expect(html).toContain('object-contain')
    expect(html).toContain('title="Preview image"')
    expect(html).toContain('556shots_so.png')
    expect(html).toContain('title="7HL6VqF1hH-556shots_so.png"')
    expect(html).toContain('Base image')
    expect(html).not.toContain('Asset missing')
  })

  it('falls back to inline screenshotDataUrl when screenshotPath is absent from AssetStore', () => {
    const row = makePhoneRow({
      screenshotPath: 'dYojbCfdOk-截屏 2026-08-21.png',
      screenshotDataUrl: SAMPLE_PNG,
    })
    const html = renderToStaticMarkup(
      <StudioLocaleProvider locale="zh">
        <ImageOverrideCell
          row={row}
          locale="en"
          defaultLocale="en"
          activeLocale="en"
          getAsset={() => undefined}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )

    expect(html).toContain(`src="${SAMPLE_PNG}"`)
    expect(html).toContain('截屏 2026-08-21.png')
    expect(html).toContain('title="查看大图"')
    expect(html).not.toContain('图片资源缺失')
  })

  it('never renders a broken <img> when an asset key cannot be resolved and exposes a Re-upload button', () => {
    const row = makeImageRow({ src: '7HL6VqF1hH-556shots_so.png' })
    const enHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <ImageOverrideCell
          row={row}
          locale="en"
          defaultLocale="en"
          activeLocale="en"
          getAsset={() => undefined}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )

    expect(enHtml).not.toContain('<img')
    expect(enHtml).toContain('<svg')
    expect(enHtml).toContain('556shots_so.png')
    expect(enHtml).toContain('Asset missing')
    expect(enHtml).toContain('Re-upload')

    const zhHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="zh">
        <ImageOverrideCell
          row={row}
          locale="en"
          defaultLocale="en"
          activeLocale="en"
          getAsset={() => undefined}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )
    expect(zhHtml).not.toContain('<img')
    expect(zhHtml).toContain('图片资源缺失')
    expect(zhHtml).toContain('重新上传')
  })

  it('renders balanced empty and skipped states without broken images', () => {
    const emptyRow = makePhoneRow()
    const emptyHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <ImageOverrideCell
          row={emptyRow}
          locale="ja"
          defaultLocale="en"
          activeLocale="ja"
          getAsset={() => undefined}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )
    expect(emptyHtml).not.toContain('<img')
    expect(emptyHtml).toContain('+ Upload')
    expect(emptyHtml).toContain('Missing')

    const skippedRow = makePhoneRow({ localizationMode: 'skip' })
    const skippedHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <ImageOverrideCell
          row={skippedRow}
          locale="ja"
          defaultLocale="en"
          activeLocale="ja"
          getAsset={() => undefined}
          onUpload={() => {}}
          onClear={() => {}}
        />
      </StudioLocaleProvider>,
    )
    expect(skippedHtml).toContain('Skipped')
  })

  it('renders SlideGroupSection with index badge, preview thumbnail, Geist sans title, and SVG icons', () => {
    const phoneRow = makePhoneRow({ screenshotPath: '7HL6VqF1hH-556shots_so.png' })
    const slideGroup: SlideGroup = {
      id: 'sg-1',
      name: 'Moklu Canvas',
      numSlides: 1,
      slideWidth: 1600,
      slideHeight: 900,
      layers: [phoneRow.layer],
      slideNames: ['slide-1'],
    }
    const html = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <SlideGroupSection
          slideGroup={slideGroup}
          slideIndex={2}
          thumbnailDataUrl={SAMPLE_PNG}
          rows={[phoneRow]}
          collapsed={false}
          onToggleCollapse={() => {}}
          activeLocale="en"
          defaultLocale="en"
          brandColors={[]}
          locales={['en']}
          gridTemplateColumns="260px 280px"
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
          getAsset={() => SAMPLE_PNG}
          openUploadPicker={() => {}}
          setEditingTextCell={() => {}}
          scrollContainerRef={() => {}}
          onHorizontalScroll={() => {}}
        />
      </StudioLocaleProvider>,
    )

    expect(html).toContain('>02<')
    expect(html).toContain('Moklu Canvas')
    expect(html).toContain(`src="${SAMPLE_PNG}"`)
    expect(html).not.toContain('Iowan Old Style')
    expect(html).not.toContain('📱')
    expect(html).not.toContain('🖼')
    expect(html).not.toContain('▾')
    expect(html).not.toContain('▸')
  })

  it('renders LocalizationView cleanly and resolves thumbnails reactively across useAssetStore hydration', async () => {
    const assetKey = '7HL6VqF1hH-556shots_so.png'
    const phoneRow = makePhoneRow({ screenshotPath: assetKey })
    const sg: SlideGroup = {
      id: 'sg-hydrated',
      name: 'Moklu Canvas',
      numSlides: 1,
      slideWidth: 1200,
      slideHeight: 900,
      layers: [phoneRow.layer],
      slideNames: ['slide-1'],
    }

    // LocalizationView mounts cleanly with thumbnails prop and geometric icons (no 🌐 emoji)
    const viewHtml = renderToStaticMarkup(
      <StudioLocaleProvider locale="en">
        <LocalizationView
          embedded
          onBack={() => {}}
          thumbnails={{ [sg.id]: [SAMPLE_PNG] }}
        />
      </StudioLocaleProvider>,
    )
    expect(viewHtml).toContain('>01<')
    expect(viewHtml).not.toContain('🌐')

    // Track reactive useAssetStore.assets selector updates vs static getAsset function ref
    const initialAssetsRef = useAssetStore.getState().assets
    const initialGetAssetRef = useAssetStore.getState().getAsset
    let assetsChangedCount = 0
    const unsub = useAssetStore.subscribe((state, prev) => {
      if (state.assets !== prev.assets) assetsChangedCount += 1
    })

    const renderFromStore = () => {
      const assets = useAssetStore.getState().assets
      const getAsset = (key: string) => (key ? assets[key]?.dataUrl : undefined)
      return renderToStaticMarkup(
        <StudioLocaleProvider locale="en">
          <SlideGroupSection
            slideGroup={sg}
            slideIndex={1}
            thumbnailDataUrl={SAMPLE_PNG}
            rows={[phoneRow]}
            collapsed={false}
            onToggleCollapse={() => {}}
            activeLocale="en"
            defaultLocale="en"
            brandColors={[]}
            locales={['en']}
            gridTemplateColumns="260px 280px"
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
            getAsset={getAsset}
            openUploadPicker={() => {}}
            setEditingTextCell={() => {}}
            scrollContainerRef={() => {}}
            onHorizontalScroll={() => {}}
          />
        </StudioLocaleProvider>,
      )
    }

    try {
      // Before hydration: missing-asset fallback without broken <img> in cell
      const beforeHtml = renderFromStore()
      expect(beforeHtml).toContain('>01<')
      expect(beforeHtml).toContain('Moklu Canvas')
      expect(beforeHtml).toContain('556shots_so.png')
      expect(beforeHtml).toContain('Asset missing')
      expect(beforeHtml).toContain('Re-upload')

      // Hydrate asset store asynchronously (simulating IDB hydration)
      await useAssetStore.getState().hydrateProject('proj-loc-test', { [assetKey]: SAMPLE_PNG })
      expect(assetsChangedCount).toBeGreaterThan(0)
      expect(useAssetStore.getState().assets).not.toBe(initialAssetsRef)
      expect(useAssetStore.getState().getAsset).toBe(initialGetAssetRef)

      // After hydration: thumbnail resolves to the hydrated dataUrl
      const afterHtml = renderFromStore()
      expect(afterHtml).toContain(`src="${SAMPLE_PNG}"`)
      expect(afterHtml).toContain('title="Preview image"')
      expect(afterHtml).not.toContain('Asset missing')
    } finally {
      unsub()
    }
  })
})
