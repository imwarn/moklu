/**
 * [INPUT]: depends on describe, expect, it from vitest; GroupLayer, ImageLayer, PhoneLayer, SlideGroup, Template, and TextLayer from @/types; makeQuickLayers from @/utils/quickDesign; applyTemplateAppearance from ./templateAppearance
 * [OUTPUT]: Vitest unit test suite verifying selective background, typography, and capability-aware parametric frame appearance transfers
 * [POS]: unit test companion for src/utils/templateAppearance.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, expect, it } from 'vitest'
import type { GroupLayer, ImageLayer, PhoneLayer, SlideGroup, Template, TextLayer } from '@/types'
import { makeQuickLayers } from '@/utils/quickDesign'
import { applyTemplateAppearance } from './templateAppearance'

const text = (id: string, label: string): TextLayer => ({
  id, name: label, type: 'text', x: 120, y: 95, rotation: 0,
  opacity: 1, visible: true, locked: false,
  text: label, fontFamily: 'Arial', fontSize: 42, fontWeight: 400,
  fill: '#333333', lineHeight: 1.4, letterSpacing: 0, align: 'left',
  marks: [{ start: 0, end: 3, fill: '#e6e6e6' }],
  localeContent: { en: { text: label }, zh: { text: '你好' } },
})

function original(): SlideGroup {
  const layers = makeQuickLayers([], 'wide', 'aurora', 'browser-chrome')
  if (layers[1].type !== 'phone') throw new Error('expected screenshot layer')
  layers[1].screenshotPath = 'screenshot.png'
  layers[1].screenshotDataUrl = 'data:image/png;base64,MTIz'
  layers[1].localeContent = { en: { screenshotPath: 'screenshot.png' }, zh: { screenshotPath: 'zh.png' } }
  const image: ImageLayer = {
    id: 'user-image', name: 'My logo', type: 'image',
    x: 310, y: 190, rotation: 15, opacity: 1, locked: false, visible: true,
    src: 'data:image/png;base64,bG9nbw==', width: 60, height: 60, cornerRadius: 2,
  }
  const group: GroupLayer = {
    id: 'my-group', name: 'Grouped overlay', type: 'group',
    x: 240, y: 180, rotation: 0, opacity: 1, locked: false, visible: true,
    children: [text('caption', 'My caption')],
  }
  return {
    id: 'my-artboard', name: 'Moklu Canvas', numSlides: 1, slideWidth: 1600,
    slideHeight: 900, slideNames: ['moklu'], layers: [...layers, image, group],
  }
}

function styleTemplate(): Template {
  const layers = makeQuickLayers([], 'portrait', 'midnight', 'iphone-16-pro')
  layers.push({ ...text('tpl-heading', 'Template Heading'), fill: '#ffe9ac',
    fontFamily: 'Georgia', fontWeight: 700 })
  return {
    id: 'styling', kind: 'template', schemaVersion: 1, name: 'Stylish',
    description: '', slideGroups: [{
      name: 'Template', slideNames: ['template'], numSlides: 1,
      slideWidth: 1080, slideHeight: 1350, layers,
    }],
  }
}

describe('style-only template application', () => {
  it('changes colors and typography but preserves screenshot and all custom geometry', () => {
    const canvas = original()
    const template = styleTemplate()
    const before = structuredClone(canvas)
    const result = applyTemplateAppearance(template, canvas)
    expect(result.layers).toHaveLength(canvas.layers.length)
    const previousPhone = canvas.layers[1]
    const nextPhone = result.layers[1]
    expect(nextPhone).toMatchObject({
      id: previousPhone.id, x: previousPhone.x, y: previousPhone.y,
      model: 'browser-chrome', screenshotPath: 'screenshot.png',
      screenshotDataUrl: 'data:image/png;base64,MTIz',
    })
    expect(nextPhone.type === 'phone' && nextPhone.localeContent?.zh?.screenshotPath).toBe('zh.png')
    expect(result.layers[0]).not.toEqual(canvas.layers[0])
    expect(result.layers[2]).toEqual(canvas.layers[2])
    const preservedGroup = result.layers[3]
    if (preservedGroup.type !== 'group') throw new Error('group removed')
    const caption = preservedGroup.children[0]
    if (caption.type !== 'text') throw new Error('caption removed')
    expect(caption).toMatchObject({
      id: 'caption', text: 'My caption', fontFamily: 'Georgia',
      fontWeight: 700, fill: '#ffe9ac', x: 120, y: 95,
    })
    expect(caption.localeContent?.zh?.text).toBe('你好')
    expect(caption.marks).toEqual(text('caption', 'My caption').marks)
    expect(canvas).toEqual(before)
  })

  it('supports background-only styling without changing device or text', () => {
    const canvas = original()
    const before = structuredClone(canvas)
    const result = applyTemplateAppearance(styleTemplate(), canvas,
      { background: true, frame: false, typography: false })
    expect(result.layers[0]).not.toEqual(before.layers[0])
    expect(result.layers.slice(1)).toEqual(before.layers.slice(1))
    expect(canvas).toEqual(before)
  })

  it('supports typography-only styling while retaining screenshot and background exactly', () => {
    const canvas = original()
    const before = structuredClone(canvas)
    const result = applyTemplateAppearance(styleTemplate(), canvas,
      { background: false, frame: false, typography: true })
    expect(result.layers[0]).toEqual(before.layers[0])
    expect(result.layers[1]).toEqual(before.layers[1])
    expect(result.layers[2]).toEqual(before.layers[2])
    const oldGroup = before.layers[3]
    const newGroup = result.layers[3]
    if (newGroup.type !== 'group' || oldGroup.type !== 'group') throw new Error('group missing')
    const child = newGroup.children[0]
    const previousChild = oldGroup.children[0]
    if (child.type !== 'text' || previousChild.type !== 'text') throw new Error('text missing')
    expect(child.fontFamily).toBe('Georgia')
    expect(child.text).toBe(previousChild.text)
    expect(child.x).toBe(previousChild.x)
    expect(child.marks).toEqual(previousChild.marks)
  })

  it('supports frame-only styling, preserving all screenshot references and positions', () => {
    const canvas = original()
    const before = structuredClone(canvas)
    const result = applyTemplateAppearance(styleTemplate(), canvas,
      { background: false, frame: true, typography: false })
    expect(result.layers[0]).toEqual(before.layers[0])
    expect(result.layers[2]).toEqual(before.layers[2])
    expect(result.layers[3]).toEqual(before.layers[3])
    const next = result.layers[1]
    const previous = before.layers[1]
    if (next.type !== 'phone' || previous.type !== 'phone') throw new Error('phone missing')
    expect(next.screenshotPath).toBe(previous.screenshotPath)
    expect(next.localeContent).toEqual(previous.localeContent)
    expect(next.model).toBe(previous.model)
    expect(next.x).toBe(previous.x)
    expect(next.y).toBe(previous.y)
    expect(next.shadow).not.toEqual(previous.shadow)
  })

  it('rejects an empty style selection without mutating the canvas', () => {
    const canvas = original()
    const before = structuredClone(canvas)
    expect(() => applyTemplateAppearance(styleTemplate(), canvas,
      { background: false, frame: false, typography: false })).toThrow('Select at least one')
    expect(canvas).toEqual(before)
  })

  it('refuses panorama targets without changing data', () => {
    const pano = { ...original(), numSlides: 2 }
    expect(() => applyTemplateAppearance(styleTemplate(), pano)).toThrow('single-slide')
  })

  it('leaves the current background image intact', () => {
    const canvas = original()
    if (canvas.layers[0].type !== 'background') throw new Error('missing background')
    canvas.layers[0].imageDataUrl = 'data:image/png;base64,Zm9v'
    const result = applyTemplateAppearance(styleTemplate(), canvas)
    expect(result.layers[0].type === 'background' && result.layers[0].imageDataUrl)
      .toBe('data:image/png;base64,Zm9v')
  })

  it('transfers parametric frameFinish, showCameraCutout, and statusBar fields to capable targets while preserving valid orientation', () => {
    const layers = makeQuickLayers([], 'story', 'aurora', 'galaxy-s-ultra', 'cover', {
      orientation: 'landscape',
      frameFinish: 'dark',
      showCameraCutout: true,
    })
    const phone = layers[1] as PhoneLayer
    phone.showStatusBar = true
    phone.statusBarTheme = 'dark'
    const canvas: SlideGroup = {
      id: 'tablet-canvas',
      name: 'Landscape Phone',
      numSlides: 1,
      slideWidth: 1920,
      slideHeight: 1080,
      slideNames: ['slide-01'],
      layers,
    }

    const donorLayers = makeQuickLayers([], 'story', 'warm', 'iphone-16-pro', 'cover', {
      orientation: 'portrait',
      frameFinish: 'gold',
      showCameraCutout: false,
    })
    const donorPhone = donorLayers[1] as PhoneLayer
    donorPhone.showStatusBar = true
    donorPhone.statusBarTheme = 'light'
    donorPhone.statusBarBg = 'solid'
    donorPhone.statusBarColor = '#FAFAFA'
    const donorTemplate: Template = {
      id: 'tpl-gold',
      kind: 'template',
      schemaVersion: 1,
      name: 'Gold Portrait',
      description: '',
      slideGroups: [{
        name: 'Gold',
        numSlides: 1,
        slideWidth: 1080,
        slideHeight: 1920,
        slideNames: ['slide-01'],
        layers: donorLayers,
      }],
    }

    const result = applyTemplateAppearance(donorTemplate, canvas, {
      background: false,
      frame: true,
      typography: false,
    })
    const updated = result.layers[1] as PhoneLayer
    expect(updated.model).toBe('galaxy-s-ultra')
    expect(updated.frameFinish).toBe('gold')
    expect(updated.showCameraCutout).toBe(false)
    expect(updated.deviceOrientation).toBe('landscape')
    expect(updated.showStatusBar).toBe(true)
    expect(updated.statusBarTheme).toBe('light')
    expect(updated.statusBarBg).toBe('solid')
    expect(updated.statusBarColor).toBe('#FAFAFA')
  })

  it('cleans up unsupported parametric and statusBar fields on desktop/browser targets and keeps user browser URL/title', () => {
    const browserLayers = makeQuickLayers([], 'wide', 'aurora', 'browser-chrome')
    const browser = browserLayers[1] as PhoneLayer
    browser.browserChrome = { title: 'Acme Dashboard', address: 'https://acme.dev', theme: 'light', showAddressBar: true }
    browser.frameFinish = 'gold'
    browser.showCameraCutout = true
    browser.deviceOrientation = 'landscape'
    browser.showStatusBar = true
    browser.statusBarTheme = 'light'
    browser.statusBarBg = 'solid'
    browser.statusBarColor = '#ffffff'

    const macLayers = makeQuickLayers([], 'wide', 'aurora', 'macbook-pro')
    const mac = macLayers[1] as PhoneLayer
    mac.id = 'mac-1'
    mac.deviceOrientation = 'landscape'
    mac.showStatusBar = true
    mac.statusBarTheme = 'dark'

    const canvas: SlideGroup = {
      id: 'mixed-canvas',
      name: 'Mixed',
      numSlides: 1,
      slideWidth: 1600,
      slideHeight: 900,
      slideNames: ['slide-01'],
      layers: [browserLayers[0], browser, mac],
    }

    const donorLayers = makeQuickLayers([], 'wide', 'midnight', 'browser-safari', 'cover', {
      browserChrome: { title: 'Donor Title', address: 'https://donor.test', theme: 'dark', showAddressBar: false },
    })
    const donorTemplate: Template = {
      id: 'tpl-browser',
      kind: 'template',
      schemaVersion: 1,
      name: 'Dark Browser',
      description: '',
      slideGroups: [{
        name: 'Browser',
        numSlides: 1,
        slideWidth: 1600,
        slideHeight: 900,
        slideNames: ['slide-01'],
        layers: donorLayers,
      }],
    }

    const result = applyTemplateAppearance(donorTemplate, canvas, {
      background: false,
      frame: true,
      typography: false,
    })

    const nextBrowser = result.layers[1] as PhoneLayer
    expect(nextBrowser.frameFinish).toBeUndefined()
    expect(nextBrowser.showCameraCutout).toBeUndefined()
    expect(nextBrowser.deviceOrientation).toBeUndefined()
    expect(nextBrowser.showStatusBar).toBeUndefined()
    expect(nextBrowser.statusBarTheme).toBeUndefined()
    expect(nextBrowser.statusBarBg).toBeUndefined()
    expect(nextBrowser.statusBarColor).toBeUndefined()
    expect(nextBrowser.browserChrome).toEqual({
      title: 'Acme Dashboard',
      address: 'https://acme.dev',
      theme: 'dark',
      showAddressBar: false,
    })

    const nextMac = result.layers[2] as PhoneLayer
    expect(nextMac.deviceOrientation).toBeUndefined()
    expect(nextMac.showStatusBar).toBeUndefined()
    expect(nextMac.statusBarTheme).toBeUndefined()
  })

  it('pairs primary and secondary donor finishes onto multi-device target slides without wiping phone status bars from desktop donors', () => {
    const base = makeQuickLayers([], 'wide', 'aurora', 'macbook-pro', 'cover', { frameFinish: 'dark' })
    const secondaryTarget: PhoneLayer = {
      id: 'target-sec',
      name: 'Phone',
      type: 'phone',
      x: 100,
      y: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      model: 'iphone-16-pro',
      scale: 0.6,
      frameFinish: 'dark',
      showStatusBar: true,
      statusBarTheme: 'light',
      templateSlot: 'secondary-screenshot',
      screenshotFit: 'cover',
      screenshotOffsetX: 0,
      screenshotOffsetY: 0,
    }
    const canvas: SlideGroup = {
      id: 'duo-canvas',
      name: 'Duo',
      numSlides: 1,
      slideWidth: 1600,
      slideHeight: 900,
      slideNames: ['slide-01'],
      layers: [base[0], base[1], secondaryTarget],
    }

    const donorBase = makeQuickLayers([], 'wide', 'midnight', 'macbook-pro', 'cover', { frameFinish: 'silver' })
    const donorSecondary: PhoneLayer = {
      ...secondaryTarget,
      id: 'donor-sec',
      frameFinish: 'gold',
      statusBarTheme: 'dark',
    }
    const duoTemplate: Template = {
      id: 'tpl-duo',
      kind: 'template',
      schemaVersion: 1,
      name: 'Duo',
      description: '',
      slideGroups: [{
        name: 'Duo',
        numSlides: 1,
        slideWidth: 1600,
        slideHeight: 900,
        slideNames: ['slide-01'],
        layers: [donorBase[0], donorBase[1], donorSecondary],
      }],
    }

    const result = applyTemplateAppearance(duoTemplate, canvas, {
      background: false,
      frame: true,
      typography: false,
    })
    const nextPrimary = result.layers[1] as PhoneLayer
    const nextSecondary = result.layers[2] as PhoneLayer
    expect(nextPrimary.frameFinish).toBe('silver')
    expect(nextSecondary.frameFinish).toBe('gold')
    expect(nextSecondary.showStatusBar).toBe(true)
    expect(nextSecondary.statusBarTheme).toBe('dark')
  })
})
