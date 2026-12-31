/**
 * [INPUT]: depends on node:fs, node:path, vitest, react-dom/server, QuickWorkspace, ComplianceBadgeBar builders, presetDraftMerge helpers, and getWorkspaceStrings from ./index
 * [OUTPUT]: Vitest suite validating preset-priority draft restoration across Compress/IdPhoto/Resize, 4R/A4 print sheet layout math, live pass/warn compliance badges across all 6 profiles, Discord emoji Resize preset behavior, and zero em-dash/en-dash compliance across all new/touched workspace files
 * [POS]: dedicated unit & SSR verification suite in src/workspace covering the 6 long-tail preset workflows without pushing workspace.test.tsx past 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  ComplianceBadgeBar,
  QuickWorkspace,
  buildCompressComplianceBadges,
  buildDiscordEmojiComplianceBadges,
  buildIdPhotoComplianceBadges,
  computeExpectedSheetLayout,
  getWorkspaceStrings,
  mergeCompressDraftWithPreset,
  mergeIdPhotoDraftWithPreset,
  mergeResizeDraftWithPreset,
  type WorkspaceBlobOutput,
  type WorkspaceCompressItem,
  type WorkspaceIdPhotoRenderOutput,
  type WorkspaceLocale,
} from './index'

const ALL_LOCALES: WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

function makeBlobOutput(width: number, height: number, sizeBytes: number, mimeType = 'image/png'): WorkspaceBlobOutput {
  return {
    blob: new Blob(['x'], { type: mimeType }),
    dataUrl: `data:${mimeType};base64,MOCK`,
    width,
    height,
    filename: 'output.png',
    sizeBytes,
    mimeType,
  }
}

describe('Preset-Priority Draft Restoration', () => {
  it('protects explicit Compress preset targetSizeKb and targetFormat while still restoring non-preset settings', () => {
    const patch = mergeCompressDraftWithPreset(
      {
        compressMode: 'quality',
        targetKb: 500,
        format: 'image/webp',
        qualityPercent: 76,
        maxWidthKey: 'custom',
        customMaxEdgePx: 1440,
        trimMargins: true,
        preserveOriginalDimensions: true,
      },
      {
        tool: 'compress',
        targetFormat: 'image/jpeg',
        targetSizeKb: 50,
        complianceProfile: 'target-50kb',
      },
    )
    expect(patch.compressMode).toBeUndefined()
    expect(patch.targetKb).toBeUndefined()
    expect(patch.format).toBeUndefined()
    expect(patch.qualityPercent).toBe(76)
    expect(patch.maxWidthKey).toBe('custom')
    expect(patch.customMaxEdgePx).toBe(1440)
    expect(patch.trimMargins).toBe(true)
    expect(patch.preserveOriginalDimensions).toBe(true)

    // Without explicit route presets, all draft settings restore cleanly and PNG stays supported in target-kb mode.
    const genericPatch = mergeCompressDraftWithPreset(
      {
        compressMode: 'target-kb',
        targetKb: 100,
        format: 'image/png',
        qualityPercent: 80,
        customMaxEdgePx: 99_999,
        trimMargins: false,
      },
      { tool: 'compress' },
    )
    expect(genericPatch.compressMode).toBe('target-kb')
    expect(genericPatch.targetKb).toBe(100)
    expect(genericPatch.format).toBe('image/png')
    expect(genericPatch.pngAutoSwitched).toBeFalsy()
    expect(genericPatch.customMaxEdgePx).toBe(8192)
    expect(genericPatch.trimMargins).toBe(false)
  })

  it('protects explicit IdPhoto preset idPhotoPreset, idPhotoBg, targetSizeKb, and targetFormat from stale drafts', () => {
    const patch = mergeIdPhotoDraftWithPreset(
      {
        presetId: 'cn-1inch',
        background: '#438EDB',
        targetSizeKb: 30,
        format: 'image/png',
        mattingMode: 'pure-backdrop',
        edgeShift: -0.5,
        edgeFeather: 1.2,
        sheetPaper: 'a4',
        cropMarks: false,
      },
      {
        tool: 'id-photo',
        idPhotoPreset: 'us-passport',
        idPhotoBg: '#FFFFFF',
        targetSizeKb: 240,
        complianceProfile: 'ds-160',
      },
    )
    expect(patch.presetId).toBeUndefined()
    expect(patch.background).toBeUndefined()
    expect(patch.targetSizeKb).toBeUndefined()
    expect(patch.format).toBeUndefined()
    expect(patch.mattingMode).toBe('pure-backdrop')
    expect(patch.edgeShift).toBe(-0.5)
    expect(patch.edgeFeather).toBe(1.2)
    expect(patch.sheetPaper).toBe('a4')
    expect(patch.cropMarks).toBe(false)

    const genericPatch = mergeIdPhotoDraftWithPreset(
      { presetId: 'cn-exam', background: '#D92B2B', targetSizeKb: 30, format: 'image/jpeg' },
      { tool: 'id-photo' },
    )
    expect(genericPatch.presetId).toBe('cn-exam')
    expect(genericPatch.background).toBe('#D92B2B')
    expect(genericPatch.targetSizeKb).toBe(30)
    expect(genericPatch.format).toBe('image/jpeg')
  })

  it('protects explicit Resize preset resizeMode, resizeWidth, resizeHeight, resizeBy, and enableSolidBgRemoval', () => {
    const patch = mergeResizeDraftWithPreset(
      {
        mode: 'pad',
        resizeBy: 'scale',
        scalePercent: 75,
        widthPx: 1920,
        heightPx: 1080,
        lockAspect: false,
        borderPx: 64,
        removeSolidBackdrop: true,
      },
      {
        tool: 'resize',
        resizeMode: 'resize',
        resizeWidth: 128,
        resizeHeight: 128,
        enableSolidBgRemoval: true,
        complianceProfile: 'discord-emoji',
      },
    )
    expect(patch.mode).toBeUndefined()
    expect(patch.resizeBy).toBeUndefined()
    expect(patch.widthPx).toBeUndefined()
    expect(patch.heightPx).toBeUndefined()
    expect(patch.removeSolidBackdrop).toBeUndefined()
    expect(patch.scalePercent).toBe(75)
    expect(patch.lockAspect).toBe(false)
    expect(patch.borderPx).toBe(64)

    const genericPatch = mergeResizeDraftWithPreset(
      { mode: 'crop', resizeBy: 'scale', widthPx: 800, heightPx: 600, removeSolidBackdrop: true },
      { tool: 'resize' },
    )
    expect(genericPatch.mode).toBe('crop')
    expect(genericPatch.resizeBy).toBe('scale')
    expect(genericPatch.widthPx).toBe(800)
    expect(genericPatch.heightPx).toBe(600)
    expect(genericPatch.removeSolidBackdrop).toBe(true)
  })
})

describe('4R / A4 Print Sheet Layout Math', () => {
  it('auto-tiles 600x600px US 2x2" photos into 6 copies (3x2 tightFit) on 4R and switches to 2 copies on safe-margin', () => {
    const autoUs = computeExpectedSheetLayout(600, 600, '4r-6inch', 'auto')
    expect(autoUs.count).toBe(6)
    expect(autoUs.columns).toBe(3)
    expect(autoUs.rows).toBe(2)
    expect(autoUs.tightFit).toBe(true)
    expect(autoUs.sheetWidthPx).toBe(1800)
    expect(autoUs.sheetHeightPx).toBe(1200)

    const safeUs = computeExpectedSheetLayout(600, 600, '4r-6inch', 'safe-margin')
    expect(safeUs.count).toBe(2)
    expect(safeUs.columns).toBe(2)
    expect(safeUs.rows).toBe(1)
    expect(safeUs.tightFit).toBe(false)

    const autoCn1Inch = computeExpectedSheetLayout(295, 413, '4r-6inch', 'auto')
    expect(autoCn1Inch.tightFit).toBe(false)
    expect(autoCn1Inch.count).toBeGreaterThanOrEqual(8)

    const a4Us = computeExpectedSheetLayout(600, 600, 'a4', 'tight')
    expect(a4Us.tightFit).toBe(false)
    expect(a4Us.sheetWidthPx).toBe(2480)
    expect(a4Us.sheetHeightPx).toBe(3508)
  })
})

describe('Live Compliance Badges & Discord Emoji Resize Preset', () => {
  it('renders Discord emoji preset with 128x128 inputs, optional unchecked solid-bg toggle, compliance badges, and trust microcopy', () => {
    const html = renderToStaticMarkup(
      <QuickWorkspace
        preset={{
          tool: 'resize',
          resizeMode: 'resize',
          resizeWidth: 128,
          resizeHeight: 128,
          targetSizeKb: 256,
          enableSolidBgRemoval: true,
          complianceProfile: 'discord-emoji',
        }}
        locale="en"
        theme="light"
        onOpenInStudio={vi.fn()}
      />,
    )
    expect(html).toContain('data-testid="compliance-bar-discord-emoji"')
    expect(html).toContain('&lt;=128×128px')
    expect(html).toContain('Transparent PNG')
    expect(html).toContain('&lt;256KB')
    expect(html).toContain('data-testid="resize-width-input"')
    expect(html).toContain('value="128"')
    expect(html).toContain('data-testid="resize-height-input"')
    expect(html).toContain('data-testid="resize-remove-solid-bg-toggle"')
    expect(html).not.toContain('data-testid="resize-remove-solid-bg-toggle" checked=""')
    expect(html).toContain('Remove solid background (transparent PNG)')
    expect(html).toContain('data-testid="resize-trust-microcopy"')
    expect(html).toContain('Turn off your Wi-Fi to test.')
  })

  it('flips compliance badges between green pass and amber warn when settings or outputs diverge from spec', () => {
    // DS-160 pass vs off-spec warn
    const dsPass = buildIdPhotoComplianceBadges({
      profile: 'ds-160',
      locale: 'en',
      targetWidthPx: 600,
      targetHeightPx: 600,
      targetSizeKb: 240,
      background: '#FFFFFF',
      effectiveFormat: 'image/jpeg',
      renderedPhoto: {
        ...makeBlobOutput(600, 600, 148_000, 'image/jpeg'),
        targetBytesMet: true,
      } as WorkspaceIdPhotoRenderOutput,
      sheetPaper: '4r-6inch',
      sheetLayoutMode: 'auto',
      sheetOutput: null,
    })
    expect(dsPass.badges.every((b) => b.status === 'pass')).toBe(true)
    expect(dsPass.badges.find((b) => b.id === 'size-limit')?.label).toContain('144.5 KB / <=240KB')

    const dsWarn = buildIdPhotoComplianceBadges({
      profile: 'ds-160',
      locale: 'en',
      targetWidthPx: 413,
      targetHeightPx: 531,
      targetSizeKb: 0,
      background: '#438EDB',
      effectiveFormat: 'image/png',
      renderedPhoto: makeBlobOutput(413, 531, 320_000, 'image/png'),
      sheetPaper: '4r-6inch',
      sheetLayoutMode: 'auto',
      sheetOutput: null,
    })
    expect(dsWarn.badges.every((b) => b.status === 'warn')).toBe(true)

    // Compress 50KB post-upload pass vs over-limit warn
    const itemUnder: WorkspaceCompressItem = {
      ...makeBlobOutput(800, 600, 44_000, 'image/jpeg'),
      id: 'c1',
      originalName: 'doc.jpg',
      originalBytes: 250_000,
      outputBytes: 44_000,
      savedRatio: 0.824,
      targetBytesMet: true,
    }
    const compPass = buildCompressComplianceBadges({
      profile: 'target-50kb',
      locale: 'en',
      compressMode: 'target-kb',
      targetKb: 50,
      format: 'image/jpeg',
      results: [itemUnder],
    })
    expect(compPass.badges.find((b) => b.id === 'size-limit')?.status).toBe('pass')

    const compWarn = buildCompressComplianceBadges({
      profile: 'target-50kb',
      locale: 'en',
      compressMode: 'target-kb',
      targetKb: 50,
      format: 'image/jpeg',
      results: [{ ...itemUnder, outputBytes: 68_000, sizeBytes: 68_000, targetBytesMet: false }],
    })
    expect(compWarn.badges.find((b) => b.id === 'size-limit')?.status).toBe('warn')

    // Discord emoji over-dimension & over-256KB warning
    const discordWarn = buildDiscordEmojiComplianceBadges({
      locale: 'en',
      mode: 'resize',
      resizeBy: 'pixels',
      widthPx: 256,
      heightPx: 256,
      background: '#ffffff',
      currentOutput: makeBlobOutput(256, 256, 300_000, 'image/png'),
    })
    expect(discordWarn.badges.find((b) => b.id === 'dimensions')?.status).toBe('warn')
    expect(discordWarn.badges.find((b) => b.id === 'size-limit')?.status).toBe('warn')

    // ComplianceBadgeBar renders warning data-status cleanly
    const warnHtml = renderToStaticMarkup(
      <ComplianceBadgeBar
        profile="discord-emoji"
        title={discordWarn.title}
        badges={discordWarn.badges}
        locale="en"
        theme="dark"
      />,
    )
    expect(warnHtml).toContain('data-status="warn"')
    expect(warnHtml).toContain('data-testid="compliance-badge-dimensions"')
  })

  it('keeps all 4 locales and newly modified workspace source files 100% free of em-dashes and en-dashes', () => {
    for (const locale of ALL_LOCALES) {
      const s = getWorkspaceStrings(locale)
      expect(s.common.localTrustMicrocopy.trim().length).toBeGreaterThan(0)
      expect(s.resize.removeSolidBackdropLabel.trim().length).toBeGreaterThan(0)
      expect(s.idPhoto.downloadSheetJpg.trim().length).toBeGreaterThan(0)
      expect(s.idPhoto.sheetLayoutTight6Up.trim().length).toBeGreaterThan(0)
      const serialized = JSON.stringify(s)
      expect(serialized).not.toContain('\u2014')
      expect(serialized).not.toContain('\u2013')
    }

    const auditedFiles = [
      'types.ts',
      'i18n.ts',
      'presetDraftMerge.ts',
      'complianceBadges.ts',
      'ComplianceBadgeBar.tsx',
      'defaultIdPhotoEngine.ts',
      'defaultEngines.ts',
      'engineAdapter.ts',
      'QuickWorkspace.tsx',
      'locales/en.ts',
      'locales/zh.ts',
      'locales/ja.ts',
      'locales/ko.ts',
      'locales/idPhotoLocale.ts',
      'locales/p1ToolsLocale.ts',
      'tools/CompressQuickTool.tsx',
      'tools/IdPhotoControlsSidebar.tsx',
      'tools/IdPhotoPreviewStage.tsx',
      'tools/IdPhotoQuickTool.tsx',
      'tools/ResizePreviewStage.tsx',
      'tools/ResizeQuickTool.tsx',
    ]
    for (const rel of auditedFiles) {
      const content = readFileSync(resolve(import.meta.dirname, rel), 'utf8')
      expect(content, `${rel} must not contain em-dash (U+2014)`).not.toContain('\u2014')
      expect(content, `${rel} must not contain en-dash (U+2013)`).not.toContain('\u2013')
    }
  })
})
