/**
 * [INPUT]: depends on DeviceFrameFinish from @/types, renderPixel9Svg from ./pixel-9, and stripCameraCutout from ./frameTransform
 * [OUTPUT]: exports renderPixel9PlainSvg, PIXEL_9_PLAIN_SVG, and default export
 * [POS]: legacy Google Pixel 9 (no punch-hole camera) masked vector bezel of src/assets/mockups/; derived from pixel-9.ts and registered in registry.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { stripCameraCutout } from './frameTransform'
import { renderPixel9Svg } from './pixel-9'

/**
 * Google Pixel 9 mockup — legacy variant WITHOUT punch-hole camera.
 * ViewBox: 0 0 380 820
 */
export function renderPixel9PlainSvg(finish: DeviceFrameFinish = 'dark'): string {
  return stripCameraCutout(renderPixel9Svg(finish))
}

export const PIXEL_9_PLAIN_SVG = renderPixel9PlainSvg('dark')
export default PIXEL_9_PLAIN_SVG
