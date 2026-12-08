/**
 * [INPUT]: depends on describe, expect, it from vitest; PhoneLayer, SlideGroup, and Template from @/types; makeQuickLayers from @/utils/quickDesign; applyTemplateToCanvas, findScreenshotTarget, and findSecondaryScreenshotTarget from ./templateSlots
 * [OUTPUT]: Vitest unit test suite verifying primary and secondary screenshot slot discovery and scaled multi-device template binding
 * [POS]: unit test companion for src/utils/templateSlots.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, expect, it } from 'vitest'
import type { PhoneLayer, SlideGroup, Template } from '@/types'
import { makeQuickLayers } from '@/utils/quickDesign'
import { applyTemplateToCanvas, findScreenshotTarget, findSecondaryScreenshotTarget } from './templateSlots'

const sourceCanvas = (): SlideGroup => {
  const layers = makeQuickLayers([], 'wide', 'aurora', 'browser-chrome')
  if (layers[1].type !== 'phone') throw new Error('missing mockup')
  layers[1].screenshotPath = 'screenshot-A.png'
  layers[1].screenshotDataUrl = 'data:image/png;base64,ZmFrZQ=='
  layers[1].browserChrome = { title: 'My app', address: 'https://moklu.app', theme: 'light' }
  return {
    id: 'canvas-1', name: 'Current', numSlides: 1, slideWidth: 1600,
    slideHeight: 900, slideNames: ['moklu'], layers,
  }
}

const sampleTemplate = (): Template => ({
  id: 't1', name: 'Test', description: 'Test style', kind: 'template',
  schemaVersion: 1, slideGroups: [{
    name: 'Demo', numSlides: 1, slideWidth: 1080, slideHeight: 1920,
    slideNames: ['slide-01'], layers: makeQuickLayers([], 'portrait', 'warm', 'iphone-16-pro'),
  }],
})

const multiDeviceTemplate = (): Template => {
  const baseLayers = makeQuickLayers([], 'wide', 'midnight', 'macbook-pro', 'cover', {
    frameFinish: 'silver',
    showCameraCutout: true,
  })
  const primary = baseLayers[1] as PhoneLayer
  const secondary: PhoneLayer = {
    id: 'tpl-secondary',
    name: 'iPhone Companion',
    type: 'phone',
    x: 120,
    y: 360,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    model: 'iphone-16-pro',
    scale: 0.6,
    frameFinish: 'silver',
    showCameraCutout: true,
    showStatusBar: true,
    statusBarTheme: 'dark',
    templateSlot: 'secondary-screenshot',
    screenshotFit: 'cover',
    screenshotOffsetX: 0,
    screenshotOffsetY: 0,
  }
  return {
    id: 't-multi',
    name: 'Multi Device Hero',
    description: 'MacBook Pro + iPhone duo',
    kind: 'template',
    schemaVersion: 1,
    slideGroups: [{
      name: 'Mac + iPhone',
      numSlides: 1,
      slideWidth: 1600,
      slideHeight: 900,
      slideNames: ['hero'],
      layers: [baseLayers[0], secondary, primary],
    }],
  }
}

describe('template slots', () => {
  it('uses the explicit primary screenshot slot', () => {
    const layers = makeQuickLayers([], 'wide', 'aurora', 'browser-chrome')
    expect(findScreenshotTarget(layers)?.type).toBe('phone')
  })

  it('finds explicit primary and secondary slots regardless of layer order', () => {
    const tpl = multiDeviceTemplate()
    const layers = tpl.slideGroups[0].layers
    const primary = findScreenshotTarget(layers)
    const secondary = findSecondaryScreenshotTarget(layers, primary?.id)
    expect(primary?.model).toBe('macbook-pro')
    expect(primary?.templateSlot).toBe('primary-screenshot')
    expect(secondary?.model).toBe('iphone-16-pro')
    expect(secondary?.templateSlot).toBe('secondary-screenshot')
  })

  it('maps a template to current dimensions, retaining screenshot reference', () => {
    const original = sourceCanvas()
    const oldPhone = findScreenshotTarget(original.layers)
    const template = sampleTemplate()
    const result = applyTemplateToCanvas(template, original)
    const target = findScreenshotTarget(result.layers)
    expect(target?.screenshotPath).toBe('screenshot-A.png')
    expect(target?.screenshotDataUrl).toBe('data:image/png;base64,ZmFrZQ==')
    expect(target?.model).toBe('iphone-16-pro')
    expect(target?.templateSlot).toBe('primary-screenshot')
    expect(target?.browserChrome).toEqual({ title: 'My app', address: 'https://moklu.app', theme: 'light' })
    expect(target?.id).not.toBe(oldPhone?.id)
    expect(original.slideWidth).toBe(1600)
    expect(oldPhone?.model).toBe('browser-chrome')
    expect(target?.x).toBeGreaterThanOrEqual(0)
  })

  it('rebinds both primary and secondary screenshots across multi-device templates', () => {
    const canvas = sourceCanvas()
    const secondarySource: PhoneLayer = {
      id: 'src-secondary',
      name: 'Mobile Shot',
      type: 'phone',
      x: 80,
      y: 220,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      model: 'pixel-9',
      scale: 0.7,
      templateSlot: 'secondary-screenshot',
      screenshotPath: 'mobile-B.png',
      screenshotDataUrl: 'data:image/png;base64,bW9iaWxl',
      screenshotFit: 'contain',
      screenshotOffsetX: 0,
      screenshotOffsetY: 0,
      localeContent: { ja: { screenshotPath: 'mobile-ja.png' } },
    }
    canvas.layers.push(secondarySource)

    const result = applyTemplateToCanvas(multiDeviceTemplate(), canvas)
    const primary = findScreenshotTarget(result.layers)
    const secondary = findSecondaryScreenshotTarget(result.layers, primary?.id)

    expect(primary).toMatchObject({
      model: 'macbook-pro',
      frameFinish: 'silver',
      showCameraCutout: true,
      templateSlot: 'primary-screenshot',
      screenshotPath: 'screenshot-A.png',
      screenshotDataUrl: 'data:image/png;base64,ZmFrZQ==',
    })
    expect(secondary).toMatchObject({
      model: 'iphone-16-pro',
      frameFinish: 'silver',
      showCameraCutout: true,
      templateSlot: 'secondary-screenshot',
      screenshotPath: 'mobile-B.png',
      screenshotDataUrl: 'data:image/png;base64,bW9iaWxl',
      screenshotFit: 'contain',
    })
    expect(secondary?.localeContent?.ja?.screenshotPath).toBe('mobile-ja.png')
    expect(result.selectedLayerId).toBe(primary?.id)
  })

  it('keeps secondary slot empty and intact when source canvas only has a primary screenshot', () => {
    const result = applyTemplateToCanvas(multiDeviceTemplate(), sourceCanvas())
    const primary = findScreenshotTarget(result.layers)
    const secondary = findSecondaryScreenshotTarget(result.layers, primary?.id)

    expect(primary?.screenshotPath).toBe('screenshot-A.png')
    expect(secondary?.model).toBe('iphone-16-pro')
    expect(secondary?.templateSlot).toBe('secondary-screenshot')
    expect(secondary?.screenshotPath).toBeUndefined()
    expect(secondary?.screenshotDataUrl).toBeUndefined()
  })

  it('rejects panoramic targets without mutating them', () => {
    const original = { ...sourceCanvas(), numSlides: 2 }
    expect(() => applyTemplateToCanvas(sampleTemplate(), original)).toThrow('single-slide')
  })
})
