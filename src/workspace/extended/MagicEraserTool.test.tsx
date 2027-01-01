/**
 * [INPUT]: depends on node:fs, node:path, vitest, react-dom/server, MagicEraserTool, ExtendedToolShell, and ./locales/magicEraser
 * [OUTPUT]: Vitest verification suite validating MagicEraserTool SSR/4-locale/light+dark rendering, Brush & Box erase modes, opt-in 0MB default AnnotateEraserBar controls, zero static onnxruntime-web import, ExtendedToolShell registration, and zero em/en-dash locale hygiene
 * [POS]: automated unit & SSR component test suite for the standalone Magic Eraser UI in src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { WorkspaceLocale } from '../types'
import { ExtendedToolShell, preloadExtendedTool } from './ExtendedToolShell'
import { MagicEraserTool } from './MagicEraserTool'
import {
  getMagicEraserStrings,
  hasMagicEraserLocale,
  preloadAllMagicEraserLocales,
} from './locales/magicEraser'

const ALL_LOCALES: readonly WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

describe('MagicEraserTool standalone extended workspace & locales', () => {
  it('renders cleanly via SSR across all 4 locales in both light and dark modes with 0MB fast engine selected by default', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const locale of ALL_LOCALES) {
        const html = renderToStaticMarkup(
          <MagicEraserTool locale={locale} theme={theme} onOpenInStudio={vi.fn()} />,
        )
        expect(html).toContain(`data-theme="${theme}"`)
        expect(html).toContain('data-testid="magic-eraser-tool"')
        expect(html).toContain('data-testid="magic-eraser-upload-btn"')
        expect(html).toContain('data-testid="magic-eraser-sample-btn"')
        expect(html).toContain('data-testid="magic-eraser-mode-brush"')
        expect(html).toContain('data-testid="magic-eraser-mode-rect"')
        expect(html).toContain('data-testid="magic-eraser-undo"')
        expect(html).toContain('data-testid="magic-eraser-redo"')
        expect(html).toContain('data-testid="magic-eraser-clear"')
        expect(html).toContain('data-testid="magic-eraser-compare-btn"')
        expect(html).toContain('data-testid="magic-eraser-stage"')
        expect(html).toContain('data-testid="annotate-eraser-bar"')
        expect(html).toContain('data-testid="erase-mode-fast"')
        expect(html).toContain('data-testid="erase-download-ai-btn"')
        expect(html).toContain('data-testid="magic-eraser-download-btn"')
        expect(html).toContain('data-testid="magic-eraser-copy-btn"')
      }
    }
  })

  it('omits Open in Studio button when onOpenInStudio is undefined and renders it when provided', () => {
    const withoutStudio = renderToStaticMarkup(<MagicEraserTool locale="en" theme="light" />)
    expect(withoutStudio).not.toContain('Open in Moklu Studio')

    const withStudio = renderToStaticMarkup(
      <MagicEraserTool locale="en" theme="dark" onOpenInStudio={vi.fn()} />,
    )
    expect(withStudio).toContain('Open in Moklu Studio')
  })

  it('keeps onnxruntime-web strictly unimported statically inside MagicEraserTool', () => {
    const source = readFileSync(resolve(import.meta.dirname, './MagicEraserTool.tsx'), 'utf8')
    expect(source).not.toMatch(/^import\s+.*onnxruntime/m)
  })

  it('registers magic-eraser inside ExtendedToolShell and preloads cleanly', async () => {
    const shellHtml = renderToStaticMarkup(
      <ExtendedToolShell
        toolId="magic-eraser"
        locale="zh"
        theme="light"
        onNavigate={vi.fn()}
      />,
    )
    expect(shellHtml).toContain('data-testid="extended-tool-shell"')
    expect(shellHtml).toContain('data-extended-tool="magic-eraser"')

    const LoadedComponent = await preloadExtendedTool('magic-eraser', 'zh')
    expect(LoadedComponent).toBe(MagicEraserTool)
  })

  it('loads all 4 locale dictionaries with zero em-dashes or en-dashes', async () => {
    await preloadAllMagicEraserLocales()
    for (const locale of ALL_LOCALES) {
      expect(hasMagicEraserLocale(locale)).toBe(true)
      const dict = getMagicEraserStrings(locale)
      expect(dict).not.toBeNull()
      if (!dict) continue

      const values: string[] = []
      const collect = (obj: unknown) => {
        if (typeof obj === 'string') {
          values.push(obj)
        } else if (Array.isArray(obj)) {
          obj.forEach(collect)
        } else if (obj && typeof obj === 'object') {
          Object.values(obj).forEach(collect)
        }
      }
      collect(dict)
      expect(values.length).toBeGreaterThan(25)
      for (const value of values) {
        expect(value, `Unexpected em/en dash in ${locale}: "${value}"`).not.toMatch(/[—–]/)
      }
      expect(dict.strokesCount(1)).toBeTruthy()
      expect(dict.strokesCount(3)).toBeTruthy()
    }
  })
})
