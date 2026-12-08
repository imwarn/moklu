/**
 * [INPUT]: depends on BrowserChromeOptions, DeviceFrameFinish, DeviceFrameOptions, and PhoneModel from @/types; device SVG renderers & constants from sibling mockup modules; transform helpers from ./frameTransform; specs/capability helpers from ./specs
 * [OUTPUT]: exports MockupCategory, PHONE_MODELS, PRIMARY_PHONE_MODELS, getMockupCategory, supportsDeviceOrientation, supportsCameraCutout, supportsFrameFinish, normalizeLegacyPlainModel, and getMockupSvg
 * [POS]: central frame-art, category, and parametric SVG rendering registry of src/assets/mockups/; maps all 25 PhoneModel ids to static/parametric device SVGs or dynamic browser chrome
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type {
  BrowserChromeOptions,
  DeviceFrameFinish,
  DeviceFrameOptions,
  PhoneModel,
} from '@/types'
import { IPHONE_16_PRO_SVG, renderIphone16ProSvg } from './iphone-16-pro'
import { IPHONE_16_PRO_PLAIN_SVG, renderIphone16ProPlainSvg } from './iphone-16-pro-plain'
import { PIXEL_9_SVG, renderPixel9Svg } from './pixel-9'
import { PIXEL_9_PLAIN_SVG, renderPixel9PlainSvg } from './pixel-9-plain'
import { GALAXY_S_ULTRA_SVG, renderGalaxySUltraSvg } from './galaxy-s-ultra'
import { CN_ANDROID_FLAGSHIP_SVG, renderCnAndroidFlagshipSvg } from './cn-android-flagship'
import { HUAWEI_MATE_SVG, renderHuaweiMateSvg } from './huawei-mate'
import { IPAD_SVG, renderIpadSvg } from './ipad'
import { IPAD_MINI_SVG, renderIpadMiniSvg } from './ipad-mini'
import { ANDROID_TABLET_SVG, renderAndroidTabletSvg } from './android-tablet'
import { FOLDABLE_INNER_SVG, renderFoldableInnerSvg } from './foldable-inner'
import { MACBOOK_PRO_SVG, renderMacbookProSvg } from './macbook-pro'
import { MACBOOK_AIR_SVG, renderMacbookAirSvg } from './macbook-air'
import { PC_LAPTOP_SVG, renderPcLaptopSvg } from './pc-laptop'
import { STUDIO_DISPLAY_SVG, renderStudioDisplaySvg } from './studio-display'
import { IMAC_24_SVG, renderImac24Svg } from './imac-24'
import { APPLE_WATCH_SVG, renderAppleWatchSvg } from './apple-watch'
import { APPLE_WATCH_ULTRA_SVG, renderAppleWatchUltraSvg } from './apple-watch-ultra'
import { WEAR_OS_SVG, renderWearOsSvg } from './wear-os'
import {
  BROWSER_CHROME_SVG,
  BROWSER_SAFARI_SVG,
  BROWSER_MINIMAL_SVG,
  isBrowserModel,
  renderBrowserFrame,
} from './browser'
import { rotateMockupSvgLandscape, stripCameraCutout } from './frameTransform'
import {
  PHONE_MODELS,
  PRIMARY_PHONE_MODELS,
  getMockupCategory,
  getPhoneSpec,
  normalizeLegacyPlainModel,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
  type MockupCategory,
} from './specs'

export type { MockupCategory }
export {
  PHONE_MODELS,
  PRIMARY_PHONE_MODELS,
  getMockupCategory,
  supportsDeviceOrientation,
  supportsCameraCutout,
  supportsFrameFinish,
  normalizeLegacyPlainModel,
}

const FRAMELESS = '<svg xmlns="http://www.w3.org/2000/svg"/>'

interface RegistryEntry {
  category: MockupCategory
  svg: string
  render?: (finish: DeviceFrameFinish) => string
}

/** Central registration point for frame art and mockup categories.
 * Every PhoneModel adds one registry entry and one spec in specs.ts.
 */
