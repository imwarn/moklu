/**
 * [INPUT]: depends on DeviceFrameOptions from @/types; depends on getPhoneSpec from @/assets/mockups/specs; depends on getQuickMockupPlacement, QuickMockup, and QuickScreenshotFit from @/utils/quickDesign
 * [OUTPUT]: exports screenshotPreserveAspectRatio, QuickPreviewGeometry, getQuickPreviewGeometry, and makeSvgImageDataUrl
 * [POS]: lightweight SVG mockup preview geometry and data-URL helper in src/utils; aligns Quick Workspace live preview with Konva PhoneNode fit modes and parametric orientation/cutout specs
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameOptions } from '@/types'
import { getPhoneSpec } from '@/assets/mockups/specs'
import { getQuickMockupPlacement, type QuickMockup, type QuickScreenshotFit } from '@/utils/quickDesign'

/**
 * Align SVG image composition with PhoneNode.geometry's fit modes:
 * cover -> crop overflowing edges; contain -> letterbox; fill -> stretch.
 */
export function screenshotPreserveAspectRatio(fit: QuickScreenshotFit): string {
  switch (fit) {
    case 'cover': return 'xMidYMid slice'
    case 'contain': return 'xMidYMid meet'
    case 'fill': return 'none'
  }
}

export interface QuickPreviewGeometry {
  frameX: number
  frameY: number
  frameWidth: number
  frameHeight: number
  screenX: number
  screenY: number
  screenWidth: number
  screenHeight: number
  cornerRadius: number
  scale: number
}

/**
 * Derive live-preview geometry from the SAME frame spec and placement policy
 * used when saving a Quick Design. Do not store a second set of device sizes.
 */
export function getQuickPreviewGeometry(
  model: QuickMockup,
  width: number,
  height: number,
  frameOptions?: DeviceFrameOptions,
): QuickPreviewGeometry {
  const spec = getPhoneSpec(model, {
    orientation: frameOptions?.orientation,
    showCameraCutout: frameOptions?.showCameraCutout,
  })
  const placement = getQuickMockupPlacement(model, width, height, frameOptions)
  return {
    frameX: placement.x,
    frameY: placement.y,
    frameWidth: spec.frameWidth * placement.scale,
    frameHeight: spec.frameHeight * placement.scale,
    screenX: placement.x + spec.screen.x * placement.scale,
    screenY: placement.y + spec.screen.y * placement.scale,
    screenWidth: spec.screen.width * placement.scale,
    screenHeight: spec.screen.height * placement.scale,
    cornerRadius: spec.screen.cornerRadius * placement.scale,
    scale: placement.scale,
  }
}

/** SVG image embedding must escape XML characters; data URLs are not remote fetches. */
export function makeSvgImageDataUrl(xml: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
}
