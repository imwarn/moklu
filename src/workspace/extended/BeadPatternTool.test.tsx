/**
 * [INPUT]: depends on node:fs, node:path, vitest, react-dom/server, getBeadPalette from @/tools/beadPalettes, recomputeBeadPatternStats and sliceBeadBoard from @/tools/beadPatternEngine, BeadPatternTool, BeadPatternCanvas, BeadPatternBomSidebar, beadPatternDraft, and locales/beadPattern
 * [OUTPUT]: Vitest verification suite validating BeadPatternTool SSR/4-locale/light+dark rendering, locale brand defaults, lazy MODNet portraitMatting import isolation, zero em/en-dash copy hygiene, BeadPatternCanvas multi-board & toolbar semantics, BeadPatternBomSidebar stats/highlight/excluded-chips/merge-rare/dialog markup, and IndexedDB + localStorage draft/checklist persistence
 * [POS]: automated unit & SSR component test suite for the Fuse-Bead Pattern Generator UI in src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBeadPalette } from '@/tools/beadPalettes'
import { recomputeBeadPatternStats, sliceBeadBoard } from '@/tools/beadPatternEngine'
import type { WorkspaceLocale } from '../types'
import { BeadPatternBomSidebar } from './BeadPatternBomSidebar'
import { BeadPatternCanvas } from './BeadPatternCanvas'
import { BeadPatternTool } from './BeadPatternTool'
import {
  buildPrepChecklistKey,
  clearBeadPatternDraft,
  clearPrepChecklist,
  loadBeadPatternDraft,
  loadPrepChecklist,
  resetBeadDraftDbCache,
  saveBeadPatternDraft,
  savePrepChecklist,
} from './beadPatternDraft'
import {
  getBeadPatternStrings,
  hasBeadPatternLocale,
  preloadAllBeadPatternLocales,
} from './locales/beadPattern'

const ALL_LOCALES: readonly WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key)
    },
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('BeadPatternTool UI & Locales', () => {
  afterEach(async () => {
    await clearBeadPatternDraft()
    resetBeadDraftDbCache()
    vi.unstubAllGlobals()
  })

  it('renders cleanly via SSR across all 4 locales in both light and dark modes', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const locale of ALL_LOCALES) {
        const html = renderToStaticMarkup(
          <BeadPatternTool locale={locale} theme={theme} onOpenInStudio={vi.fn()} />,
        )
        expect(html).toContain(`data-theme="${theme}"`)
        expect(html).toContain('data-testid="bead-pattern-tool"')
        expect(html).toContain('data-testid="bead-upload-btn"')
        expect(html).toContain('data-testid="bead-restore-sample-btn"')
        expect(html).toContain('data-testid="bead-export-blueprint-png"')
        expect(html).toContain('data-testid="bead-export-pdf"')
        expect(html).toContain('data-testid="bead-more-exports-btn"')
        expect(html).toContain('data-testid="bead-view-tab-original"')
        expect(html).toContain('data-testid="bead-view-tab-preview"')
        expect(html).toContain('data-testid="bead-view-tab-blueprint"')
        expect(html).toContain('data-testid="bead-tool-inspect"')
        expect(html).toContain('data-testid="bead-tool-brush"')
        expect(html).toContain('data-testid="bead-tool-eraser"')
        expect(html).toContain('data-testid="bead-tool-eyedropper"')
        expect(html).toContain('data-testid="bead-ai-run-btn"')
        expect(html).toContain('data-testid="bead-bom-sidebar"')
      }
    }
  })

  it('defaults bead brand to MARD for zh and Perler for en/ja/ko', () => {
    const zhHtml = renderToStaticMarkup(<BeadPatternTool locale="zh" theme="light" />)
    expect(zhHtml).toContain('aria-checked="true" data-testid="bead-brand-mard"')
    expect(zhHtml).toContain('aria-checked="false" data-testid="bead-brand-perler"')

    for (const locale of ['en', 'ja', 'ko'] as const) {
      const html = renderToStaticMarkup(<BeadPatternTool locale={locale} theme="light" />)
      expect(html).toContain('aria-checked="true" data-testid="bead-brand-perler"')
      expect(html).toContain('aria-checked="false" data-testid="bead-brand-mard"')
    }
  })

  it('omits Open in Studio button when onOpenInStudio is undefined and renders it when provided', () => {
    const withoutStudio = renderToStaticMarkup(<BeadPatternTool locale="en" theme="light" />)
    expect(withoutStudio).not.toContain('Open in Moklu Studio')

    const withStudio = renderToStaticMarkup(
      <BeadPatternTool locale="en" theme="dark" onOpenInStudio={vi.fn()} />,
    )
    expect(withStudio).toContain('Open in Moklu Studio')
  })

  it('keeps portraitMatting strictly lazy-loaded (no static import of MODNet or onnxruntime)', () => {
    const source = readFileSync(resolve(import.meta.dirname, './BeadPatternTool.tsx'), 'utf8')
    expect(source).not.toMatch(/^import\s+.*from\s+['"]@\/tools\/portraitMatting['"]/m)
    expect(source).not.toMatch(/^import\s+.*onnxruntime/m)
    expect(source).toContain("import('@/tools/portraitMatting')")
  })

  it('loads all 4 locale dictionaries with zero em-dashes or en-dashes', async () => {
    await preloadAllBeadPatternLocales()
    for (const locale of ALL_LOCALES) {
      expect(hasBeadPatternLocale(locale)).toBe(true)
      const dict = getBeadPatternStrings(locale)
      expect(dict).not.toBeNull()
      if (!dict) continue

      const stringValues: string[] = []
      const collect = (obj: unknown) => {
        if (typeof obj === 'string') {
          stringValues.push(obj)
        } else if (Array.isArray(obj)) {
          obj.forEach(collect)
        } else if (obj && typeof obj === 'object') {
          Object.values(obj).forEach(collect)
        }
      }
      collect(dict)
      expect(stringValues.length).toBeGreaterThan(40)
      for (const value of stringValues) {
        expect(value, `Unexpected em/en dash in ${locale}: "${value}"`).not.toMatch(/[—–]/)
      }
      expect(dict.blueprint.boardSheetTitle('A')).toBeTruthy()
      expect(dict.blueprint.boardDivisionHint(2, 2, 52)).toBeTruthy()
      expect(dict.blueprint.sliceRangeHint(1, 52, 1, 52)).toBeTruthy()
      expect(dict.blueprint.footerBoard('A', 1, 4)).toBeTruthy()
    }
  })

  it('renders BeadPatternBomSidebar with stats, highlight banner, excluded chips, rare merge button, and dialog', () => {
    const palette = getBeadPalette('mard')
    const strings = getBeadPatternStrings('zh')!
    const codes = palette.colors.slice(0, 4).map((c) => c.code)
    const grid = [
      [codes[0], codes[0], codes[0], codes[0]],
      [codes[1], codes[1], codes[1], codes[2]],
      [codes[1], codes[3], '', ''],
    ]
    const stats = recomputeBeadPatternStats(grid, 'mard', 52)

    const html = renderToStaticMarkup(
      <BeadPatternBomSidebar
        theme="light"
        locale="zh"
        strings={strings}
        palette={palette}
        bom={stats.bom}
        totalBeads={stats.totalBeads}
        emptyPegs={stats.emptyPegs}
        boardCount={stats.boardCount}
        boardsX={stats.boardsX}
        boardsY={stats.boardsY}
        highlightCode={codes[0]}
        excludedCodes={[palette.colors[5].code]}
        preparedCodes={new Set([codes[0]])}
        onToggleHighlight={vi.fn()}
        onClearHighlight={vi.fn()}
        onHoverColor={vi.fn()}
        onMergeRareColors={vi.fn()}
        onTogglePrepared={vi.fn()}
        onResetPrepared={vi.fn()}
        onExcludeColor={vi.fn()}
        onRestoreExcluded={vi.fn()}
        onRestoreAllExcluded={vi.fn()}
        onSwapColor={vi.fn()}
      />,
    )

    expect(html).toContain('data-testid="bead-stat-boards"')
    expect(html).toContain('data-testid="bead-stat-colors"')
    expect(html).toContain('data-testid="bead-stat-total"')
    expect(html).toContain('data-testid="bead-highlight-banner"')
    expect(html).toContain('data-testid="bead-excluded-bar"')
    expect(html).toContain(`data-testid="bead-restore-chip-${palette.colors[5].code}"`)
    expect(html).toContain('data-testid="bead-restore-all-excluded"')
    expect(html).toContain('data-testid="bead-merge-rare-btn"')
    expect(html).toContain('<dialog')
    expect(html).toContain('<progress')
  })

  it('renders BeadPatternCanvas with multi-board selector pills when pattern spans multiple boards', () => {
    const palette = getBeadPalette('perler')
    const strings = getBeadPatternStrings('en')!
    const code = palette.colors[0].code
    // 32x16 grid with boardSize=16 -> 2x1 boards (A, B)
    const grid = Array.from({ length: 16 }, () => Array.from({ length: 32 }, () => code))
    const result = recomputeBeadPatternStats(grid, 'perler', 16)
    const slice = sliceBeadBoard(result, -1)

    const html = renderToStaticMarkup(
      <BeadPatternCanvas
        theme="dark"
        locale="en"
        strings={strings}
        brand="perler"
        palette={palette}
        sourcePreviewUrl={null}
        result={result}
        slice={slice}
        viewMode="blueprint"
        onViewModeChange={vi.fn()}
        boardIndex={-1}
        onBoardIndexChange={vi.fn()}
        editTool="brush"
        onEditToolChange={vi.fn()}
        brushCode={code}
        onBrushCodeChange={vi.fn()}
        highlightCode={null}
        canUndo={true}
        canRedo={false}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onPaintCell={vi.fn()}
        onStrokeEnd={vi.fn()}
      />,
    )

    expect(html).toContain('data-testid="bead-board-all"')
    expect(html).toContain('data-testid="bead-board-A"')
    expect(html).toContain('data-testid="bead-board-B"')
    expect(html).toContain('data-testid="bead-interactive-canvas"')
    expect(html).toContain('touch-action:none')
    expect(html).toContain('data-testid="bead-zoom-fit"')
  })
})

describe('beadPatternDraft persistence (IndexedDB + localStorage)', () => {
  afterEach(async () => {
    await clearBeadPatternDraft()
    resetBeadDraftDbCache()
    vi.unstubAllGlobals()
  })

  it('round-trips source image, settings, excluded codes, and manual grid via IndexedDB', async () => {
    const savedAt = await saveBeadPatternDraft({
      sourceDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      sourceName: 'cat-sticker',
      settings: {
        brand: 'mard',
        longEdge: 64,
        boardSize: 52,
        customBoardSize: false,
        style: 'pixel',
        maxColors: 18,
        keepAlpha: true,
        rotation: 1,
        aspect: 'square',
        cropOffset: 40,
        excludedCodes: ['A1', 'B2'],
        removeBgMode: 'flood-fill',
        floodFillTolerance: 30,
      },
      manualGrid: [
        ['H2', 'H7'],
        ['', 'H2'],
      ],
    })
    expect(savedAt).not.toBeNull()

    const loaded = await loadBeadPatternDraft()
    expect(loaded).not.toBeNull()
    expect(loaded?.sourceName).toBe('cat-sticker')
    expect(loaded?.sourceDataUrl).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(loaded?.settings.brand).toBe('mard')
    expect(loaded?.settings.excludedCodes).toEqual(['A1', 'B2'])
    expect(loaded?.manualGrid).toEqual([
      ['H2', 'H7'],
      ['', 'H2'],
    ])

    await clearBeadPatternDraft()
    const afterClear = await loadBeadPatternDraft()
    expect(afterClear).toBeNull()
  })

  it('persists per-scope BOM prep checklists independently for full sheet vs individual boards', () => {
    const storage = createMemoryStorage()
    vi.stubGlobal('window', { localStorage: storage })

    const allKey = buildPrepChecklistKey('mard', 104, 104, -1)
    const boardAKey = buildPrepChecklistKey('mard', 104, 104, 0)
    expect(allKey).not.toBe(boardAKey)

    savePrepChecklist(allKey, new Set(['H2', 'H7']))
    savePrepChecklist(boardAKey, new Set(['F5']))

    expect(Array.from(loadPrepChecklist(allKey))).toEqual(['H2', 'H7'])
    expect(Array.from(loadPrepChecklist(boardAKey))).toEqual(['F5'])

    clearPrepChecklist(allKey)
    expect(loadPrepChecklist(allKey).size).toBe(0)
    expect(Array.from(loadPrepChecklist(boardAKey))).toEqual(['F5'])
  })
})
