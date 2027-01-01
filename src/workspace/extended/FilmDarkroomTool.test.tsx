/**
 * [INPUT]: depends on vitest, node:fs/promises, node:path, react, react-dom/server, ./FilmDarkroomTool, ./ExtendedToolShell, and ./locales/filmDarkroom
 * [OUTPUT]: unit tests verifying 4-locale light/dark SSR rendering of FilmDarkroomTool, Studio handoff CTA, static onnxruntime isolation, ExtendedToolShell registration, and zero em/en-dash copy hygiene
 * [POS]: automated component & bundle-isolation test suite for FilmDarkroomTool inside src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ExtendedToolShell, hasExtendedTool, preloadExtendedTool } from './ExtendedToolShell'
import { FilmDarkroomTool } from './FilmDarkroomTool'
import { getFilmDarkroomStrings, preloadAllFilmDarkroomLocales } from './locales/filmDarkroom'

describe('FilmDarkroomTool standalone extended workspace', () => {
  it('renders cleanly across en, zh, ja, and ko in light and dark themes with Studio handoff CTA', async () => {
    await preloadAllFilmDarkroomLocales()
    const noop = () => {}

    for (const [locale, theme] of [
      ['en', 'light'],
      ['zh', 'dark'],
      ['ja', 'light'],
      ['ko', 'dark'],
    ] as const) {
      const s = getFilmDarkroomStrings(locale)!
      expect(s).not.toBeNull()

      const html = renderToStaticMarkup(
        createElement(FilmDarkroomTool, {
          locale,
          theme,
          onOpenInStudio: noop,
        }),
      )

      expect(html).toContain('data-testid="film-darkroom-tool"')
      expect(html).toContain(`data-theme="${theme}"`)
      expect(html).toContain('data-testid="film-darkroom-stage"')
      expect(html).toContain('data-testid="film-darkroom-tab-film"')
      expect(html).toContain('data-testid="film-darkroom-tab-bokeh"')
      expect(html).toContain('data-testid="film-darkroom-tab-frame"')
      expect(html).toContain('data-testid="film-stock-kodak-gold"')
      expect(html).toContain('data-testid="film-stock-cine-800t"')
      expect(html).toContain('data-testid="film-darkroom-download-btn"')
      expect(html).toContain(s.openInStudio)
    }
  })

  it('registers film-darkroom inside ExtendedToolShell and never imports onnxruntime statically', async () => {
    const src = await readFile(
      path.resolve('src/workspace/extended/FilmDarkroomTool.tsx'),
      'utf8',
    )
    expect(src).not.toContain('onnxruntime-web')

    const loaded = await preloadExtendedTool('film-darkroom', 'zh')
    expect(loaded).toBe(FilmDarkroomTool)
    expect(hasExtendedTool('film-darkroom')).toBe(true)
    expect(hasExtendedTool('film-darkroom', 'zh')).toBe(true)

    const shellSsr = renderToStaticMarkup(
      createElement(ExtendedToolShell, {
        toolId: 'film-darkroom',
        locale: 'zh',
        theme: 'light',
        onNavigate: () => {},
      }),
    )
    expect(shellSsr).toContain('data-testid="extended-tool-shell"')
    expect(shellSsr).toContain('data-extended-tool="film-darkroom"')
    expect(shellSsr).toContain('data-testid="extended-tool-skeleton"')
  })

  it('contains zero em-dashes or en-dashes across all 4 FilmDarkroom locale bundles', async () => {
    await preloadAllFilmDarkroomLocales()

    const collectStrings = (val: unknown): string[] => {
      if (typeof val === 'string') return [val]
      if (!val || typeof val !== 'object') return []
      return Object.values(val).flatMap((item) => collectStrings(item))
    }

    for (const locale of ['en', 'zh', 'ja', 'ko'] as const) {
      const dict = getFilmDarkroomStrings(locale)!
      for (const str of collectStrings(dict)) {
        expect(str, `${locale} filmDarkroom string contains em-dash: ${str}`).not.toContain('—')
        expect(str, `${locale} filmDarkroom string contains en-dash: ${str}`).not.toContain('–')
      }
    }
  })
})
