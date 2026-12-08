/**
 * [INPUT]: depends on vitest; depends on getPhoneSpec from @/assets/mockups/specs; depends on getQuickMockupPlacement from ./quickDesign; depends on getQuickPreviewGeometry, makeSvgImageDataUrl, and screenshotPreserveAspectRatio from ./quickPreview
 * [OUTPUT]: verifies Quick Design live preview geometry (portrait, desktop, watch, foldable, and landscape orientation), SVG aspect-ratio fit modes, and data-URL escaping
 * [POS]: Unit test suite for src/utils/quickPreview.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, expect, it } from 'vitest'
import { getPhoneSpec } from '@/assets/mockups/specs'
import { getQuickMockupPlacement } from './quickDesign'
import { getQuickPreviewGeometry, makeSvgImageDataUrl, screenshotPreserveAspectRatio } from './quickPreview'

describe('Quick Design live preview geometry', () => {
  it.each([
    ['browser-chrome', 1600, 900],
    ['browser-safari', 1200, 1200],
    ['browser-minimal', 1080, 1350],
    ['iphone-16-pro', 1080, 1350],
    ['pixel-9', 1600, 1000],
    ['macbook-pro', 1600, 900],
    ['studio-display', 1600, 1000],
    ['foldable-inner', 1200, 1200],
    ['apple-watch-ultra', 1200, 1200],
    ['screen-1-1', 1200, 1200],
  ] as const)('uses exact Quick Design placement for %s at %dx%d', (model, width, height) => {
    const p = getQuickMockupPlacement(model, width, height)
    const spec = getPhoneSpec(model)
    const preview = getQuickPreviewGeometry(model, width, height)
    expect(preview.frameX).toBe(p.x)
    expect(preview.frameY).toBe(p.y)
    expect(preview.scale).toBe(p.scale)
    expect(preview.frameWidth).toBeCloseTo(spec.frameWidth * p.scale)
    expect(preview.frameHeight).toBeCloseTo(spec.frameHeight * p.scale)
    expect(preview.screenX).toBeCloseTo(p.x + spec.screen.x * p.scale)
    expect(preview.screenY).toBeCloseTo(p.y + spec.screen.y * p.scale)
    expect(preview.screenWidth).toBeCloseTo(spec.screen.width * p.scale)
    expect(preview.screenHeight).toBeCloseTo(spec.screen.height * p.scale)
    expect(preview.frameX).toBeGreaterThanOrEqual(0)
    expect(preview.frameY).toBeGreaterThanOrEqual(0)
  })

  it('transposes preview frame and screen dimensions when orientation is landscape', () => {
    const frameOptions = { orientation: 'landscape' as const, showCameraCutout: false }
    const p = getQuickMockupPlacement('iphone-16-pro', 1600, 900, frameOptions)
    const spec = getPhoneSpec('iphone-16-pro', frameOptions)
    const preview = getQuickPreviewGeometry('iphone-16-pro', 1600, 900, frameOptions)
    expect(preview.frameWidth).toBeGreaterThan(preview.frameHeight)
    expect(preview.screenWidth).toBeGreaterThan(preview.screenHeight)
    expect(preview.frameX).toBe(p.x)
    expect(preview.frameY).toBe(p.y)
    expect(preview.screenWidth).toBeCloseTo(spec.screen.width * p.scale)
    expect(preview.screenHeight).toBeCloseTo(spec.screen.height * p.scale)
  })

  it('keeps cover/contain/stretch consistent with the Konva editor', () => {
    expect(screenshotPreserveAspectRatio('cover')).toBe('xMidYMid slice')
    expect(screenshotPreserveAspectRatio('contain')).toBe('xMidYMid meet')
    expect(screenshotPreserveAspectRatio('fill')).toBe('none')
  })

  it('embeds the registered SVG as a local encoded image, not an HTTP request', () => {
    const data = makeSvgImageDataUrl('<svg><text>A & B</text></svg>')
    expect(data.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    expect(data).toContain('%26')
    expect(data).not.toContain('<text>')
  })
})
