/**
 * [INPUT]: depends on node:fs, node:path, react-dom/server, vitest, getP1ToolsStrings from ../locales/p1ToolsLocale, workspace types, and BeforeAfterSlider plus its exported pure math helpers
 * [OUTPUT]: Vitest unit and SSR verification suite covering BeforeAfterSlider resolution pills, keptOriginal label, heavy-downscale notice (<25% retained pixels), Fit/1:1/200% zoom & pan clamping, divider-handle vs pan pointer routing, keyboard stepping, and trimmed aligned vs side-by-side view toggle
 * [POS]: dedicated unit test suite for BeforeAfterSlider inside src/workspace/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { getP1ToolsStrings } from '../locales/p1ToolsLocale'
import type { WorkspaceLocale } from '../types'
import {
  BeforeAfterSlider,
  MAX_ACTUAL_ZOOM_SCALE,
  buildComparisonPillLabels,
  clampPanOffset,
  clampZoomPercent,
  computeActualScale,
  computeFittedImageBox,
  computeRetainedPixelPercent,
  resolvePointerDragMode,
  resolveZoomScale,
  stepSplitByKey,
  stepZoomFromWheel,
} from './BeforeAfterSlider'

const ALL_LOCALES: WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

describe('BeforeAfterSlider resolution pills, keptOriginal label, and heavy-downscale notice', () => {
  it('contains zero em-dashes in BeforeAfterSlider source and tests', () => {
    for (const rel of ['./BeforeAfterSlider.tsx', './BeforeAfterSlider.test.tsx']) {
      const src = readFileSync(resolve(import.meta.dirname, rel), 'utf8')
      expect(src).not.toContain('\u2014')
    }
  })

  it('keeps compact backward-compatible pill copy when dimensions did not change', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={1_000_000}
        outputBytes={200_000}
        filename="hero.webp"
        width={1200}
        height={800}
        locale="en"
        theme="light"
      />,
    )
    expect(html).toContain('Original (976.6 KB)')
    expect(html).toContain('Compressed (195.3 KB · Saved 80.0%)')
    expect(html).not.toContain('1200×800')
    expect(html).not.toContain('data-testid="ba-downscale-note"')
  })

  it('shows original and output dimensions on both pills when dimensions changed', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={4_000_000}
        outputBytes={240_000}
        filename="soldier.webp"
        width={1280}
        height={720}
        originalWidth={2560}
        originalHeight={1440}
        locale="en"
        theme="dark"
      />,
    )
    expect(html).toContain('Original (2560×1440 · 3.81 MB)')
    expect(html).toContain('Compressed (1280×720 · 234.4 KB · Saved 94.0%)')
    // 1280x720 vs 2560x1440 retains exactly 25% pixels -> NOT < 25%, so heavy-downscale notice stays hidden
    expect(html).not.toContain('data-testid="ba-downscale-note"')
  })

  it('renders keptOriginalLabel across all 4 locales instead of Saved 0.0% or Larger', () => {
    for (const locale of ALL_LOCALES) {
      const p1 = getP1ToolsStrings(locale)
      const html = renderToStaticMarkup(
        <BeforeAfterSlider
          originalSrc="data:image/png;base64,ORIG"
          compressedSrc="data:image/png;base64,ORIG"
          originalBytes={350_000}
          outputBytes={350_000}
          filename="already-optimal.png"
          width={1024}
          height={768}
          keptOriginal
          locale={locale}
          theme="light"
        />,
      )
      expect(html).toContain(p1.slider.keptOriginalLabel)
      expect(html).not.toContain('0.0%')
      expect(html).not.toContain(p1.slider.larger)
    }

    const withDims = buildComparisonPillLabels({
      sliderStrings: getP1ToolsStrings('en').slider,
      originalBytes: 500_000,
      outputBytes: 520_000,
      width: 1000,
      height: 500,
      originalWidth: 2000,
      originalHeight: 1000,
      keptOriginal: true,
    })
    expect(withDims.rightPillText).toContain('1000×500')
    expect(withDims.rightPillText).toContain('Kept Original')
    expect(withDims.rightPillText).not.toContain('Larger')
  })

  it('renders gentle heavy-downscale notice only when not trimmed and retained pixels < 25%', () => {
    expect(computeRetainedPixelPercent(2560, 1440, 800, 450)).toBe(10)
    expect(computeRetainedPixelPercent(3200, 2400, 1600, 1200)).toBe(25)

    for (const locale of ALL_LOCALES) {
      const p1 = getP1ToolsStrings(locale)
      const html = renderToStaticMarkup(
        <BeforeAfterSlider
          originalSrc="data:image/png;base64,ORIG"
          compressedSrc="data:image/webp;base64,OUT"
          originalBytes={5_000_000}
          outputBytes={120_000}
          filename="poster.webp"
          width={800}
          height={450}
          originalWidth={2560}
          originalHeight={1440}
          locale={locale}
          theme="dark"
        />,
      )
      expect(html).toContain('data-testid="ba-downscale-note"')
      expect(html).toContain(p1.slider.heavyDownscaleNote(2560, 1440, 800, 450, 10))
    }

    // Suppressed when isTrimmed is true
    const trimmedHtml = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        trimmedOriginalSrc="data:image/png;base64,TRIM"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={5_000_000}
        outputBytes={120_000}
        filename="soldier.webp"
        width={400}
        height={800}
        originalWidth={2560}
        originalHeight={1440}
        isTrimmed
        locale="en"
        theme="light"
      />,
    )
    expect(trimmedHtml).not.toContain('data-testid="ba-downscale-note"')
  })
})

describe('BeforeAfterSlider Fit/1:1/200% zoom, pan clamping, and divider-vs-pan interaction', () => {
  it('renders Fit, 1:1, and 200% zoom buttons, dedicated divider handle, and pan hint copy', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={2_000_000}
        outputBytes={400_000}
        filename="portrait.webp"
        width={1600}
        height={2400}
        locale="en"
        theme="dark"
        onCopy={vi.fn()}
        onDownload={vi.fn()}
      />,
    )
    expect(html).toContain('data-testid="ba-zoom-100" aria-pressed="true"')
    expect(html).toContain('Fit')
    expect(html).toContain('data-testid="ba-zoom-1to1" aria-pressed="false"')
    expect(html).toContain('1:1')
    expect(html).toContain('data-testid="ba-zoom-200" aria-pressed="false"')
    expect(html).toContain('200%')
    expect(html).toContain('data-testid="ba-divider-handle"')
    expect(html).toContain('cursor-ew-resize')
    expect(html).toContain(getP1ToolsStrings('en').slider.panHint)
  })

  it('computes accurate 1:1 scale, caps extreme 8K images, and never upscales small images', () => {
    expect(computeFittedImageBox(640, 400, 2560, 1440)).toEqual({ width: 640, height: 360 })
    expect(computeActualScale(2560, 1440, 640, 400)).toBeCloseTo(4, 5)

    // Tall portrait 800x1600 in 640x400 fits to 200x400 -> 1:1 scale is 4x
    expect(computeFittedImageBox(640, 400, 800, 1600)).toEqual({ width: 200, height: 400 })
    expect(computeActualScale(800, 1600, 640, 400)).toBeCloseTo(4, 5)

    // Huge 8K image capped safely at MAX_ACTUAL_ZOOM_SCALE
    expect(computeActualScale(8000, 6000, 640, 400)).toBe(MAX_ACTUAL_ZOOM_SCALE)

    // Small image already fits at 1:1 CSS pixels
    expect(computeActualScale(300, 200, 640, 400)).toBe(1)

    // Fallback when viewport is unmeasured (0x0)
    expect(computeActualScale(2560, 1440, 0, 0)).toBeCloseTo(4, 5)

    expect(resolveZoomScale('fit', 200, 2560, 1440, 640, 400)).toBe(1)
    expect(resolveZoomScale('1:1', 100, 2560, 1440, 640, 400)).toBeCloseTo(4, 5)
    expect(resolveZoomScale('custom', 200, 2560, 1440, 640, 400)).toBe(2)
  })

  it('supports smooth wheel zoom across 100%..400% and clamps pan offsets to reachable image bounds', () => {
    expect(clampZoomPercent(50)).toBe(100)
    expect(clampZoomPercent(999)).toBe(400)
    expect(stepZoomFromWheel(100, -100)).toBe(125)
    expect(stepZoomFromWheel(375, -100)).toBe(400)
    expect(stepZoomFromWheel(400, -100)).toBe(400)
    expect(stepZoomFromWheel(125, 100)).toBe(100)
    expect(stepZoomFromWheel(100, 100)).toBe(100)

    // Fit mode always resets pan to {0, 0}
    expect(clampPanOffset(120, -200, 1, 640, 400, 800, 1600)).toEqual({ x: 0, y: 0 })

    // Tall portrait 800x1600 in 640x400 (fitted 200x400) at 200%:
    // scaled 400x800 -> maxPanX = 0, maxPanY = (800 - 400) / 2 = 200 (reaches top face and bottom boots!)
    expect(clampPanOffset(50, 350, 2, 640, 400, 800, 1600)).toEqual({ x: 0, y: 200 })
    expect(clampPanOffset(-50, -350, 2, 640, 400, 800, 1600)).toEqual({ x: 0, y: -200 })

    // At 1:1 (scale 4): scaled 800x1600 -> maxPanX = 80, maxPanY = 600
    expect(clampPanOffset(500, 900, 4, 640, 400, 800, 1600)).toEqual({ x: 80, y: 600 })
    expect(clampPanOffset(-500, -900, 4, 640, 400, 800, 1600)).toEqual({ x: -80, y: -600 })
  })

  it('routes pointer drags cleanly between divider handle and image panning based on zoom state', () => {
    // At Fit (not zoomed): dragging anywhere moves split divider
    expect(resolvePointerDragMode(false, false)).toBe('split')
    expect(resolvePointerDragMode(false, true)).toBe('split')

    // When zoomed (1:1 or 200%): divider handle moves split; viewport canvas pans image
    expect(resolvePointerDragMode(true, true)).toBe('split')
    expect(resolvePointerDragMode(true, false)).toBe('pan')

    // Keyboard stepping works consistently regardless of zoom
    expect(stepSplitByKey(50, 'ArrowLeft', false)).toBe(48)
    expect(stepSplitByKey(50, 'ArrowRight', true)).toBe(60)
    expect(stepSplitByKey(50, 'Home', false)).toBe(0)
    expect(stepSplitByKey(50, 'End', false)).toBe(100)
    expect(stepSplitByKey(50, 'Enter', false)).toBeNull()

    // Zoomed SSR viewport switches cursor to cursor-grab and activates active zoom button
    const zoomed200Html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={2_000_000}
        outputBytes={400_000}
        filename="armor.webp"
        width={1200}
        height={1800}
        initialZoomMode="custom"
        initialZoomPercent={200}
        locale="en"
        theme="dark"
      />,
    )
    expect(zoomed200Html).toContain('data-testid="ba-zoom-200" aria-pressed="true"')
    expect(zoomed200Html).toContain('cursor-grab')
    expect(zoomed200Html).toContain('translate3d(0px, 0px, 0) scale(2)')

    const zoomedActualHtml = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={2_000_000}
        outputBytes={400_000}
        filename="armor.webp"
        width={2560}
        height={1440}
        initialZoomMode="1:1"
        locale="en"
        theme="light"
      />,
    )
    expect(zoomedActualHtml).toContain('data-testid="ba-zoom-1to1" aria-pressed="true"')
    expect(zoomedActualHtml).toContain('data-testid="ba-zoom-indicator"')
    expect(zoomedActualHtml).toContain('400%')
    expect(zoomedActualHtml).toContain('cursor-grab')
  })
})

describe('BeforeAfterSlider trimmed aspect-ratio alignment and side-by-side toggle', () => {
  it('defaults to pixel-aligned trimmed original on left layer with full original pill metadata and note', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,FULL_ORIG"
        trimmedOriginalSrc="data:image/png;base64,TRIMMED_ORIG"
        compressedSrc="data:image/webp;base64,COMPRESSED_OUT"
        originalBytes={3_200_000}
        outputBytes={220_000}
        filename="ancient-soldier.webp"
        width={760}
        height={1380}
        originalWidth={2560}
        originalHeight={1440}
        isTrimmed
        locale="zh"
        theme="dark"
      />,
    )
    const p1 = getP1ToolsStrings('zh')
    expect(html).toContain('data-testid="ba-view-aligned" aria-pressed="true"')
    expect(html).toContain('data-testid="ba-view-side-by-side" aria-pressed="false"')
    expect(html).toContain(p1.slider.viewModeAligned)
    expect(html).toContain(p1.slider.viewModeSideBySide)
    expect(html).toContain('src="data:image/png;base64,TRIMMED_ORIG"')
    expect(html).not.toContain('src="data:image/png;base64,FULL_ORIG"')
    expect(html).toContain('2560×1440')
    expect(html).toContain('760×1380')
    expect(html).toContain('data-testid="ba-trimmed-note"')
    expect(html).toContain(p1.slider.trimmedCompareNote)
    expect(html).not.toContain('data-testid="ba-side-by-side"')
  })

  it('renders 2-column side-by-side view with full uncropped original and zoomed compressed output', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,FULL_ORIG"
        trimmedOriginalSrc="data:image/png;base64,TRIMMED_ORIG"
        compressedSrc="data:image/webp;base64,COMPRESSED_OUT"
        originalBytes={3_200_000}
        outputBytes={220_000}
        filename="ancient-soldier.webp"
        width={760}
        height={1380}
        originalWidth={2560}
        originalHeight={1440}
        isTrimmed
        initialViewMode="side-by-side"
        initialZoomMode="custom"
        initialZoomPercent={200}
        locale="en"
        theme="light"
      />,
    )
    expect(html).toContain('data-testid="ba-view-aligned" aria-pressed="false"')
    expect(html).toContain('data-testid="ba-view-side-by-side" aria-pressed="true"')
    expect(html).toContain('data-testid="ba-side-by-side"')
    expect(html).not.toContain('data-testid="ba-split-viewport"')
    expect(html).not.toContain('data-testid="ba-trimmed-note"')
    expect(html).toContain('src="data:image/png;base64,FULL_ORIG"')
    expect(html).toContain('src="data:image/webp;base64,COMPRESSED_OUT"')
    expect(html).toContain('data-testid="ba-left-label"')
    expect(html).toContain('data-testid="ba-right-label"')
    expect(html).toContain('translate3d(0px, 0px, 0) scale(2)')
  })

  it('omits aligned/side-by-side toggle when isTrimmed is false or trimmedOriginalSrc is absent', () => {
    const html = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,FULL_ORIG"
        compressedSrc="data:image/webp;base64,COMPRESSED_OUT"
        originalBytes={1_000_000}
        outputBytes={300_000}
        filename="plain.webp"
        width={800}
        height={600}
        isTrimmed
        locale="en"
        theme="light"
      />,
    )
    expect(html).not.toContain('data-testid="ba-view-aligned"')
    expect(html).not.toContain('data-testid="ba-view-side-by-side"')
    expect(html).not.toContain('data-testid="ba-trimmed-note"')
  })
})
