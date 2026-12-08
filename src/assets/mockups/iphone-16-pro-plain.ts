/**
 * [INPUT]: depends on DeviceFrameFinish from @/types, renderIphone16ProSvg from ./iphone-16-pro, and stripCameraCutout from ./frameTransform
 * [OUTPUT]: exports renderIphone16ProPlainSvg, IPHONE_16_PRO_PLAIN_SVG, and default export
 * [POS]: legacy iPhone 16 Pro (no Dynamic Island) masked vector bezel of src/assets/mockups/; derived from iphone-16-pro.ts and registered in registry.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { stripCameraCutout } from './frameTransform'
import { renderIphone16ProSvg } from './iphone-16-pro'

/**
 * iPhone 16 Pro mockup — legacy variant WITHOUT Dynamic Island.
 * ViewBox: 0 0 390 844
 */
export function renderIphone16ProPlainSvg(finish: DeviceFrameFinish = 'dark'): string {
  return stripCameraCutout(renderIphone16ProSvg(finish))
}

export const IPHONE_16_PRO_PLAIN_SVG = renderIphone16ProPlainSvg('dark')
export default IPHONE_16_PRO_PLAIN_SVG
