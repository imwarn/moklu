/**
 * [INPUT]: depends on vitest; depends on PHONE_MODELS, PRIMARY_PHONE_MODELS, getMockupCategory, getMockupSvg, getPhoneSpec, getModelForPlatform, normalizeLegacyPlainModel, supportsCameraCutout, supportsDeviceOrientation, supportsFrameFinish from ./specs and ./registry; depends on FRAME_FINISH_PALETTES from ./frameTransform
 * [OUTPUT]: unit test suite verifying all 25 mockup specs, masked SVG invariants, parametric finish/cutout/landscape transforms, legacy -plain compatibility, and platform swapping
 * [POS]: verification suite of src/assets/mockups/; guards geometry, SVG masks, and parametric rendering contracts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, expect, it } from 'vitest'
import type { PhoneModel } from '@/types'
import { FRAME_FINISH_PALETTES } from './frameTransform'
import {
  PHONE_MODELS,
  PRIMARY_PHONE_MODELS,
  getMockupCategory,
  getMockupSvg,
  normalizeLegacyPlainModel,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
} from './registry'
import { getModelForPlatform, getPhoneSpec } from './specs'

describe('studio mockup catalog, specs, and masked vector SVGs', () => {
  it('registers all 25 models and exposes 23 primary models without legacy -plain aliases', () => {
    expect(PHONE_MODELS).toHaveLength(25)
    expect(PRIMARY_PHONE_MODELS).toHaveLength(23)
    const primaryIds = new Set(PRIMARY_PHONE_MODELS.map((m) => m.id))
    expect(primaryIds.has('iphone-16-pro-plain')).toBe(false)
    expect(primaryIds.has('pixel-9-plain')).toBe(false)
    expect(primaryIds.has('screen-1-1')).toBe(true)
    expect(primaryIds.has('macbook-pro')).toBe(true)
    expect(primaryIds.has('apple-watch-ultra')).toBe(true)
    expect(primaryIds.has('galaxy-s-ultra')).toBe(true)
    expect(primaryIds.has('cn-android-flagship')).toBe(true)
    expect(primaryIds.has('huawei-mate')).toBe(true)
    expect(primaryIds.has('ipad-mini')).toBe(true)
    expect(primaryIds.has('foldable-inner')).toBe(true)
    expect(primaryIds.has('macbook-air')).toBe(true)
    expect(primaryIds.has('pc-laptop')).toBe(true)
    expect(primaryIds.has('studio-display')).toBe(true)
    expect(primaryIds.has('imac-24')).toBe(true)
  })

  it('categorizes every model accurately across all 6 categories', () => {
    const byCategory = new Map<string, PhoneModel[]>()
    for (const spec of PHONE_MODELS) {
      const cat = getMockupCategory(spec.id)
      const list = byCategory.get(cat) ?? []
      list.push(spec.id)
      byCategory.set(cat, list)
    }

    expect(byCategory.get('phone')).toEqual([
      'iphone-16-pro',
      'iphone-16-pro-plain',
      'pixel-9',
      'pixel-9-plain',
      'galaxy-s-ultra',
      'cn-android-flagship',
      'huawei-mate',
    ])
    expect(byCategory.get('tablet')).toEqual([
      'ipad-13',
      'ipad-mini',
      'android-tablet',
      'foldable-inner',
    ])
    expect(byCategory.get('desktop')).toEqual([
      'macbook-pro',
      'macbook-air',
      'pc-laptop',
      'studio-display',
      'imac-24',
    ])
    expect(byCategory.get('watch')).toEqual([
      'apple-watch',
      'apple-watch-ultra',
      'wear-os',
    ])
    expect(byCategory.get('screen')).toEqual([
      'screen-16-9',
      'screen-16-10',
      'screen-1-1',
    ])
    expect(byCategory.get('browser')).toEqual([
      'browser-chrome',
      'browser-safari',
      'browser-minimal',
    ])
  })

  it('renders pure inline masked SVGs matching each device viewBox and screen cutout', () => {
    for (const spec of PHONE_MODELS) {
      const svg = getMockupSvg(spec.id)
      const category = getMockupCategory(spec.id)
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
      expect(svg).not.toMatch(/href="https?:\/\//i)

      if (category === 'screen') {
        expect(svg).toBe('<svg xmlns="http://www.w3.org/2000/svg"/>')
        continue
      }

      expect(svg).toContain(`viewBox="0 0 ${spec.frameWidth} ${spec.frameHeight}"`)

      if (category !== 'browser') {
        expect(svg).toContain('<mask ')
        expect(svg).toContain('fill="white"')
        expect(svg).toContain(
          `<rect x="${spec.screen.x}" y="${spec.screen.y}" width="${spec.screen.width}" height="${spec.screen.height}" rx="${spec.screen.cornerRadius}" fill="black"/>`,
        )
      }
    }
  })

  it('renders Apple Watch Ultra with Signal Orange (#FF5A1F) Action button in all finishes', () => {
    for (const finish of ['dark', 'silver', 'gold'] as const) {
      const svg = getMockupSvg('apple-watch-ultra', { frameFinish: finish })
      expect(svg).toContain('#FF5A1F')
    }
  })

  it('supports metallic frameFinish palettes across phone, tablet, desktop, and watch models', () => {
    for (const spec of PHONE_MODELS) {
      const category = getMockupCategory(spec.id)
      const expected = category === 'phone' || category === 'tablet' || category === 'desktop' || category === 'watch'
      expect(supportsFrameFinish(spec.id)).toBe(expected)

      if (!expected) continue

      const darkSvg = getMockupSvg(spec.id, { frameFinish: 'dark' })
      const silverSvg = getMockupSvg(spec.id, { frameFinish: 'silver' })
      const goldSvg = getMockupSvg(spec.id, { frameFinish: 'gold' })

      expect(silverSvg).not.toBe(darkSvg)
      expect(goldSvg).not.toBe(darkSvg)
      expect(goldSvg).not.toBe(silverSvg)
      if (spec.id === 'imac-24') {
        expect(silverSvg).toContain(FRAME_FINISH_PALETTES.silver.imacChinTop)
        expect(goldSvg).toContain(FRAME_FINISH_PALETTES.gold.imacChinTop)
      } else {
        expect(silverSvg).toContain(FRAME_FINISH_PALETTES.silver.bodyStart)
        expect(goldSvg).toContain(FRAME_FINISH_PALETTES.gold.bodyStart)
      }
    }
  })

  it('strips camera cutouts cleanly and adjusts statusBar geometry when showCameraCutout is false', () => {
    const cutoutModels: PhoneModel[] = [
      'iphone-16-pro',
      'pixel-9',
      'galaxy-s-ultra',
      'cn-android-flagship',
      'huawei-mate',
      'foldable-inner',
      'macbook-pro',
    ]

    for (const id of cutoutModels) {
      expect(supportsCameraCutout(id)).toBe(true)
      const withCutout = getMockupSvg(id, { showCameraCutout: true })
      const withoutCutout = getMockupSvg(id, { showCameraCutout: false })
      expect(withCutout).toContain('data-camera-cutout="true"')
      expect(withoutCutout).not.toContain('data-camera-cutout="true"')

      const baseSpec = getPhoneSpec(id)
      const plainSpec = getPhoneSpec(id, { showCameraCutout: false })
      if (baseSpec.statusBar.height > 0) {
        expect(plainSpec.statusBar).toEqual({
          height: baseSpec.statusBar.platform === 'ios' ? 44 : 40,
          platform: baseSpec.statusBar.platform,
          contentY: baseSpec.statusBar.platform === 'ios' ? 22 : 20,
        })
      } else {
        expect(plainSpec.statusBar.height).toBe(0)
      }
    }

    expect(supportsCameraCutout('macbook-air')).toBe(false)
    expect(supportsCameraCutout('ipad-13')).toBe(false)
    expect(supportsCameraCutout('apple-watch-ultra')).toBe(false)
  })

  it('keeps legacy -plain aliases isomorphic with showCameraCutout=false including finishes', () => {
    expect(normalizeLegacyPlainModel('iphone-16-pro-plain')).toEqual({
      model: 'iphone-16-pro',
      impliedHideCutout: true,
    })
    expect(normalizeLegacyPlainModel('pixel-9-plain')).toEqual({
      model: 'pixel-9',
      impliedHideCutout: true,
    })
    expect(normalizeLegacyPlainModel('galaxy-s-ultra')).toEqual({
      model: 'galaxy-s-ultra',
      impliedHideCutout: false,
    })

    for (const finish of ['dark', 'silver', 'gold'] as const) {
      expect(getMockupSvg('iphone-16-pro-plain', { frameFinish: finish })).toBe(
        getMockupSvg('iphone-16-pro', { showCameraCutout: false, frameFinish: finish }),
      )
      expect(getMockupSvg('pixel-9-plain', { frameFinish: finish })).toBe(
        getMockupSvg('pixel-9', { showCameraCutout: false, frameFinish: finish }),
      )
    }
  })

  it('rotates phone and tablet specs and SVGs cleanly in landscape orientation', () => {
    for (const spec of PHONE_MODELS) {
      const cat = getMockupCategory(spec.id)
      const supports = cat === 'phone' || cat === 'tablet'
      expect(supportsDeviceOrientation(spec.id)).toBe(supports)

      const landscapeSpec = getPhoneSpec(spec.id, { orientation: 'landscape' })
      const landscapeSvg = getMockupSvg(spec.id, { orientation: 'landscape' })

      if (supports) {
        expect(landscapeSpec.frameWidth).toBe(spec.frameHeight)
        expect(landscapeSpec.frameHeight).toBe(spec.frameWidth)
        expect(landscapeSpec.screen).toEqual({
          x: spec.screen.y,
          y: spec.frameWidth - spec.screen.x - spec.screen.width,
          width: spec.screen.height,
          height: spec.screen.width,
          cornerRadius: spec.screen.cornerRadius,
        })
        expect(landscapeSpec.statusBar).toEqual({
          height: 36,
          platform: spec.statusBar.platform,
          contentY: 18,
        })
        expect(landscapeSvg).toContain(`viewBox="0 0 ${spec.frameHeight} ${spec.frameWidth}"`)
        expect(landscapeSvg).toContain(`<g transform="translate(0 ${spec.frameWidth}) rotate(-90)">`)
      } else {
        expect(landscapeSpec.frameWidth).toBe(spec.frameWidth)
        expect(landscapeSpec.frameHeight).toBe(spec.frameHeight)
        expect(landscapeSvg).toBe(getMockupSvg(spec.id))
      }
    }
  })

  it('preserves browser options compatibility in both legacy and DeviceFrameOptions forms', () => {
    const legacy = getMockupSvg('browser-safari', { title: 'Moklu', theme: 'dark', showAddressBar: false })
    const wrapped = getMockupSvg('browser-safari', {
      browserChrome: { title: 'Moklu', theme: 'dark', showAddressBar: false },
    })
    expect(wrapped).toBe(legacy)
    expect(wrapped).toContain('Moklu')
    expect(getMockupSvg('iphone-16-pro')).toBe(getMockupSvg('iphone-16-pro', { title: 'ignore' }))
  })

  it('maps platform models accurately while keeping explicit Android flagships intact', () => {
    // iOS -> Android
    expect(getModelForPlatform('iphone-16-pro', 'android')).toBe('pixel-9')
    expect(getModelForPlatform('iphone-16-pro-plain', 'android')).toBe('pixel-9-plain')
    expect(getModelForPlatform('ipad-13', 'android')).toBe('android-tablet')
    expect(getModelForPlatform('ipad-mini', 'android')).toBe('android-tablet')
    expect(getModelForPlatform('galaxy-s-ultra', 'android')).toBe('galaxy-s-ultra')
    expect(getModelForPlatform('cn-android-flagship', 'android')).toBe('cn-android-flagship')
    expect(getModelForPlatform('huawei-mate', 'android')).toBe('huawei-mate')
    expect(getModelForPlatform('foldable-inner', 'android')).toBe('foldable-inner')
    expect(getModelForPlatform('android-tablet', 'android')).toBe('android-tablet')
    expect(getModelForPlatform('wear-os', 'android')).toBe('wear-os')

    // Android -> iOS
    expect(getModelForPlatform('pixel-9', 'ios')).toBe('iphone-16-pro')
    expect(getModelForPlatform('pixel-9-plain', 'ios')).toBe('iphone-16-pro-plain')
    expect(getModelForPlatform('galaxy-s-ultra', 'ios')).toBe('iphone-16-pro')
    expect(getModelForPlatform('cn-android-flagship', 'ios')).toBe('iphone-16-pro')
    expect(getModelForPlatform('huawei-mate', 'ios')).toBe('iphone-16-pro')
    expect(getModelForPlatform('android-tablet', 'ios')).toBe('ipad-13')
    expect(getModelForPlatform('wear-os', 'ios')).toBe('apple-watch')
  })
})
