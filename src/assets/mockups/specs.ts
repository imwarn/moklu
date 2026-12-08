/**
 * [INPUT]: depends on DeviceFrameOptions, PhoneModel, and PhoneModelSpec from @/types
 * [OUTPUT]: exports MockupCategory, all 25 PhoneModelSpec constants (IPHONE_16_PRO, IPHONE_16_PRO_PLAIN, PIXEL_9, PIXEL_9_PLAIN, GALAXY_S_ULTRA, CN_ANDROID_FLAGSHIP, HUAWEI_MATE, IPAD_13, IPAD_MINI, ANDROID_TABLET, FOLDABLE_INNER, MACBOOK_PRO, MACBOOK_AIR, PC_LAPTOP, STUDIO_DISPLAY, IMAC_24, APPLE_WATCH, APPLE_WATCH_ULTRA, WEAR_OS, SCREEN_16_9, SCREEN_16_10, SCREEN_1_1, BROWSER_CHROME, BROWSER_SAFARI, BROWSER_MINIMAL), PHONE_MODELS, PRIMARY_PHONE_MODELS, getMockupCategory, supportsDeviceOrientation, supportsCameraCutout, supportsFrameFinish, normalizeLegacyPlainModel, getPhoneSpec, computePhoneFitScale, and getModelForPlatform
 * [POS]: canonical device/browser geometry, category, capability, and status-bar metadata table of src/assets/mockups/; consumed by registry.ts, PhoneNode, quickDesign, quickPreview, and format-projection utils
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameOptions, PhoneModel, PhoneModelSpec } from '@/types'

export type MockupCategory = 'phone' | 'tablet' | 'desktop' | 'watch' | 'screen' | 'browser'

// ─── Phones ──────────────────────────────────────────────────────────────────

// iPhone 16 Pro: 6.3" display, 1320×2868 native
// Mockup at 390×844 logical units (standard design canvas)
// Dynamic Island SVG rect: x=145,y=26,w=100,h=34 (frame coords)
// → screen-relative: x=131,y=12,w=100,h=34 — contentY = 12+17 = 29
export const IPHONE_16_PRO: PhoneModelSpec = {
  id: 'iphone-16-pro',
  label: 'iPhone 16 Pro',
  frameWidth: 390,
  frameHeight: 844,
  screen: {
    x: 14,
    y: 14,
    width: 362,
    height: 816,
    cornerRadius: 44,
  },
  statusBar: {
    height: 59,
    platform: 'ios',
    contentY: 29,
  },
}

// Legacy iPhone 16 Pro — no Dynamic Island variant
export const IPHONE_16_PRO_PLAIN: PhoneModelSpec = {
  id: 'iphone-16-pro-plain',
  label: 'iPhone 16 Pro (No Island)',
  frameWidth: 390,
  frameHeight: 844,
  screen: {
    x: 14,
    y: 14,
    width: 362,
    height: 816,
    cornerRadius: 44,
  },
  statusBar: {
    height: 44,
    platform: 'ios',
    contentY: 22,
  },
}

// Google Pixel 9: 6.3" display
// Punch-hole SVG: cx=190,cy=42,r=12 (frame coords) → screen-relative contentY = 26
export const PIXEL_9: PhoneModelSpec = {
  id: 'pixel-9',
  label: 'Google Pixel 9',
  frameWidth: 380,
  frameHeight: 820,
  screen: {
    x: 14,
    y: 16,
    width: 352,
    height: 788,
    cornerRadius: 36,
  },
  statusBar: {
    height: 48,
    platform: 'android',
    contentY: 26,
  },
}

// Legacy Google Pixel 9 — no punch-hole variant
export const PIXEL_9_PLAIN: PhoneModelSpec = {
  id: 'pixel-9-plain',
  label: 'Pixel 9 (No Camera)',
  frameWidth: 380,
  frameHeight: 820,
  screen: {
    x: 14,
    y: 16,
    width: 352,
    height: 788,
    cornerRadius: 36,
  },
  statusBar: {
    height: 40,
    platform: 'android',
    contentY: 20,
  },
}

export const GALAXY_S_ULTRA: PhoneModelSpec = {
  id: 'galaxy-s-ultra',
  label: 'Galaxy S Ultra',
  frameWidth: 384,
  frameHeight: 832,
  screen: {
    x: 11,
    y: 12,
    width: 362,
    height: 808,
    cornerRadius: 8,
  },
  statusBar: {
    height: 46,
    platform: 'android',
    contentY: 23,
  },
}

export const CN_ANDROID_FLAGSHIP: PhoneModelSpec = {
  id: 'cn-android-flagship',
  label: 'CN Flagship (Mi / OV)',
  frameWidth: 376,
  frameHeight: 836,
  screen: {
    x: 9,
    y: 9,
    width: 358,
    height: 818,
    cornerRadius: 33,
  },
  statusBar: {
    height: 46,
    platform: 'android',
    contentY: 23,
  },
}

export const HUAWEI_MATE: PhoneModelSpec = {
  id: 'huawei-mate',
  label: 'Huawei Mate (HarmonyOS)',
  frameWidth: 380,
  frameHeight: 836,
  screen: {
    x: 10,
    y: 10,
    width: 360,
    height: 816,
    cornerRadius: 35,
  },
  statusBar: {
    height: 48,
    platform: 'android',
    contentY: 24,
  },
}

// ─── Tablets & Foldables ─────────────────────────────────────────────────────

export const IPAD_13: PhoneModelSpec = {
  id: 'ipad-13',
  label: 'iPad',
  frameWidth: 420,
  frameHeight: 560,
  screen: { x: 12, y: 16, width: 396, height: 528, cornerRadius: 10 },
  statusBar: { height: 52, platform: 'ios', contentY: 26 },
}

export const IPAD_MINI: PhoneModelSpec = {
  id: 'ipad-mini',
  label: 'iPad mini 8.3"',
  frameWidth: 388,
  frameHeight: 576,
  screen: { x: 18, y: 18, width: 352, height: 540, cornerRadius: 14 },
  statusBar: { height: 44, platform: 'ios', contentY: 22 },
}

export const ANDROID_TABLET: PhoneModelSpec = {
  id: 'android-tablet',
  label: 'Android Tablet',
  frameWidth: 400,
  frameHeight: 640,
  screen: { x: 12, y: 20, width: 376, height: 600, cornerRadius: 9 },
  statusBar: { height: 52, platform: 'android', contentY: 26 },
}

export const FOLDABLE_INNER: PhoneModelSpec = {
  id: 'foldable-inner',
  label: 'Foldable Unfolded',
  frameWidth: 540,
  frameHeight: 594,
  screen: { x: 12, y: 12, width: 516, height: 570, cornerRadius: 18 },
  statusBar: { height: 44, platform: 'android', contentY: 22 },
}

// ─── Desktops & Laptops ──────────────────────────────────────────────────────

export const MACBOOK_PRO: PhoneModelSpec = {
  id: 'macbook-pro',
  label: 'MacBook Pro',
  frameWidth: 1280,
  frameHeight: 836,
  screen: { x: 100, y: 42, width: 1080, height: 675, cornerRadius: 8 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const MACBOOK_AIR: PhoneModelSpec = {
  id: 'macbook-air',
  label: 'MacBook Air',
  frameWidth: 1280,
  frameHeight: 836,
  screen: { x: 100, y: 42, width: 1080, height: 675, cornerRadius: 8 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const PC_LAPTOP: PhoneModelSpec = {
  id: 'pc-laptop',
  label: 'Chromebook / Surface',
  frameWidth: 1280,
  frameHeight: 768,
  screen: { x: 100, y: 36, width: 1080, height: 608, cornerRadius: 6 },
  statusBar: { height: 0, platform: 'android', contentY: 0 },
}

export const STUDIO_DISPLAY: PhoneModelSpec = {
  id: 'studio-display',
  label: 'Studio Display',
  frameWidth: 1280,
  frameHeight: 880,
  screen: { x: 88, y: 44, width: 1104, height: 621, cornerRadius: 2 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const IMAC_24: PhoneModelSpec = {
  id: 'imac-24',
  label: 'iMac 24"',
  frameWidth: 1280,
  frameHeight: 920,
  screen: { x: 88, y: 42, width: 1104, height: 621, cornerRadius: 2 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

// ─── Watches ─────────────────────────────────────────────────────────────────

export const APPLE_WATCH: PhoneModelSpec = {
  id: 'apple-watch',
  label: 'Apple Watch',
  frameWidth: 422,
  frameHeight: 514,
  screen: { x: 25, y: 25, width: 364, height: 464, cornerRadius: 91 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const APPLE_WATCH_ULTRA: PhoneModelSpec = {
  id: 'apple-watch-ultra',
  label: 'Apple Watch Ultra',
  frameWidth: 440,
  frameHeight: 536,
  screen: { x: 34, y: 34, width: 372, height: 468, cornerRadius: 92 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const WEAR_OS: PhoneModelSpec = {
  id: 'wear-os',
  label: 'Wear OS',
  frameWidth: 480,
  frameHeight: 480,
  screen: { x: 31, y: 31, width: 418, height: 418, cornerRadius: 209 },
  statusBar: { height: 0, platform: 'android', contentY: 0 },
}

// ─── Frameless Screens ───────────────────────────────────────────────────────

/** Empty SVG frame makes these devices render as a plain screen. */
export const SCREEN_16_9: PhoneModelSpec = {
  id: 'screen-16-9',
  label: 'Frameless 16:9',
  frameWidth: 1920,
  frameHeight: 1080,
  screen: { x: 0, y: 0, width: 1920, height: 1080, cornerRadius: 0 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const SCREEN_16_10: PhoneModelSpec = {
  id: 'screen-16-10',
  label: 'Frameless 16:10',
  frameWidth: 1440,
  frameHeight: 900,
  screen: { x: 0, y: 0, width: 1440, height: 900, cornerRadius: 0 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const SCREEN_1_1: PhoneModelSpec = {
  id: 'screen-1-1',
  label: 'Frameless 1:1',
  frameWidth: 480,
  frameHeight: 480,
  screen: { x: 0, y: 0, width: 480, height: 480, cornerRadius: 0 },
  statusBar: { height: 0, platform: 'android', contentY: 0 },
}

// ─── Browser Windows ─────────────────────────────────────────────────────────

export const BROWSER_CHROME: PhoneModelSpec = {
  id: 'browser-chrome',
  label: 'Chrome · Browser',
  frameWidth: 1200,
  frameHeight: 750,
  screen: { x: 12, y: 70, width: 1176, height: 668, cornerRadius: 5 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const BROWSER_SAFARI: PhoneModelSpec = {
  id: 'browser-safari',
  label: 'Safari · Browser',
  frameWidth: 1200,
  frameHeight: 750,
  screen: { x: 12, y: 70, width: 1176, height: 668, cornerRadius: 5 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

export const BROWSER_MINIMAL: PhoneModelSpec = {
  id: 'browser-minimal',
  label: 'Minimal · Window',
  frameWidth: 1200,
  frameHeight: 750,
  screen: { x: 12, y: 47, width: 1176, height: 691, cornerRadius: 5 },
  statusBar: { height: 0, platform: 'ios', contentY: 0 },
}

// ─── Catalog & Capability Metadata ───────────────────────────────────────────

const LEGACY_PLAIN_MODELS = new Set<PhoneModel>(['iphone-16-pro-plain', 'pixel-9-plain'])

const CAMERA_CUTOUT_MODELS = new Set<PhoneModel>([
  'iphone-16-pro',
  'iphone-16-pro-plain',
  'pixel-9',
  'pixel-9-plain',
  'galaxy-s-ultra',
  'cn-android-flagship',
  'huawei-mate',
  'foldable-inner',
  'macbook-pro',
])

const CATEGORY_BY_MODEL: Record<PhoneModel, MockupCategory> = {
  'iphone-16-pro': 'phone',
  'iphone-16-pro-plain': 'phone',
  'pixel-9': 'phone',
  'pixel-9-plain': 'phone',
  'galaxy-s-ultra': 'phone',
  'cn-android-flagship': 'phone',
  'huawei-mate': 'phone',
  'ipad-13': 'tablet',
  'ipad-mini': 'tablet',
  'android-tablet': 'tablet',
  'foldable-inner': 'tablet',
  'macbook-pro': 'desktop',
  'macbook-air': 'desktop',
  'pc-laptop': 'desktop',
  'studio-display': 'desktop',
  'imac-24': 'desktop',
  'apple-watch': 'watch',
  'apple-watch-ultra': 'watch',
  'wear-os': 'watch',
  'screen-16-9': 'screen',
  'screen-16-10': 'screen',
  'screen-1-1': 'screen',
  'browser-chrome': 'browser',
  'browser-safari': 'browser',
  'browser-minimal': 'browser',
}

export const PHONE_MODELS: PhoneModelSpec[] = [
  IPHONE_16_PRO,
  IPHONE_16_PRO_PLAIN,
  PIXEL_9,
  PIXEL_9_PLAIN,
  GALAXY_S_ULTRA,
  CN_ANDROID_FLAGSHIP,
  HUAWEI_MATE,
  IPAD_13,
  IPAD_MINI,
  ANDROID_TABLET,
  FOLDABLE_INNER,
  MACBOOK_PRO,
  MACBOOK_AIR,
  PC_LAPTOP,
  STUDIO_DISPLAY,
  IMAC_24,
  APPLE_WATCH,
  APPLE_WATCH_ULTRA,
  WEAR_OS,
  SCREEN_16_9,
  SCREEN_16_10,
  SCREEN_1_1,
  BROWSER_CHROME,
  BROWSER_SAFARI,
  BROWSER_MINIMAL,
]

export const PRIMARY_PHONE_MODELS: PhoneModelSpec[] = PHONE_MODELS.filter(
  (spec) => !LEGACY_PLAIN_MODELS.has(spec.id),
)

export function getMockupCategory(id: PhoneModel): MockupCategory {
  return CATEGORY_BY_MODEL[id]
}

export function supportsDeviceOrientation(id: PhoneModel): boolean {
  const category = getMockupCategory(id)
  return category === 'phone' || category === 'tablet'
}

export function supportsCameraCutout(id: PhoneModel): boolean {
  return CAMERA_CUTOUT_MODELS.has(id)
}

export function supportsFrameFinish(id: PhoneModel): boolean {
  const category = getMockupCategory(id)
  return category === 'phone' || category === 'tablet' || category === 'desktop' || category === 'watch'
}

export function normalizeLegacyPlainModel(id: PhoneModel): { model: PhoneModel; impliedHideCutout: boolean } {
  if (id === 'iphone-16-pro-plain') return { model: 'iphone-16-pro', impliedHideCutout: true }
  if (id === 'pixel-9-plain') return { model: 'pixel-9', impliedHideCutout: true }
  return { model: id, impliedHideCutout: false }
}

export function getPhoneSpec(
  model: string,
  options?: Pick<DeviceFrameOptions, 'orientation' | 'showCameraCutout'>,
): PhoneModelSpec {
  const base = PHONE_MODELS.find((m) => m.id === model) ?? IPHONE_16_PRO
  const impliedHideCutout = LEGACY_PLAIN_MODELS.has(base.id)
  const hideCutout = impliedHideCutout || options?.showCameraCutout === false

  let statusBar = base.statusBar
  if (hideCutout && supportsCameraCutout(base.id) && statusBar.height > 0) {
    statusBar = {
      height: statusBar.platform === 'ios' ? 44 : 40,
      platform: statusBar.platform,
      contentY: statusBar.platform === 'ios' ? 22 : 20,
    }
  }

  if (options?.orientation === 'landscape' && supportsDeviceOrientation(base.id)) {
    const W = base.frameWidth
    const H = base.frameHeight
    const s = base.screen
    return {
      ...base,
      frameWidth: H,
      frameHeight: W,
      screen: {
        x: s.y,
        y: W - s.x - s.width,
        width: s.height,
        height: s.width,
        cornerRadius: s.cornerRadius,
      },
      statusBar: statusBar.height > 0
        ? { height: 36, platform: statusBar.platform, contentY: 18 }
        : statusBar,
    }
  }

  if (statusBar !== base.statusBar) {
    return { ...base, statusBar }
  }
  return base
}

export function computePhoneFitScale(slideHeight: number, spec: PhoneModelSpec): number {
  return Math.min(1, (slideHeight * 0.8) / spec.frameHeight)
}

/** Map a device model to its platform counterpart while preserving explicit Android flagships. */
export function getModelForPlatform(model: PhoneModel, platform: 'ios' | 'android'): PhoneModel {
  const iosToAndroid: Partial<Record<PhoneModel, PhoneModel>> = {
    'iphone-16-pro': 'pixel-9',
    'iphone-16-pro-plain': 'pixel-9-plain',
    'ipad-13': 'android-tablet',
    'ipad-mini': 'android-tablet',
  }
  const androidToIos: Partial<Record<PhoneModel, PhoneModel>> = {
    'pixel-9': 'iphone-16-pro',
    'pixel-9-plain': 'iphone-16-pro-plain',
    'galaxy-s-ultra': 'iphone-16-pro',
    'cn-android-flagship': 'iphone-16-pro',
    'huawei-mate': 'iphone-16-pro',
    'android-tablet': 'ipad-13',
    'wear-os': 'apple-watch',
  }
  if (platform === 'android') return iosToAndroid[model] ?? model
  return androidToIos[model] ?? model
}
