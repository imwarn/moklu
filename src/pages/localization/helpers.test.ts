/**
 * [INPUT]: depends on vitest, PhoneLayer/ImageLayer from @/types, LocalizableRow from ./types, and buildLocaleAssetKey/getFileLabel/isRenderableImageSrc/resolveLocalizationImage from ./helpers
 * [OUTPUT]: Vitest unit suite verifying locale asset key generation, safe renderable image src checks, localization image resolution with screenshotDataUrl fallback, and clean file label prefix stripping
 * [POS]: automated unit test within src/pages/localization
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, it, expect } from 'vitest'
import type { ImageLayer, PhoneLayer } from '@/types'
import {
  buildLocaleAssetKey,
  getFileLabel,
  isRenderableImageSrc,
  resolveLocalizationImage,
} from './helpers'
import type { LocalizableRow } from './types'

function makePhoneRow(overrides: Partial<PhoneLayer> = {}): LocalizableRow {
  const layer: PhoneLayer = {
    id: 'phone-1',
    name: 'Device',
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
    slideGroupName: 'Slide 1',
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
    width: 400,
    height: 300,
    cornerRadius: 0,
    ...overrides,
  }
  return {
    slideGroupId: 'sg-1',
    slideGroupName: 'Slide 1',
    layerId: layer.id,
    layerName: layer.name,
    layerType: 'image',
    depth: 0,
    containerGroupId: null,
    defaultImageRef: layer.src,
    layer,
  }
}

describe('localization helpers', () => {
  it('builds locale asset keys', () => {
    expect(buildLocaleAssetKey('es', 'grp1', 'lyr1', 'screenshot.png'))
      .toBe('locale::es::grp1::lyr1::screenshot.png')
  })

  it('extracts file labels from locale asset keys', () => {
    const key = buildLocaleAssetKey('es', 'grp1', 'lyr1', 'screenshot.png')
    expect(getFileLabel(key)).toBe('screenshot.png')
    expect(getFileLabel('locale::pt-br::g::l::home_hero.png')).toBe('home_hero.png')
  })

  it('returns friendly labels for embedded and missing images', () => {
    expect(getFileLabel('data:image/png;base64,AAA')).toBe('Embedded image')
    expect(getFileLabel(undefined)).toBe('No image')
    expect(getFileLabel('data:image/png;base64,AAA', { embeddedImage: '内嵌图片' })).toBe('内嵌图片')
    expect(getFileLabel(undefined, { noImage: '无图片' })).toBe('无图片')
  })

  it('extracts file labels from plain paths and strips generated prefixes cleanly', () => {
    expect(getFileLabel('assets/foo/bar.png')).toBe('bar.png')
    expect(getFileLabel('7HL6VqF1hH-556shots_so.png')).toBe('556shots_so.png')
    expect(getFileLabel('dYojbCfdOk-截屏 2026-08-21.png')).toBe('截屏 2026-08-21.png')
    expect(getFileLabel('handoff-redact-aB3dE5gH-blur')).toBe('blur')
    expect(getFileLabel('handoff-redact-aB3dE5gH-spotlight')).toBe('spotlight')
    expect(getFileLabel('handoff-7HL6VqF1hH-hero-shot')).toBe('hero-shot')
    expect(getFileLabel('screenshot-01.png')).toBe('screenshot-01.png')
  })

  it('validates renderable image srcs and rejects bare asset keys', () => {
    expect(isRenderableImageSrc('data:image/png;base64,AAA')).toBe(true)
    expect(isRenderableImageSrc('data:image/webp;base64,BBB')).toBe(true)
    expect(isRenderableImageSrc('blob:https://moklu.app/1234')).toBe(true)
    expect(isRenderableImageSrc('https://cdn.moklu.app/shot.png')).toBe(true)
    expect(isRenderableImageSrc('http://localhost:5173/shot.png')).toBe(true)
    expect(isRenderableImageSrc('/templates/thumbs/hero.png')).toBe(true)

    expect(isRenderableImageSrc(undefined)).toBe(false)
    expect(isRenderableImageSrc('')).toBe(false)
    expect(isRenderableImageSrc('   ')).toBe(false)
    expect(isRenderableImageSrc('7HL6VqF1hH-556shots_so.png')).toBe(false)
    expect(isRenderableImageSrc('handoff-7HL6VqF1hH-hero')).toBe(false)
    expect(isRenderableImageSrc('handoff-redact-aB3dE5gH-blur')).toBe(false)
    expect(isRenderableImageSrc('shot-1.png')).toBe(false)
    expect(isRenderableImageSrc('locale::ja::sg1::l1::hero.png')).toBe(false)
    expect(isRenderableImageSrc('assets/foo/bar.png')).toBe(false)
    expect(isRenderableImageSrc('//cdn.example.com/a.png')).toBe(false)
    expect(isRenderableImageSrc('data:text/plain;base64,AAA')).toBe(false)
  })

  it('resolves phone images from asset store and falls back to screenshotDataUrl when store misses', () => {
    const dataUrl = 'data:image/png;base64,INLINE'
    const storeUrl = 'data:image/png;base64,STORE'

    // 1. Asset store hit takes precedence
    const rowWithBoth = makePhoneRow({
      screenshotPath: '7HL6VqF1hH-556shots_so.png',
      screenshotDataUrl: dataUrl,
    })
    expect(
      resolveLocalizationImage(rowWithBoth, 'en', 'en', (k) => (k === '7HL6VqF1hH-556shots_so.png' ? storeUrl : undefined)),
    ).toEqual({
      ref: '7HL6VqF1hH-556shots_so.png',
      src: storeUrl,
      isMissingAsset: false,
    })

    // 2. Asset store miss falls back to inline screenshotDataUrl while keeping clean ref
    expect(
      resolveLocalizationImage(rowWithBoth, 'en', 'en', () => undefined),
    ).toEqual({
      ref: '7HL6VqF1hH-556shots_so.png',
      src: dataUrl,
      isMissingAsset: false,
    })

    // 3. Asset store miss and no inline dataUrl reports missing asset cleanly (never returns raw key as src)
    const rowMissing = makePhoneRow({
      screenshotPath: '7HL6VqF1hH-556shots_so.png',
    })
    expect(
      resolveLocalizationImage(rowMissing, 'en', 'en', () => undefined),
    ).toEqual({
      ref: '7HL6VqF1hH-556shots_so.png',
      src: undefined,
      isMissingAsset: true,
    })

    // 4. Empty phone layer has neither ref nor missing flag
    expect(
      resolveLocalizationImage(makePhoneRow(), 'en', 'en', () => undefined),
    ).toEqual({
      ref: undefined,
      src: undefined,
      isMissingAsset: false,
    })
  })

  it('resolves image layers and non-default locale overrides safely', () => {
    const jaKey = buildLocaleAssetKey('ja', 'sg-1', 'img-1', 'banner_ja.png')
    const jaUrl = 'data:image/png;base64,JA'
    const row = makeImageRow({
      src: 'handoff-7HL6VqF1hH-banner',
      localeContent: {
        en: { src: 'handoff-7HL6VqF1hH-banner' },
        ja: { src: jaKey },
        ko: { src: 'missing-ko-key.png' },
      },
    })

    expect(resolveLocalizationImage(row, 'en', 'en', () => undefined)).toEqual({
      ref: 'handoff-7HL6VqF1hH-banner',
      src: undefined,
      isMissingAsset: true,
    })

    expect(
      resolveLocalizationImage(row, 'ja', 'en', (k) => (k === jaKey ? jaUrl : undefined)),
    ).toEqual({
      ref: jaKey,
      src: jaUrl,
      isMissingAsset: false,
    })

    expect(resolveLocalizationImage(row, 'ko', 'en', () => undefined)).toEqual({
      ref: 'missing-ko-key.png',
      src: undefined,
      isMissingAsset: true,
    })

    expect(resolveLocalizationImage(row, 'zh', 'en', () => undefined)).toEqual({
      ref: undefined,
      src: undefined,
      isMissingAsset: false,
    })
  })
})
