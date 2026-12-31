/**
 * [INPUT]: depends on node:fs, node:path, vitest, react-dom/server, QuickWorkspace, getP1ToolsStrings, MergeQuickTool, OverlapTunerModal, SeamOverlapPills, CompressQuickTool helpers/subcomponents, ExifPrivacyBanner, CompressPreviewModal, BeforeAfterSlider, and workspace types
 * [OUTPUT]: Vitest unit and SSR component verification suite covering 4-language P1 locale strings (zero em-dashes), MergeQuickTool overlap presets & dual-mode PDF cards, OverlapTunerModal ghost overlay & keyboard math, CompressQuickTool PNG quality/target-KB modes, header/item status pills, WebP bloat suggestion banner, custom Max Edge + dimension summary, auto-trim toggle + proactive margin banner, ExifPrivacyBanner GPS/metadata inspection, and BeforeAfterSlider split/zoom logic
 * [POS]: automated verification suite for Stage 2 merge & compress upgrades in src/workspace/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { QuickWorkspace } from '../QuickWorkspace'
import { getP1ToolsStrings } from '../locales/p1ToolsLocale'
import type {
  WorkspaceCompressItem,
  WorkspaceExifSummary,
  WorkspaceImageInput,
  WorkspaceLocale,
  WorkspaceMergeSeamInfo,
} from '../types'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import {
  CompressHeaderStatusPill,
  CompressMaxEdgeControl,
  CompressPngTargetFallbackNotice,
  CompressPreviewModal,
  CompressResultList,
  CompressSuggestionBanners,
  ExifPrivacyBanner,
  buildCompressDimensionSummary,
  buildCompressHeaderPill,
  buildWebpSuggestionMessage,
  clampMaxEdgePx,
  getPngQualityModeTag,
  isAbortError,
  resolveEffectiveMaxEdge,
  runCancellableCompress,
  shouldRunWebpEstimateProbe,
} from './CompressQuickTool'
import { OverlapTunerModal, SeamOverlapPills } from './OverlapTunerModal'

const ALL_LOCALES: WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

const SAMPLE_IMG_A: WorkspaceImageInput = {
  id: 'img-a',
  name: 'chat-01.png',
  width: 1170,
  height: 2532,
  dataUrl: 'data:image/png;base64,AAA',
  sizeBytes: 420_000,
  mimeType: 'image/png',
}

const SAMPLE_IMG_B: WorkspaceImageInput = {
  id: 'img-b',
  name: 'chat-02.png',
  width: 1170,
  height: 2532,
  dataUrl: 'data:image/png;base64,BBB',
  sizeBytes: 410_000,
  mimeType: 'image/png',
}

const SAMPLE_EXIF_GPS: WorkspaceExifSummary = {
  hasExif: true,
  hasSensitiveData: true,
  tagCount: 7,
  gps: { latitude: 37.7749, longitude: -122.4194 },
  make: 'Apple',
  model: 'iPhone 16 Pro',
  software: 'iOS 18.2',
  dateTimeOriginal: '2026:10:01 14:22:08',
  exposureTime: '1/120s',
  fNumber: 'f/1.8',
  iso: 64,
  orientation: 1,
}

describe('p1ToolsLocale 4-language coverage and zero em-dash enforcement', () => {
  it('provides non-empty strings across en, zh, ja, ko with zero em-dashes in all outputs and source files', () => {
    for (const locale of ALL_LOCALES) {
      const p1 = getP1ToolsStrings(locale)
      const samples = [
        p1.merge.seamAutoFolded(240),
        p1.merge.seamCustomFolded(180),
        p1.merge.fineTune,
        p1.merge.copiedToChat,
        p1.merge.trustSubtext,
        p1.merge.pdfMultipageTitle,
        p1.merge.pdfMultipageDesc,
        p1.merge.pdfSingleTitle,
        p1.merge.pdfSingleDesc,
        p1.merge.pdfPagesCount(3),
        p1.overlapModal.title,
        p1.overlapModal.seamLabel(1, 1, 2),
        p1.overlapModal.resetToAuto(240),
        p1.compress.modeQuality,
        p1.compress.modeTargetKb,
        p1.compress.pngAutoSwitchedNote,
        p1.compress.webpFallbackNote,
        p1.compress.autoDownscaleNotice(1280, 200),
        p1.compress.preserveUnmetNotice(200),
        p1.compress.exifBannerWithGps(7),
        p1.compress.exifBannerNoGps(4),
        p1.slider.original,
        p1.slider.compressed,
        p1.slider.keyboardHint,
        p1.slider.touchHint,
      ]
      for (const text of samples) {
        expect(text.trim().length).toBeGreaterThan(0)
        expect(text).not.toContain('\u2014')
      }
    }

    const ownedFiles = [
      '../locales/p1ToolsLocale.ts',
      './MergeQuickTool.tsx',
      './OverlapTunerModal.tsx',
      './CompressQuickTool.tsx',
      './BeforeAfterSlider.tsx',
      '../engineAdapter.ts',
      '../defaultEngines.ts',
    ]
    for (const rel of ownedFiles) {
      const src = readFileSync(resolve(import.meta.dirname, rel), 'utf8')
      expect(src).not.toContain('\u2014')
    }
  })
})

describe('MergeQuickTool Stage 2 presets, dual-mode PDF, and seam fine-tuning', () => {
  it('auto-checks removeOverlap and zeroes gap/padding/radius when preset.removeOverlap is true', () => {
    const html = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'merge', mergeDirection: 'vertical', removeOverlap: true }}
        locale="zh"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html).toContain('data-testid="merge-remove-overlap-toggle"')
    expect(html).toContain('checked=""')
    expect(html).toContain('原图分辨率无损导出 · 免费无水印')
    expect(html).toContain('data-testid="merge-trust-subtext"')
  })

  it('renders dual-mode PDF radio cards with multipage A4 controls and disables Copy Image on /merge-photos-to-pdf preset', () => {
    const multipageHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'merge', mergeDirection: 'vertical', mergeFormat: 'application/pdf', pdfMode: 'multipage' }}
        locale="zh"
        theme="dark"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(multipageHtml).toContain('data-testid="merge-pdf-mode-cards"')
    expect(multipageHtml).toContain('data-testid="merge-pdf-mode-multipage"')
    expect(multipageHtml).toContain('data-testid="merge-pdf-mode-single"')
    expect(multipageHtml).toContain('标准多页文档')
    expect(multipageHtml).toContain('无缝单页长图 PDF')
    expect(multipageHtml).toContain('data-testid="merge-multipage-controls"')
    expect(multipageHtml).toContain('纸张尺寸')
    expect(multipageHtml).toContain('适应原图比例')
    expect(multipageHtml).toContain('方向')
    expect(multipageHtml).toContain('页边距')
    expect(multipageHtml).toContain('适中留白')
    expect(multipageHtml).not.toContain('data-testid="merge-remove-overlap-toggle"')

    const singlePdfHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'merge', mergeDirection: 'vertical', mergeFormat: 'application/pdf', pdfMode: 'single' }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(singlePdfHtml).toContain('Standard Multi-Page PDF')
    expect(singlePdfHtml).toContain('Single-Page Long PDF')
    expect(singlePdfHtml).toContain('data-testid="merge-remove-overlap-toggle"')
    expect(singlePdfHtml).not.toContain('data-testid="merge-multipage-controls"')
  })

  it('renders SeamOverlapPills with folded pixel counts and fine-tune trigger buttons', () => {
    const seams: WorkspaceMergeSeamInfo[] = [
      { index: 0, autoOverlapPx: 240, appliedOverlapPx: 240, fixedTopPx: 44, fixedBottomPx: 0 },
      { index: 1, autoOverlapPx: 120, appliedOverlapPx: 150, fixedTopPx: 0, fixedBottomPx: 20 },
    ]
    const html = renderToStaticMarkup(
      <SeamOverlapPills
        seams={seams}
        overrides={{ 1: 150 }}
        locale="zh"
        theme="light"
        onTuneSeam={vi.fn()}
      />,
    )
    expect(html).toContain('data-testid="merge-seam-pills"')
    expect(html).toContain('已自动折叠 240px 重叠区')
    expect(html).toContain('已微调折叠 150px 重叠区')
    expect(html).toContain('data-testid="merge-seam-tune-0"')
    expect(html).toContain('data-testid="merge-seam-tune-1"')
    expect(html).toContain('微调')
  })

  it('renders OverlapTunerModal with 50% ghost overlay, slider, numeric input, reset-to-auto, and confirm button', () => {
    const html = renderToStaticMarkup(
      <OverlapTunerModal
        open
        seamIndex={0}
        topImage={SAMPLE_IMG_A}
        bottomImage={SAMPLE_IMG_B}
        autoOverlapPx={240}
        initialOverlapPx={240}
        locale="zh"
        theme="dark"
        onConfirm={vi.fn()}
        onResetAuto={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(html).toContain('role="dialog"')
    expect(html).toContain('data-testid="overlap-tuner-modal"')
    expect(html).toContain('data-testid="overlap-ghost-viewport"')
    expect(html).toContain('data-testid="overlap-ghost-image"')
    expect(html).toContain('opacity:0.5')
    expect(html).toContain('data-testid="overlap-tuner-range"')
    expect(html).toContain('data-testid="overlap-tuner-number"')
    expect(html).toContain('恢复自动 (240px)')
    expect(html).toContain('data-testid="overlap-tuner-confirm"')
  })

  it('clamps out-of-range overlap values and handles rotated effective dimensions in OverlapTunerModal', () => {
    const rotatedBottom: WorkspaceImageInput = {
      ...SAMPLE_IMG_B,
      width: 500,
      height: 1000,
      rotation: 90,
    }
    const clampedHighHtml = renderToStaticMarkup(
      <OverlapTunerModal
        open
        seamIndex={0}
        topImage={SAMPLE_IMG_A}
        bottomImage={rotatedBottom}
        autoOverlapPx={999}
        initialOverlapPx={999}
        locale="en"
        theme="light"
        onConfirm={vi.fn()}
        onResetAuto={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    // Effective height of 500x1000 rotated 90deg is 500 -> max overlap is 500 - 16 = 484
    expect(clampedHighHtml).toContain('aria-valuemax="484"')
    expect(clampedHighHtml).toContain('aria-valuenow="484"')
    expect(clampedHighHtml).toContain('Reset to Auto (484px)')

    const clampedLowHtml = renderToStaticMarkup(
      <OverlapTunerModal
        open
        seamIndex={0}
        topImage={SAMPLE_IMG_A}
        bottomImage={rotatedBottom}
        autoOverlapPx={-50}
        initialOverlapPx={-50}
        locale="en"
        theme="light"
        onConfirm={vi.fn()}
        onResetAuto={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(clampedLowHtml).toContain('aria-valuenow="0"')
    expect(clampedLowHtml).toContain('Reset to Auto (0px)')
  })
})

describe('CompressQuickTool Target-KB, EXIF Inspector, and BeforeAfterSlider', () => {
  it('auto-activates Target-KB mode with 1-click presets and custom KB input when preset.targetSizeKb is set', () => {
    const html = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/webp', targetSizeKb: 200 }}
        locale="zh"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html).toContain('限制最大文件体积')
    expect(html).toContain('data-testid="compress-target-kb-controls"')
    expect(html).toContain('data-testid="compress-target-preset-50"')
    expect(html).toContain('data-testid="compress-target-preset-100"')
    expect(html).toContain('data-testid="compress-target-preset-200"')
    expect(html).toContain('data-testid="compress-target-preset-500"')
    expect(html).toContain('data-testid="compress-target-preset-1024"')
    expect(html).toContain('data-testid="compress-target-kb-input"')
    expect(html).toContain('value="200"')
    expect(html).toContain('data-testid="compress-trust-microcopy"')
  })

  it('renders Live Compliance Badges for target-50kb and target-100kb presets with localized trust microcopy', () => {
    const html50 = renderToStaticMarkup(
      <QuickWorkspace
        preset={{
          tool: 'compress',
          targetFormat: 'image/jpeg',
          targetSizeKb: 50,
          complianceProfile: 'target-50kb',
        }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html50).toContain('data-testid="compliance-bar-target-50kb"')
    expect(html50).toContain('Target: &lt;=50KB')
    expect(html50).toContain('JPEG / WebP')
    expect(html50).toContain('Batch Ready')
    expect(html50).toContain('data-testid="compress-target-preset-50" aria-pressed="true"')
    expect(html50).toContain('Turn off your Wi-Fi to test.')

    const html100 = renderToStaticMarkup(
      <QuickWorkspace
        preset={{
          tool: 'compress',
          targetFormat: 'image/jpeg',
          targetSizeKb: 100,
          complianceProfile: 'target-100kb',
        }}
        locale="ja"
        theme="dark"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html100).toContain('data-testid="compliance-bar-target-100kb"')
    expect(html100).toContain('100KB 目標上限')
    expect(html100).toContain('data-testid="compress-target-preset-100" aria-pressed="true"')
  })

  it('keeps PNG directly supported in Target-KB mode and renders fallback WebP notice when target is unmet', () => {
    const html = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/png', targetSizeKb: 200 }}
        locale="en"
        theme="dark"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html).not.toContain('data-testid="compress-png-autoswitch-note"')
    expect(html).toContain('data-testid="compress-target-kb-controls"')
    expect(html).toMatch(/role="radio"[^>]*aria-checked="true"[^>]*>PNG<\/button>/)

    const fallbackHtml = renderToStaticMarkup(
      <CompressPngTargetFallbackNotice
        locale="en"
        theme="dark"
        onSwitchToWebp={vi.fn()}
      />,
    )
    expect(fallbackHtml).toContain('data-testid="compress-png-target-fallback-note"')
    expect(fallbackHtml).toContain('data-testid="compress-png-target-webp-btn"')
    expect(fallbackHtml).toContain('Lossy PNG reached its minimum color palette')
    expect(fallbackHtml).toContain('Switch to WebP')
  })

  it('displays dynamic PNG quality slider mode tags for lossless (100%) vs quantized (<100%) PNG', () => {
    expect(getPngQualityModeTag(100, 'en')).toBe('Lossless optimized PNG')
    expect(getPngQualityModeTag(82, 'en')).toBe('Smart 256-color PNG')
    expect(getPngQualityModeTag(50, 'en')).toBe('Smart 96-color PNG')
    expect(getPngQualityModeTag(12, 'en')).toBe('Smart 16-color PNG')

    const pngQualityHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/png' }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(pngQualityHtml).toContain('data-testid="compress-png-mode-tag"')
    expect(pngQualityHtml).toContain('Smart 256-color PNG')
    expect(pngQualityHtml).toContain('data-testid="compress-trim-margins-toggle"')

    const webpQualityHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/webp' }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(webpQualityHtml).not.toContain('data-testid="compress-png-mode-tag"')
  })

  it('renders accurate header status pills (Total Saved / Larger / Already Optimal) and item badges without contradictory copy', () => {
    const baseItem: WorkspaceCompressItem = {
      id: 'item-1',
      blob: new Blob(['out'], { type: 'image/png' }),
      dataUrl: 'data:image/png;base64,OUT',
      originalDataUrl: 'data:image/png;base64,ORIG',
      width: 1280,
      height: 720,
      originalWidth: 2560,
      originalHeight: 1440,
      filename: 'hero-compressed.png',
      sizeBytes: 600_000,
      mimeType: 'image/png',
      originalName: 'hero.png',
      originalBytes: 1_000_000,
      outputBytes: 600_000,
      savedRatio: 0.4,
    }

    const largerItem: WorkspaceCompressItem = {
      ...baseItem,
      id: 'item-larger',
      width: 2560,
      height: 1440,
      outputBytes: 1_370_000,
      sizeBytes: 1_370_000,
      savedRatio: -0.37,
    }

    const keptItem: WorkspaceCompressItem = {
      ...baseItem,
      id: 'item-kept',
      width: 2560,
      height: 1440,
      outputBytes: 1_000_000,
      sizeBytes: 1_000_000,
      savedRatio: 0,
      keptOriginal: true,
    }

    const strippedItem: WorkspaceCompressItem = {
      ...baseItem,
      id: 'item-stripped',
      width: 2560,
      height: 1440,
      outputBytes: 980_000,
      sizeBytes: 980_000,
      savedRatio: 0.02,
      metadataStripped: true,
    }

    expect(buildCompressHeaderPill([baseItem], 'en')).toEqual({ text: 'Total Saved: -40%', variant: 'positive' })
    expect(buildCompressHeaderPill([largerItem], 'en')).toEqual({ text: 'Larger: +37%', variant: 'warning' })
    expect(buildCompressHeaderPill([keptItem], 'en')).toEqual({ text: 'Already Optimal', variant: 'positive' })

    const largerPillHtml = renderToStaticMarkup(
      <CompressHeaderStatusPill results={[largerItem]} locale="en" theme="dark" />,
    )
    expect(largerPillHtml).toContain('data-testid="compress-total-badge"')
    expect(largerPillHtml).toContain('Larger: +37%')
    expect(largerPillHtml).not.toContain('Total Saved: +37%')

    const optimalPillHtml = renderToStaticMarkup(
      <CompressHeaderStatusPill results={[keptItem]} locale="en" theme="light" />,
    )
    expect(optimalPillHtml).toContain('Already Optimal')

    const listHtml = renderToStaticMarkup(
      <CompressResultList
        results={[{ ...baseItem, trimmed: true }, keptItem, strippedItem]}
        compressMode="quality"
        locale="en"
        theme="light"
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onRemove={vi.fn()}
      />,
    )
    expect(listHtml).toContain('2560×1440 → 1280×720')
    expect(listHtml).toContain('data-testid="compress-item-trimmed-0"')
    expect(listHtml).toContain('Trimmed')
    expect(listHtml).toContain('Kept Original')
    expect(listHtml).toContain('Metadata Stripped')
  })

  it('renders bloat/keptOriginal WebP suggestion banner with single-image live estimate and generic fallback', () => {
    const keptPng: WorkspaceCompressItem = {
      id: 'k1',
      blob: new Blob(['png'], { type: 'image/png' }),
      dataUrl: 'data:image/png;base64,PNG',
      width: 1920,
      height: 1080,
      filename: 'diagram.png',
      sizeBytes: 1_000_000,
      mimeType: 'image/png',
      originalName: 'diagram.png',
      originalBytes: 1_000_000,
      outputBytes: 1_000_000,
      savedRatio: 0,
      keptOriginal: true,
    }

    expect(
      buildWebpSuggestionMessage({ locale: 'en', results: [keptPng], probeBytes: 240_000 }),
    ).toBe('Switching to WebP can shrink this image to ~234.4 KB (-76%).')
    expect(
      buildWebpSuggestionMessage({ locale: 'en', results: [keptPng], probeBytes: null }),
    ).toBe('Already optimal or larger in this format. Switching to WebP usually reduces file size significantly.')

    const estimatedBannerHtml = renderToStaticMarkup(
      <CompressSuggestionBanners
        results={[keptPng]}
        format="image/png"
        trimMargins={false}
        webpProbeBytes={240_000}
        locale="en"
        theme="dark"
        onSwitchToWebp={vi.fn()}
        onEnableTrimMargins={vi.fn()}
      />,
    )
    expect(estimatedBannerHtml).toContain('data-testid="compress-webp-suggest-banner"')
    expect(estimatedBannerHtml).toContain('data-testid="compress-switch-webp-btn"')
    expect(estimatedBannerHtml).toContain('234.4 KB (-76%)')
    expect(estimatedBannerHtml).toContain('Switch to WebP')

    const webpFormatHtml = renderToStaticMarkup(
      <CompressSuggestionBanners
        results={[keptPng]}
        format="image/webp"
        trimMargins={false}
        webpProbeBytes={240_000}
        locale="en"
        theme="dark"
        onSwitchToWebp={vi.fn()}
        onEnableTrimMargins={vi.fn()}
      />,
    )
    expect(webpFormatHtml).not.toContain('data-testid="compress-webp-suggest-banner"')
  })

  it('supports Custom Max Edge input with clamping and renders live dimension & pixel retention summary', () => {
    expect(clampMaxEdgePx(32)).toBe(64)
    expect(clampMaxEdgePx(1440)).toBe(1440)
    expect(clampMaxEdgePx(12000)).toBe(8192)
    expect(resolveEffectiveMaxEdge('0', 1200)).toBeUndefined()
    expect(resolveEffectiveMaxEdge('1280', 1200)).toBe(1280)
    expect(resolveEffectiveMaxEdge('custom', 960)).toBe(960)

    const resizedItem: WorkspaceCompressItem = {
      id: 'r1',
      blob: new Blob(['webp'], { type: 'image/webp' }),
      dataUrl: 'data:image/webp;base64,WEBP',
      width: 1280,
      height: 720,
      originalWidth: 2560,
      originalHeight: 1440,
      filename: 'shot.webp',
      sizeBytes: 120_000,
      mimeType: 'image/webp',
      originalName: 'shot.png',
      originalBytes: 2_000_000,
      outputBytes: 120_000,
      savedRatio: 0.94,
    }
    expect(buildCompressDimensionSummary(resizedItem, 'en')).toBe('2560×1440 -> 1280×720 · 25% pixels kept')

    const customHtml = renderToStaticMarkup(
      <CompressMaxEdgeControl
        maxWidthKey="custom"
        customMaxEdgePx={1440}
        primaryResult={resizedItem}
        locale="en"
        theme="light"
        onMaxWidthKeyChange={vi.fn()}
        onCustomMaxEdgeChange={vi.fn()}
      />,
    )
    expect(customHtml).toContain('Custom')
    expect(customHtml).toContain('data-testid="compress-custom-max-edge"')
    expect(customHtml).toContain('value="1440"')
    expect(customHtml).toContain('min="64"')
    expect(customHtml).toContain('max="8192"')
    expect(customHtml).toContain('data-testid="compress-dimension-summary"')
    expect(customHtml).toContain('2560×1440 -&gt; 1280×720 · 25% pixels kept')
  })

  it('renders proactive >35% margin detection banner with 1-click enable and hides it once auto-trim is active', () => {
    const paddedItem: WorkspaceCompressItem = {
      id: 'm1',
      blob: new Blob(['png'], { type: 'image/png' }),
      dataUrl: 'data:image/png;base64,PNG',
      width: 2560,
      height: 1440,
      originalWidth: 2560,
      originalHeight: 1440,
      filename: 'padded.png',
      sizeBytes: 500_000,
      mimeType: 'image/png',
      originalName: 'padded.png',
      originalBytes: 900_000,
      outputBytes: 500_000,
      savedRatio: 0.44,
      marginAreaRatio: 0.62,
      hasSignificantMargins: true,
    }

    const suggestHtml = renderToStaticMarkup(
      <CompressSuggestionBanners
        results={[paddedItem]}
        format="image/webp"
        trimMargins={false}
        locale="en"
        theme="light"
        onSwitchToWebp={vi.fn()}
        onEnableTrimMargins={vi.fn()}
      />,
    )
    expect(suggestHtml).toContain('data-testid="compress-trim-suggest-banner"')
    expect(suggestHtml).toContain('data-testid="compress-trim-enable-btn"')
    expect(suggestHtml).toContain('Detected ~62% uniform margins')
    expect(suggestHtml).toContain('Enable Auto-Trim')

    const enabledHtml = renderToStaticMarkup(
      <CompressSuggestionBanners
        results={[paddedItem]}
        format="image/webp"
        trimMargins
        locale="en"
        theme="light"
        onSwitchToWebp={vi.fn()}
        onEnableTrimMargins={vi.fn()}
      />,
    )
    expect(enabledHtml).not.toContain('data-testid="compress-trim-suggest-banner"')
  })

  it('propagates AbortSignal, suppresses AbortError cleanly, and gates background WebP probe on !isBusy', async () => {
    expect(isAbortError(new DOMException('Aborted', 'AbortError'))).toBe(true)
    const namedErr = new Error('cancelled')
    namedErr.name = 'AbortError'
    expect(isAbortError(namedErr)).toBe(true)
    expect(isAbortError(new Error('disk full'))).toBe(false)

    // 1. Signal propagation + AbortError suppression (never surfaces as UI error)
    const abortCtrl = new AbortController()
    let seenSignal: AbortSignal | undefined
    const abortingCompress = vi.fn(async (_imgs, opts) => {
      seenSignal = opts.signal
      abortCtrl.abort()
      throw new DOMException('Aborted', 'AbortError')
    })
    const abortedOutcome = await runCancellableCompress(
      abortingCompress,
      [SAMPLE_IMG_A],
      { format: 'image/png', quality: 0.82 },
      abortCtrl.signal,
      'fallback error',
    )
    expect(seenSignal).toBe(abortCtrl.signal)
    expect(abortedOutcome).toEqual({ aborted: true })

    // 2. Real non-abort error surfaces cleanly
    const failingOutcome = await runCancellableCompress(
      vi.fn(async () => {
        throw new Error('Encode failure')
      }),
      [SAMPLE_IMG_A],
      { format: 'image/png', quality: 0.82 },
      new AbortController().signal,
      'fallback error',
    )
    expect(failingOutcome).toEqual({ aborted: false, errorMessage: 'Encode failure' })

    // 3. Background WebP probe stays gated while main compression is busy
    const keptResult: WorkspaceCompressItem = {
      id: SAMPLE_IMG_A.id,
      blob: new Blob(['png'], { type: 'image/png' }),
      dataUrl: 'data:image/png;base64,PNG',
      width: 1170,
      height: 2532,
      filename: 'chat-01.png',
      sizeBytes: 420_000,
      mimeType: 'image/png',
      originalName: 'chat-01.png',
      originalBytes: 420_000,
      outputBytes: 420_000,
      savedRatio: 0,
      keptOriginal: true,
    }
    expect(
      shouldRunWebpEstimateProbe({
        format: 'image/png',
        isBusy: true,
        images: [SAMPLE_IMG_A],
        results: [keptResult],
      }),
    ).toBe(false)
    expect(
      shouldRunWebpEstimateProbe({
        format: 'image/png',
        isBusy: false,
        images: [SAMPLE_IMG_A],
        results: [keptResult],
      }),
    ).toBe(true)
    expect(
      shouldRunWebpEstimateProbe({
        format: 'image/webp',
        isBusy: false,
        images: [SAMPLE_IMG_A],
        results: [keptResult],
      }),
    ).toBe(false)
  })

  it('renders /remove-exif route intro and ExifPrivacyBanner with GPS, camera, and exposure details', () => {
    const routeHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/jpeg', inspectExif: true }}
        locale="zh"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(routeHtml).toContain('data-testid="compress-exif-intro"')

    const expandedHtml = renderToStaticMarkup(
      <ExifPrivacyBanner
        items={[{ id: 'p1', name: 'trip.heic', exif: SAMPLE_EXIF_GPS }]}
        locale="zh"
        theme="dark"
        defaultExpanded
      />,
    )
    expect(expandedHtml).toContain('data-testid="compress-exif-banner"')
    expect(expandedHtml).toContain('检测到拍摄定位 (GPS) 与设备型号等 7 项元数据 -&gt; 导出时将默认抹除')
    expect(expandedHtml).toContain('data-testid="compress-exif-details"')
    expect(expandedHtml).toContain('37.77490, -122.41940')
    expect(expandedHtml).toContain('Apple iPhone 16 Pro')
    expect(expandedHtml).toContain('2026:10:01 14:22:08')
    expect(expandedHtml).toContain('1/120s · f/1.8 · ISO 64')

    const collapsedHtml = renderToStaticMarkup(
      <ExifPrivacyBanner
        items={[{ id: 'p1', name: 'trip.heic', exif: SAMPLE_EXIF_GPS }]}
        locale="en"
        theme="light"
        defaultExpanded={false}
      />,
    )
    expect(collapsedHtml).toContain('data-testid="compress-exif-banner"')
    expect(collapsedHtml).not.toContain('data-testid="compress-exif-details"')
  })

  it('renders BeforeAfterSlider inside CompressPreviewModal with Fit/1:1/200% zoom, resolution/trimmed wiring, and Copy/Download actions', () => {
    const mockItem: WorkspaceCompressItem = {
      id: 'c1',
      blob: new Blob(['out'], { type: 'image/webp' }),
      dataUrl: 'data:image/webp;base64,OUT',
      originalDataUrl: 'data:image/png;base64,ORIG',
      trimmedOriginalDataUrl: 'data:image/png;base64,TRIMMED_ORIG',
      width: 1600,
      height: 1200,
      originalWidth: 3200,
      originalHeight: 2400,
      filename: 'shot-compressed.webp',
      sizeBytes: 186_000,
      mimeType: 'image/webp',
      originalName: 'shot.png',
      originalBytes: 4_200_000,
      outputBytes: 186_000,
      savedRatio: (4_200_000 - 186_000) / 4_200_000,
      targetBytesMet: true,
      autoDownscaled: true,
      appliedQuality: 0.78,
      trimmed: true,
    }
    const html = renderToStaticMarkup(
      <CompressPreviewModal
        item={mockItem}
        theme="dark"
        locale="zh"
        onClose={vi.fn()}
        onDownload={vi.fn()}
        onCopy={vi.fn()}
      />,
    )
    expect(html).toContain('data-testid="before-after-slider"')
    expect(html).toContain('data-testid="ba-split-viewport"')
    expect(html).toContain('data-testid="ba-zoom-100"')
    expect(html).toContain('data-testid="ba-zoom-1to1"')
    expect(html).toContain('data-testid="ba-zoom-200"')
    expect(html).toContain('data-testid="ba-view-aligned"')
    expect(html).toContain('data-testid="ba-view-side-by-side"')
    expect(html).toContain('data-testid="ba-copy-image"')
    expect(html).toContain('data-testid="ba-download-image"')
    expect(html).toContain('原图 (3200×2400 · 4.01 MB)')
    expect(html).toContain('压缩后 (1600×1200 · 181.6 KB · 节省 95.6%)')

    const standaloneHtml = renderToStaticMarkup(
      <BeforeAfterSlider
        compact
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/webp;base64,OUT"
        originalBytes={1_000_000}
        outputBytes={200_000}
        filename="demo.webp"
        width={800}
        height={600}
        locale="en"
        theme="light"
      />,
    )
    expect(standaloneHtml).toContain('Original (976.6 KB)')
    expect(standaloneHtml).toContain('Compressed (195.3 KB · Saved 80.0%)')
  })

  it('handles larger output percentages in BeforeAfterSlider and clamps extreme preset targetSizeKb bounds', () => {
    const largerHtml = renderToStaticMarkup(
      <BeforeAfterSlider
        originalSrc="data:image/png;base64,ORIG"
        compressedSrc="data:image/png;base64,OUT"
        originalBytes={1000}
        outputBytes={1250}
        filename="grow.png"
        width={400}
        height={300}
        locale="en"
        theme="dark"
      />,
    )
    expect(largerHtml).toContain('Larger +25.0%')
    expect(largerHtml).toContain('aria-valuenow="50"')
    expect(largerHtml).toContain('aria-valuemin="0"')
    expect(largerHtml).toContain('aria-valuemax="100"')

    const minKbHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/webp', targetSizeKb: 2 }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(minKbHtml).toContain('value="10"')

    const maxKbHtml = renderToStaticMarkup(
      <QuickWorkspace
        preset={{ tool: 'compress', targetFormat: 'image/webp', targetSizeKb: 99_999 }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(maxKbHtml).toContain('value="10240"')
  })
})