const REGISTRY: Record<PhoneModel, RegistryEntry> = {
  'iphone-16-pro': { category: 'phone', svg: IPHONE_16_PRO_SVG, render: renderIphone16ProSvg },
  'iphone-16-pro-plain': { category: 'phone', svg: IPHONE_16_PRO_PLAIN_SVG, render: renderIphone16ProPlainSvg },
  'pixel-9': { category: 'phone', svg: PIXEL_9_SVG, render: renderPixel9Svg },
  'pixel-9-plain': { category: 'phone', svg: PIXEL_9_PLAIN_SVG, render: renderPixel9PlainSvg },
  'galaxy-s-ultra': { category: 'phone', svg: GALAXY_S_ULTRA_SVG, render: renderGalaxySUltraSvg },
  'cn-android-flagship': { category: 'phone', svg: CN_ANDROID_FLAGSHIP_SVG, render: renderCnAndroidFlagshipSvg },
  'huawei-mate': { category: 'phone', svg: HUAWEI_MATE_SVG, render: renderHuaweiMateSvg },
  'ipad-13': { category: 'tablet', svg: IPAD_SVG, render: renderIpadSvg },
  'ipad-mini': { category: 'tablet', svg: IPAD_MINI_SVG, render: renderIpadMiniSvg },
  'android-tablet': { category: 'tablet', svg: ANDROID_TABLET_SVG, render: renderAndroidTabletSvg },
  'foldable-inner': { category: 'tablet', svg: FOLDABLE_INNER_SVG, render: renderFoldableInnerSvg },
  'macbook-pro': { category: 'desktop', svg: MACBOOK_PRO_SVG, render: renderMacbookProSvg },
  'macbook-air': { category: 'desktop', svg: MACBOOK_AIR_SVG, render: renderMacbookAirSvg },
  'pc-laptop': { category: 'desktop', svg: PC_LAPTOP_SVG, render: renderPcLaptopSvg },
  'studio-display': { category: 'desktop', svg: STUDIO_DISPLAY_SVG, render: renderStudioDisplaySvg },
  'imac-24': { category: 'desktop', svg: IMAC_24_SVG, render: renderImac24Svg },
  'apple-watch': { category: 'watch', svg: APPLE_WATCH_SVG, render: renderAppleWatchSvg },
  'apple-watch-ultra': { category: 'watch', svg: APPLE_WATCH_ULTRA_SVG, render: renderAppleWatchUltraSvg },
  'wear-os': { category: 'watch', svg: WEAR_OS_SVG, render: renderWearOsSvg },
  'screen-16-9': { category: 'screen', svg: FRAMELESS },
  'screen-16-10': { category: 'screen', svg: FRAMELESS },
  'screen-1-1': { category: 'screen', svg: FRAMELESS },
  'browser-chrome': { category: 'browser', svg: BROWSER_CHROME_SVG },
  'browser-safari': { category: 'browser', svg: BROWSER_SAFARI_SVG },
  'browser-minimal': { category: 'browser', svg: BROWSER_MINIMAL_SVG },
}

function isDeviceFrameOptions(
  options: BrowserChromeOptions | DeviceFrameOptions | undefined,
): options is DeviceFrameOptions {
  if (!options || typeof options !== 'object') return false
  return (
    'browserChrome' in options
    || 'orientation' in options
    || 'showCameraCutout' in options
    || 'frameFinish' in options
  )
}

export function getMockupSvg(
  id: PhoneModel,
  options?: BrowserChromeOptions | DeviceFrameOptions,
): string {
  if (isBrowserModel(id)) {
    if (!options) return REGISTRY[id].svg
    const browserOpts = isDeviceFrameOptions(options) ? options.browserChrome : options
    return browserOpts ? renderBrowserFrame(id, browserOpts) : REGISTRY[id].svg
  }

  const entry = REGISTRY[id]
  if (!entry) throw new Error(`Unknown mockup model: ${id}`)

  const frameOpts: DeviceFrameOptions = isDeviceFrameOptions(options) ? options : {}
  const { model: canonicalId, impliedHideCutout } = normalizeLegacyPlainModel(id)
  const finish: DeviceFrameFinish = supportsFrameFinish(id) && frameOpts.frameFinish
    ? frameOpts.frameFinish
    : 'dark'

  const canonicalEntry = REGISTRY[canonicalId]
  let svg = finish === 'dark'
    ? (impliedHideCutout ? entry.svg : canonicalEntry.svg)
    : (canonicalEntry.render ? canonicalEntry.render(finish) : canonicalEntry.svg)

  const hideCutout = impliedHideCutout || frameOpts.showCameraCutout === false
  if (hideCutout && supportsCameraCutout(canonicalId)) {
    svg = stripCameraCutout(svg)
  }

  if (frameOpts.orientation === 'landscape' && supportsDeviceOrientation(id)) {
    const portraitSpec = getPhoneSpec(id)
    svg = rotateMockupSvgLandscape(svg, portraitSpec.frameWidth, portraitSpec.frameHeight)
  }

  return svg
}
