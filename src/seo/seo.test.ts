/**
 * [INPUT]: depends on vitest, node:fs/promises, node:path, react, and react-dom/server; depends on src/seo/* exports, ./navHelpers.ts, and ./notFoundCopy.ts
 * [OUTPUT]: automated unit test suite for 45-slug / 180-route registry (incl. /tools/, /magic-eraser/, and /perler-bead-pattern-generator/), extended tool registry, internal-link reachability & orphan guard, 4-language copy hygiene (zero em/en-dashes, max 1 badge middle-dot, EN subtitles <=20 words, zero decorative Seamless) & specTable rendering/uniqueness, Hub/Spoke quick links, 404 NotFoundContent, unprefixed fallback locale detection, fallback head hygiene, active JSON-LD schemas (incl. CollectionPage+ItemList on /tools/), OG/Twitter head management, exact aria-current nav, subpage breadcrumbs, and content-visibility sections
 * [POS]: runtime SEO, routing, and UI chrome verification suite within src/seo alongside seoSsg.test.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  ALL_ROUTES,
  DEFAULT_SITE_URL,
  EXTENDED_ROUTE_DEFINITIONS,
  EXTENDED_TOOLS,
  EXTENDED_TOOL_SLUGS,
  LOCALE_CODES,
  NotFoundContent,
  PRIMARY_TOOL_SLUGS,
  ROUTE_DEFINITIONS,
  ROUTE_SLUGS,
  SeoLandingSections,
  SiteFooter,
  SiteHeader,
  TOOL_ROUTE_DEFINITIONS,
  applySeoHead,
  buildCanonicalUrl,
  buildLocalizedPath,
  buildRouteSchemaList,
  buildRouteSchemas,
  getExtendedToolById,
  getExtendedToolBySlug,
  getHreflangLinks,
  getHubQuickLinks,
  getNotFoundCopy,
  getRouteCopy,
  getSiteUrl,
  getToolsDirectoryUi,
  getUiLabels,
  isExtendedSeoSlug,
  isExtendedToolId,
  resolvePathname,
  serializeJsonLd,
} from './index.ts'
import { NAV_TOOL_ORDER, isToolNavActive } from './navHelpers.ts'
import {
  applyPreferredFallbackLocale,
  hasExplicitLocalePrefix,
  inferFallbackLocale,
} from './notFoundCopy.ts'
import { escapeHtml } from './ssg.ts'
import { renderRouteMarkup } from './ssrEntry.ts'

describe('SEO route registry and pathname resolution', () => {
  it('defines all 46 route slugs and 184 localized static routes including extended tool registry', () => {
    expect(ROUTE_SLUGS).toHaveLength(46)
    expect(ROUTE_DEFINITIONS).toHaveLength(46)
    expect(ALL_ROUTES).toHaveLength(184)
    expect(EXTENDED_TOOLS).toHaveLength(3)
    expect(EXTENDED_TOOL_SLUGS).toEqual([
      'magic-eraser',
      'film-photo-editor',
      'perler-bead-pattern-generator',
    ])
    expect(isExtendedToolId('magic-eraser')).toBe(true)
    expect(isExtendedToolId('film-darkroom')).toBe(true)
    expect(isExtendedToolId('bead-pattern')).toBe(true)
    expect(isExtendedToolId('mockup')).toBe(false)
    expect(getExtendedToolById('magic-eraser')?.slug).toBe('magic-eraser')
    expect(getExtendedToolBySlug('magic-eraser')?.id).toBe('magic-eraser')
    expect(getExtendedToolById('film-darkroom')?.slug).toBe('film-photo-editor')
    expect(getExtendedToolBySlug('film-photo-editor')?.id).toBe('film-darkroom')
    expect(getExtendedToolById('bead-pattern')?.slug).toBe('perler-bead-pattern-generator')
    expect(getExtendedToolBySlug('perler-bead-pattern-generator')?.id).toBe('bead-pattern')
    expect(isExtendedSeoSlug('tools')).toBe(true)
    expect(isExtendedSeoSlug('magic-eraser')).toBe(true)
    expect(isExtendedSeoSlug('film-photo-editor')).toBe(true)
    expect(isExtendedSeoSlug('perler-bead-pattern-generator')).toBe(true)
    expect(isExtendedSeoSlug('merge-images')).toBe(false)

    const uniquePaths = new Set(ALL_ROUTES.map((r) => r.path))
    expect(uniquePaths.size).toBe(184)
  })

  it('builds root paths for English and trailing-slash paths for all subroutes', () => {
    expect(buildLocalizedPath('en', '')).toBe('/')
    expect(buildLocalizedPath('en', 'merge-images')).toBe('/merge-images/')
    expect(buildLocalizedPath('en', 'studio')).toBe('/studio/')
    expect(buildLocalizedPath('en', 'tools')).toBe('/tools/')
    expect(buildLocalizedPath('en', 'magic-eraser')).toBe('/magic-eraser/')
    expect(buildLocalizedPath('en', 'film-photo-editor')).toBe('/film-photo-editor/')
    expect(buildLocalizedPath('en', 'perler-bead-pattern-generator')).toBe('/perler-bead-pattern-generator/')
    expect(buildLocalizedPath('zh', '')).toBe('/zh/')
    expect(buildLocalizedPath('zh', 'tools')).toBe('/zh/tools/')
    expect(buildLocalizedPath('zh', 'magic-eraser')).toBe('/zh/magic-eraser/')
    expect(buildLocalizedPath('zh', 'film-photo-editor')).toBe('/zh/film-photo-editor/')
    expect(buildLocalizedPath('zh', 'perler-bead-pattern-generator')).toBe('/zh/perler-bead-pattern-generator/')
    expect(buildLocalizedPath('zh', 'id-card-watermark')).toBe('/zh/id-card-watermark/')
    expect(buildLocalizedPath('ja', 'carousel-splitter')).toBe('/ja/carousel-splitter/')
    expect(buildLocalizedPath('ko', 'browser-mockup')).toBe('/ko/browser-mockup/')

    for (const route of ALL_ROUTES) {
      expect(route.path.endsWith('/'), `${route.path} must end with /`).toBe(true)
    }
  })

  it('resolves all intent presets accurately and handles normalization/fallbacks', () => {
    const cases: Array<[string, { locale: string; slug: string; tool: string; check: (r: ReturnType<typeof resolvePathname>) => void }]> = [
      ['/', { locale: 'en', slug: '', tool: 'mockup', check: (r) => expect(r.isStudio).toBe(false) }],
      ['/studio/', { locale: 'en', slug: 'studio', tool: 'mockup', check: (r) => expect(r.isStudio).toBe(true) }],
      ['/zh/studio', { locale: 'zh', slug: 'studio', tool: 'mockup', check: (r) => expect(r.isStudio).toBe(true) }],
      ['/tools', { locale: 'en', slug: 'tools', tool: 'mockup', check: (r) => { expect(r.category).toBe('tools-hub'); expect(r.isToolsDirectory).toBe(true); expect(r.extendedToolId).toBeUndefined() } }],
      ['/zh/tools/', { locale: 'zh', slug: 'tools', tool: 'mockup', check: (r) => { expect(r.category).toBe('tools-hub'); expect(r.isToolsDirectory).toBe(true) } }],
      ['/magic-eraser', { locale: 'en', slug: 'magic-eraser', tool: 'annotate', check: (r) => { expect(r.category).toBe('extended'); expect(r.isToolsDirectory).toBe(false); expect(r.extendedToolId).toBe('magic-eraser'); expect(r.preset.annotateTool).toBe('erase') } }],
      ['/zh/magic-eraser/', { locale: 'zh', slug: 'magic-eraser', tool: 'annotate', check: (r) => { expect(r.category).toBe('extended'); expect(r.extendedToolId).toBe('magic-eraser') } }],
      ['/film-photo-editor', { locale: 'en', slug: 'film-photo-editor', tool: 'resize', check: (r) => { expect(r.category).toBe('extended'); expect(r.isToolsDirectory).toBe(false); expect(r.extendedToolId).toBe('film-darkroom'); expect(r.preset.resizeMode).toBe('pad') } }],
      ['/zh/film-photo-editor/', { locale: 'zh', slug: 'film-photo-editor', tool: 'resize', check: (r) => { expect(r.category).toBe('extended'); expect(r.extendedToolId).toBe('film-darkroom') } }],
      ['/perler-bead-pattern-generator', { locale: 'en', slug: 'perler-bead-pattern-generator', tool: 'mockup', check: (r) => { expect(r.category).toBe('extended'); expect(r.isToolsDirectory).toBe(false); expect(r.extendedToolId).toBe('bead-pattern') } }],
      ['/ja/perler-bead-pattern-generator/', { locale: 'ja', slug: 'perler-bead-pattern-generator', tool: 'mockup', check: (r) => { expect(r.category).toBe('extended'); expect(r.extendedToolId).toBe('bead-pattern') } }],
      ['/browser-mockup', { locale: 'en', slug: 'browser-mockup', tool: 'mockup', check: (r) => expect(r.preset.mockupModel).toBe('browser-chrome') }],
      ['/macbook-mockup/', { locale: 'en', slug: 'macbook-mockup', tool: 'mockup', check: (r) => { expect(r.preset.mockupModel).toBe('macbook-pro'); expect(r.preset.canvasSize).toBe('wide') } }],
      ['/iphone-mockup', { locale: 'en', slug: 'iphone-mockup', tool: 'mockup', check: (r) => expect(r.preset.mockupModel).toBe('iphone-16-pro') }],
      ['/ipad-mockup', { locale: 'en', slug: 'ipad-mockup', tool: 'mockup', check: (r) => { expect(r.preset.mockupModel).toBe('ipad-13'); expect(r.preset.canvasSize).toBe('landscape') } }],
      ['/watch-mockup', { locale: 'en', slug: 'watch-mockup', tool: 'mockup', check: (r) => { expect(r.preset.mockupModel).toBe('apple-watch'); expect(r.preset.canvasSize).toBe('square') } }],
      ['/device-mockup', { locale: 'en', slug: 'device-mockup', tool: 'mockup', check: (r) => expect(r.preset.mockupModel).toBe('pixel-9') }],
      ['/app-store-screenshots', { locale: 'en', slug: 'app-store-screenshots', tool: 'mockup', check: (r) => expect(r.preset.canvasSize).toBe('story') }],
      ['/zh/android-store-screenshots/', { locale: 'zh', slug: 'android-store-screenshots', tool: 'mockup', check: (r) => { expect(r.preset.mockupModel).toBe('cn-android-flagship'); expect(r.preset.canvasSize).toBe('story') } }],
      ['/redact-screenshot', { locale: 'en', slug: 'redact-screenshot', tool: 'mockup', check: (r) => { expect(r.preset.mockupModel).toBe('browser-chrome'); expect(r.preset.canvasSize).toBe('wide'); expect(r.preset.enableRedact).toBe(true) } }],
      ['/combine-photos-side-by-side', { locale: 'en', slug: 'combine-photos-side-by-side', tool: 'merge', check: (r) => expect(r.preset.mergeDirection).toBe('horizontal') }],
      ['/stitch-images-vertically', { locale: 'en', slug: 'stitch-images-vertically', tool: 'merge', check: (r) => expect(r.preset.mergeDirection).toBe('vertical') }],
      ['/stitch-screenshots', { locale: 'en', slug: 'stitch-screenshots', tool: 'merge', check: (r) => { expect(r.preset.mergeDirection).toBe('vertical'); expect(r.preset.removeOverlap).toBe(true) } }],
      ['/photo-collage-grid', { locale: 'en', slug: 'photo-collage-grid', tool: 'merge', check: (r) => expect(r.preset.mergeDirection).toBe('grid') }],
      ['/merge-photos-to-pdf', { locale: 'en', slug: 'merge-photos-to-pdf', tool: 'merge', check: (r) => { expect(r.preset.mergeFormat).toBe('application/pdf'); expect(r.preset.pdfMode).toBe('multipage') } }],
      ['/ja/carousel-splitter?ref=test', { locale: 'ja', slug: 'carousel-splitter', tool: 'split', check: (r) => expect(r.preset.splitMode).toBe('carousel') }],
      ['/ko/image-grid-splitter/', { locale: 'ko', slug: 'image-grid-splitter', tool: 'split', check: (r) => expect(r.preset.splitMode).toBe('grid') }],
      ['/heic-to-jpg', { locale: 'en', slug: 'heic-to-jpg', tool: 'compress', check: (r) => expect(r.preset.targetFormat).toBe('image/jpeg') }],
      ['/remove-exif', { locale: 'en', slug: 'remove-exif', tool: 'compress', check: (r) => { expect(r.preset.targetFormat).toBe('image/jpeg'); expect(r.preset.inspectExif).toBe(true) } }],
      ['/compress-image-to-50kb', { locale: 'en', slug: 'compress-image-to-50kb', tool: 'compress', check: (r) => { expect(r.preset.targetFormat).toBe('image/jpeg'); expect(r.preset.targetSizeKb).toBe(50); expect(r.preset.complianceProfile).toBe('target-50kb') } }],
      ['/compress-image-to-100kb', { locale: 'en', slug: 'compress-image-to-100kb', tool: 'compress', check: (r) => { expect(r.preset.targetFormat).toBe('image/jpeg'); expect(r.preset.targetSizeKb).toBe(100); expect(r.preset.complianceProfile).toBe('target-100kb') } }],
      ['/compress-image-to-200kb', { locale: 'en', slug: 'compress-image-to-200kb', tool: 'compress', check: (r) => { expect(r.preset.targetFormat).toBe('image/webp'); expect(r.preset.targetSizeKb).toBe(200) } }],
      ['/png-to-webp', { locale: 'en', slug: 'png-to-webp', tool: 'compress', check: (r) => expect(r.preset.targetFormat).toBe('image/webp') }],
      ['/resize-image', { locale: 'en', slug: 'resize-image', tool: 'resize', check: (r) => expect(r.preset.resizeMode).toBe('resize') }],
      ['/discord-emoji-resizer', { locale: 'en', slug: 'discord-emoji-resizer', tool: 'resize', check: (r) => { expect(r.preset.resizeMode).toBe('resize'); expect(r.preset.resizeWidth).toBe(128); expect(r.preset.resizeHeight).toBe(128); expect(r.preset.targetSizeKb).toBe(256); expect(r.preset.enableSolidBgRemoval).toBe(true); expect(r.preset.complianceProfile).toBe('discord-emoji') } }],
      ['/crop-image', { locale: 'en', slug: 'crop-image', tool: 'resize', check: (r) => expect(r.preset.resizeMode).toBe('crop') }],
      ['/add-border-to-photo', { locale: 'en', slug: 'add-border-to-photo', tool: 'resize', check: (r) => expect(r.preset.resizeMode).toBe('pad') }],
      ['/annotate-image', { locale: 'en', slug: 'annotate-image', tool: 'annotate', check: (r) => expect(r.preset.annotateTool).toBe('rect') }],
      ['/draw-on-image', { locale: 'en', slug: 'draw-on-image', tool: 'annotate', check: (r) => expect(r.preset.annotateTool).toBe('brush') }],
      ['/zh/annotate-image', { locale: 'zh', slug: 'annotate-image', tool: 'annotate', check: (r) => expect(r.preset.annotateTool).toBe('rect') }],
      ['/passport-photo-maker', { locale: 'en', slug: 'passport-photo-maker', tool: 'id-photo', check: (r) => expect(r.preset.idPhotoTab).toBe('single') }],
      ['/ds-160-photo-tool', { locale: 'en', slug: 'ds-160-photo-tool', tool: 'id-photo', check: (r) => { expect(r.preset.idPhotoPreset).toBe('us-passport'); expect(r.preset.idPhotoTab).toBe('single'); expect(r.preset.idPhotoBg).toBe('#FFFFFF'); expect(r.preset.targetSizeKb).toBe(240); expect(r.preset.complianceProfile).toBe('ds-160') } }],
      ['/dv-lottery-photo-tool', { locale: 'en', slug: 'dv-lottery-photo-tool', tool: 'id-photo', check: (r) => { expect(r.preset.idPhotoPreset).toBe('us-passport'); expect(r.preset.idPhotoTab).toBe('single'); expect(r.preset.idPhotoBg).toBe('#FFFFFF'); expect(r.preset.targetSizeKb).toBe(240); expect(r.preset.complianceProfile).toBe('dv-lottery') } }],
      ['/zh/id-photo-background-changer', { locale: 'zh', slug: 'id-photo-background-changer', tool: 'id-photo', check: (r) => expect(r.preset.idPhotoTab).toBe('trio') }],
      ['/ja/id-photo-print-sheet/', { locale: 'ja', slug: 'id-photo-print-sheet', tool: 'id-photo', check: (r) => { expect(r.preset.idPhotoTab).toBe('sheet'); expect(r.preset.complianceProfile).toBe('print-sheet-4x6') } }],
      ['/ko/passport-photo-maker', { locale: 'ko', slug: 'passport-photo-maker', tool: 'id-photo', check: (r) => expect(r.preset.idPhotoTab).toBe('single') }],
      ['/zh/id-card-watermark', { locale: 'zh', slug: 'id-card-watermark', tool: 'id-card', check: (r) => expect(r.isFallback).toBe(false) }],
    ]

    for (const [pathname, expected] of cases) {
      const resolved = resolvePathname(pathname)
      expect(resolved.locale).toBe(expected.locale)
      expect(resolved.slug).toBe(expected.slug)
      expect(resolved.tool).toBe(expected.tool)
      expect(resolved.isFallback).toBe(false)
      expected.check(resolved)
    }

    // Explicit /en prefix normalizes cleanly to root English canonical
    const enExplicit = resolvePathname('/en/merge-images/')
    expect(enExplicit.locale).toBe('en')
    expect(enExplicit.slug).toBe('merge-images')
    expect(enExplicit.path).toBe('/merge-images/')
    expect(enExplicit.isFallback).toBe(false)

    // Unknown slug falls back cleanly while preserving locale
    const fallback = resolvePathname('/ja/non-existent-route')
    expect(fallback.locale).toBe('ja')
    expect(fallback.slug).toBe('')
    expect(fallback.isFallback).toBe(true)
  })

  it('matches browser preferred locale on unprefixed 404 URLs while honoring explicit locale prefixes', () => {
    expect(hasExplicitLocalePrefix('/en/non-existent')).toBe(true)
    expect(hasExplicitLocalePrefix('/zh/missing-tool')).toBe(true)
    expect(hasExplicitLocalePrefix('/ja/404?ref=1')).toBe(true)
    expect(hasExplicitLocalePrefix('/ko')).toBe(true)
    expect(hasExplicitLocalePrefix('/assets/non-existent-probe.js')).toBe(false)
    expect(hasExplicitLocalePrefix('/missing-page')).toBe(false)
    expect(hasExplicitLocalePrefix('/')).toBe(false)

    expect(inferFallbackLocale('/assets/non-existent-probe.js', ['zh-CN', 'en'])).toBe('zh')
    expect(inferFallbackLocale('/assets/non-existent-probe.js', ['fr-FR', 'ja-JP'])).toBe('ja')
    expect(inferFallbackLocale('/assets/non-existent-probe.js', ['ko-KR'])).toBe('ko')
    expect(inferFallbackLocale('/assets/non-existent-probe.js', ['de-DE'])).toBe('en')
    expect(inferFallbackLocale('/en/non-existent', ['zh-CN'])).toBe('en')
    expect(inferFallbackLocale('/ja/non-existent', ['zh-CN'])).toBe('ja')

    const zhProbeRoute = applyPreferredFallbackLocale(
      resolvePathname('/assets/non-existent-probe.js'),
      '/assets/non-existent-probe.js',
      ['zh-CN', 'en'],
    )
    expect(zhProbeRoute.isFallback).toBe(true)
    expect(zhProbeRoute.locale).toBe('zh')
    expect(zhProbeRoute.path).toBe('/zh/')

    const explicitEnRoute = applyPreferredFallbackLocale(
      resolvePathname('/en/non-existent'),
      '/en/non-existent',
      ['zh-CN'],
    )
    expect(explicitEnRoute.isFallback).toBe(true)
    expect(explicitEnRoute.locale).toBe('en')
    expect(explicitEnRoute.path).toBe('/')

    const validEnTool = applyPreferredFallbackLocale(
      resolvePathname('/merge-images'),
      '/merge-images',
      ['zh-CN'],
    )
    expect(validEnTool.isFallback).toBe(false)
    expect(validEnTool.locale).toBe('en')
    expect(validEnTool.path).toBe('/merge-images/')
  })

  it('generates canonical URLs and 5 hreflang links with siteUrl override support', () => {
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('https://preview.moklu.app///')).toBe('https://preview.moklu.app')
    expect(buildCanonicalUrl('en', '', 'https://moklu.app')).toBe('https://moklu.app/')
    expect(buildCanonicalUrl('zh', 'merge-images', 'https://moklu.app')).toBe(
      'https://moklu.app/zh/merge-images/',
    )

    const links = getHreflangLinks('id-card-watermark', 'https://moklu.app')
    expect(links).toHaveLength(5)
    expect(links).toEqual([
      { hreflang: 'en', href: 'https://moklu.app/id-card-watermark/' },
      { hreflang: 'zh-Hans', href: 'https://moklu.app/zh/id-card-watermark/' },
      { hreflang: 'ja', href: 'https://moklu.app/ja/id-card-watermark/' },
      { hreflang: 'ko', href: 'https://moklu.app/ko/id-card-watermark/' },
      { hreflang: 'x-default', href: 'https://moklu.app/id-card-watermark/' },
    ])

    for (const growthSlug of [
      'macbook-mockup', 'android-store-screenshots',
      'ipad-mockup', 'watch-mockup', 'stitch-screenshots', 'heic-to-jpg', 'remove-exif',
      'compress-image-to-200kb', 'redact-screenshot', 'annotate-image', 'draw-on-image',
      'passport-photo-maker', 'ds-160-photo-tool', 'dv-lottery-photo-tool',
      'id-photo-background-changer', 'id-photo-print-sheet',
      'compress-image-to-50kb', 'compress-image-to-100kb', 'discord-emoji-resizer',
    ] as const) {
      const growthLinks = getHreflangLinks(growthSlug, 'https://moklu.app')
      expect(growthLinks).toHaveLength(5)
      expect(growthLinks.map((l) => l.hreflang)).toEqual(['en', 'zh-Hans', 'ja', 'ko', 'x-default'])
      const growthRoute = resolvePathname(`/${growthSlug}`)
      const growthSchemas = buildRouteSchemas(growthRoute, 'https://moklu.app')
      expect(growthSchemas.webApplication.url).toBe(`https://moklu.app/${growthSlug}/`)
      expect(growthSchemas.faqPage.mainEntity.length).toBeGreaterThanOrEqual(4)
    }
  })

  it('prevents orphan tool routes, exposes all 8 hubs on Home, and wires Annotation hub quick links', () => {
    const inboundCounts = new Map<string, number>()
    const adjacency = new Map<string, readonly string[]>()
    for (const def of ROUTE_DEFINITIONS) {
      adjacency.set(def.slug, def.relatedSlugs)
      expect(new Set(def.relatedSlugs).size, `${def.slug} has duplicate relatedSlugs`).toBe(def.relatedSlugs.length)
      expect(def.relatedSlugs.includes(def.slug), `${def.slug} must not self-link`).toBe(false)
      for (const target of def.relatedSlugs) {
        inboundCounts.set(target, (inboundCounts.get(target) ?? 0) + 1)
      }
    }

    const homeDef = ROUTE_DEFINITIONS.find((d) => d.slug === '')!
    for (const primarySlug of Object.values(PRIMARY_TOOL_SLUGS)) {
      expect(homeDef.relatedSlugs, `Home must feature primary hub ${primarySlug}`).toContain(primarySlug)
    }

    const reachable = new Set<string>([''])
    const queue: string[] = ['']
    while (queue.length > 0) {
      const current = queue.shift()!
      for (const next of adjacency.get(current) ?? []) {
        if (!reachable.has(next)) {
          reachable.add(next)
          queue.push(next)
        }
      }
    }

    for (const toolDef of [...TOOL_ROUTE_DEFINITIONS, ...EXTENDED_ROUTE_DEFINITIONS]) {
      expect(inboundCounts.get(toolDef.slug) ?? 0, `${toolDef.slug} must have >=1 inbound relatedSlug`).toBeGreaterThanOrEqual(1)
      expect(reachable.has(toolDef.slug), `${toolDef.slug} must be reachable from Home relatedSlugs`).toBe(true)
    }
    expect(inboundCounts.get('tools') ?? 0).toBeGreaterThanOrEqual(1)
    expect(reachable.has('tools')).toBe(true)

    const expectedAnnotateCluster = ['annotate-image', 'draw-on-image', 'redact-screenshot', 'browser-mockup', 'stitch-screenshots']
    expect(getHubQuickLinks('annotate-image', 'en').map((r) => r.slug)).toEqual(expectedAnnotateCluster)
    expect(getHubQuickLinks('draw-on-image', 'zh').map((r) => r.slug)).toEqual(expectedAnnotateCluster)
    expect(getHubQuickLinks('redact-screenshot', 'ja').map((r) => r.slug)).toEqual(expectedAnnotateCluster)
    const expectedMockupCluster = ['device-mockup', 'macbook-mockup', 'app-store-screenshots', 'android-store-screenshots', 'iphone-mockup']
    expect(getHubQuickLinks('macbook-mockup', 'en').map((r) => r.slug)).toEqual(expectedMockupCluster)
    expect(getHubQuickLinks('android-store-screenshots', 'zh').map((r) => r.slug)).toEqual(expectedMockupCluster)
  })
})

describe('4-language SEO content uniqueness and completeness', () => {
  it('provides genuinely unique title, metaDescription, h1, steps, highlights, and 4 FAQs per route in all 4 locales', () => {
    for (const locale of LOCALE_CODES) {
      const ui = getUiLabels(locale)
      expect(ui.brandName).toBe('Moklu')
      expect(ui.quickLinksLabel.trim().length).toBeGreaterThan(2)
      expect(ui.privacyProofPoints).toHaveLength(3)

      const titles = new Set<string>()
      const descriptions = new Set<string>()
      const h1s = new Set<string>()
      const faqQuestions = new Set<string>()

      for (const slug of ROUTE_SLUGS) {
        const copy = getRouteCopy(locale, slug)
        expect(copy.navLabel.trim().length).toBeGreaterThan(1)
        expect(copy.title.trim().length).toBeGreaterThan(12)
        expect(copy.metaDescription.trim().length).toBeGreaterThan(40)
        expect(copy.badge.trim().length).toBeGreaterThan(3)
        expect(copy.h1.trim().length).toBeGreaterThan(6)
        expect(copy.subtitle.trim().length).toBeGreaterThan(20)
        expect(copy.steps).toHaveLength(3)
        expect(copy.highlights).toHaveLength(3)
        const isInfoSlug = slug === 'about' || slug === 'privacy' || slug === 'terms'
        expect(copy.faqs.length).toBeGreaterThanOrEqual(isInfoSlug ? 2 : 4)

        expect(titles.has(copy.title)).toBe(false)
        expect(descriptions.has(copy.metaDescription)).toBe(false)
        expect(h1s.has(copy.h1)).toBe(false)

        titles.add(copy.title)
        descriptions.add(copy.metaDescription)
        h1s.add(copy.h1)

        for (const faq of copy.faqs) {
          expect(faq.question.trim().length).toBeGreaterThan(6)
          expect(faq.answer.trim().length).toBeGreaterThan(15)
          expect(faqQuestions.has(faq.question)).toBe(false)
          faqQuestions.add(faq.question)
        }
      }
    }
  })

  it('unifies duplicate-intent CTAs, eliminates em/en-dashes, caps badge middle-dots, and keeps EN subtitles concise', () => {
    for (const locale of LOCALE_CODES) {
      const ui = getUiLabels(locale)
      const directoryUi = getToolsDirectoryUi(locale)
      expect(ui.studioBannerAction).toBe(ui.openStudio)
      expect(ui.studioBannerProAction).toBe(ui.proUpgrade)

      const uiStrings: string[] = [
        ui.brandName, ui.brandTagline, ui.skipToContent, ui.openStudio, ui.openStudioShort, ui.openInStudioCta,
        ui.proBadge, ui.proUpgrade, ui.proActive, ui.quickLinksLabel, ui.navMore, ui.navMoreAria, ui.navAllTools,
        ui.navExtendedTools, ui.navCoreOverflowLabel, ui.backToAllTools, ui.extendedToolBadge,
        ...Object.values(ui.extendedNavSummaries).flatMap((s) => [s.navLabel, s.badge, s.shortDescription]),
        ...Object.values(directoryUi),
        ui.dropzoneTitle, ui.dropzoneSubtitle,
        ui.privacyBadge, ui.privacyBannerTitle, ui.privacyBannerDescription, ...ui.privacyProofPoints,
        ui.howToHeading, ui.howToSubheading, ui.highlightsHeading, ui.highlightsSubheading,
        ui.relatedToolsHeading, ui.relatedToolsSubheading, ui.directoryHeading, ui.directorySubheading,
        ui.faqHeading, ui.faqSubheading, ui.studioBannerTitle, ui.studioBannerDescription,
        ui.studioBannerAction, ui.studioBannerProAction, ui.footerDescription, ui.footerLocalFirstNote, ui.footerCopyright,
      ]
      for (const value of uiStrings) {
        expect(value, `${locale} UI label contains em-dash: ${value}`).not.toContain('—')
        expect(value, `${locale} UI label contains en-dash: ${value}`).not.toContain('–')
      }

      for (const slug of ROUTE_SLUGS) {
        const copy = getRouteCopy(locale, slug)
        const badgeDots = copy.badge.match(/·/g)?.length ?? 0
        expect(badgeDots, `${locale}/${slug} badge has >1 middle-dot: ${copy.badge}`).toBeLessThanOrEqual(1)
        if (locale === 'en') {
          const subtitleWords = copy.subtitle.trim().split(/\s+/).filter(Boolean).length
          expect(subtitleWords, `en/${slug} subtitle exceeds 20 words (${subtitleWords}w): ${copy.subtitle}`).toBeLessThanOrEqual(20)
        }
        const routeStrings = [
          copy.navLabel, copy.title, copy.metaDescription, copy.badge, copy.h1, copy.subtitle,
          ...copy.steps.flatMap((s) => [s.title, s.description]),
          ...copy.highlights.flatMap((h) => [h.title, h.description]),
          ...copy.faqs.flatMap((f) => [f.question, f.answer]),
          ...(copy.specTable
            ? [copy.specTable.heading, ...(copy.specTable.subheading ? [copy.specTable.subheading] : []), ...copy.specTable.columns, ...copy.specTable.rows.flat()]
            : []),
        ]
        for (const value of routeStrings) {
          expect(value, `${locale}/${slug} copy contains em-dash: ${value}`).not.toContain('—')
          expect(value, `${locale}/${slug} copy contains en-dash: ${value}`).not.toContain('–')
          if (locale === 'en') {
            expect(value, `en/${slug} copy contains filler "seamless": ${value}`).not.toMatch(/seamless/i)
          }
        }
      }
    }
  })

  it('renders differentiated 4-locale specTables and hub quick links on annotate & core ID photo routes', () => {
    const noop = () => {}
    const targets = [
      ['macbook-mockup', 5],
      ['android-store-screenshots', 5],
      ['annotate-image', 5],
      ['draw-on-image', 4],
      ['passport-photo-maker', 5],
      ['id-photo-background-changer', 4],
    ] as const
    for (const locale of LOCALE_CODES) {
      const headings = new Set<string>()
      for (const [slug, expectedRows] of targets) {
        const copy = getRouteCopy(locale, slug)
        expect(copy.specTable, `${locale}/${slug} missing specTable`).toBeDefined()
        const table = copy.specTable!
        expect(table.rows).toHaveLength(expectedRows)
        for (const row of table.rows) expect(row).toHaveLength(table.columns.length)
        expect(headings.has(table.heading)).toBe(false)
        headings.add(table.heading)

        const route = resolvePathname(locale === 'en' ? `/${slug}` : `/${locale}/${slug}`)
        const html = renderToStaticMarkup(createElement(SeoLandingSections, { route, theme: 'light', onNavigate: noop }))
        expect(html).toContain('data-testid="seo-spec-table"')
        expect(html).toContain('<table')
        expect(html).toContain(escapeHtml(table.heading))
        expect(html).toContain(escapeHtml(table.rows[0][0]))
        expect(renderRouteMarkup(route)).toContain('data-testid="hub-quick-links"')
      }
    }
  })
})

describe('Structured data JSON-LD and DOM head synchronization', () => {
  it('builds valid WebApplication, CollectionPage/ItemList, HowTo, and FAQPage schemas and escapes `<` safely', () => {
    const route = resolvePathname('/zh/id-card-watermark')
    const schemas = buildRouteSchemas(route, 'https://moklu.app')

    expect(schemas.webApplication['@type']).toBe('WebApplication')
    expect(schemas.webApplication.url).toBe('https://moklu.app/zh/id-card-watermark/')
    expect(schemas.webApplication.inLanguage).toBe('zh-CN')
    expect(schemas.webApplication.applicationCategory).toBe('UtilitiesApplication')
    expect(schemas.webApplication.offers.price).toBe('0')

    expect(schemas.howTo['@type']).toBe('HowTo')
    expect(schemas.howTo.step).toHaveLength(3)
    expect(schemas.howTo.step[0].position).toBe(1)

    expect(schemas.faqPage['@type']).toBe('FAQPage')
    expect(schemas.faqPage.mainEntity).toHaveLength(4)

    expect(buildRouteSchemaList(route, 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebApplication',
      'FAQPage',
    ])

    // Root hub omits 1-item BreadcrumbList and deprecated HowTo
    const rootHubRoute = resolvePathname('/')
    expect(buildRouteSchemaList(rootHubRoute, 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'WebApplication',
      'FAQPage',
    ])

    // /tools/ directory emits CollectionPage with ItemList
    const toolsRoute = resolvePathname('/zh/tools')
    const toolsSchemaList = buildRouteSchemaList(toolsRoute, 'https://moklu.app')
    expect(toolsSchemaList.map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'CollectionPage',
    ])
    const collectionSchema = buildRouteSchemas(toolsRoute, 'https://moklu.app').collectionPage
    expect(collectionSchema?.['@type']).toBe('CollectionPage')
    expect(collectionSchema?.mainEntity['@type']).toBe('ItemList')
    expect(collectionSchema?.mainEntity.itemListElement.some((item) => item.url === buildCanonicalUrl('zh', 'magic-eraser', DEFAULT_SITE_URL))).toBe(true)
    expect(collectionSchema?.mainEntity.itemListElement.some((item) => item.url === buildCanonicalUrl('zh', 'perler-bead-pattern-generator', DEFAULT_SITE_URL))).toBe(true)

    // Extended tool emits WebApplication (DesignApplication) + FAQPage
    const magicRoute = resolvePathname('/magic-eraser')
    expect(buildRouteSchemas(magicRoute, DEFAULT_SITE_URL).webApplication.url).toBe(buildCanonicalUrl('en', 'magic-eraser', DEFAULT_SITE_URL))
    const beadRoute = resolvePathname('/perler-bead-pattern-generator')
    const beadSchemas = buildRouteSchemas(beadRoute, 'https://moklu.app')
    expect(beadSchemas.webApplication.applicationCategory).toBe('DesignApplication')
    expect(beadSchemas.webApplication.url).toBe('https://moklu.app/perler-bead-pattern-generator/')
    expect(buildRouteSchemaList(beadRoute, 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebApplication',
      'FAQPage',
    ])

    // Studio routes omit hidden FAQPage and deprecated HowTo
    const studioRoute = resolvePathname('/studio')
    expect(buildRouteSchemaList(studioRoute, 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebApplication',
    ])

    const serialized = serializeJsonLd({ danger: '</script><script>alert(1)</script>' })
    expect(serialized).not.toContain('</script>')
    expect(serialized).toContain('\\u003c/script>')
  })

  it('updates document head tags cleanly across route transitions without duplicating nodes', () => {
    interface MockEl {
      tag: string
      attrs: Record<string, string>
      textContent: string
      setAttribute: (k: string, v: string) => void
      getAttribute: (k: string) => string | null
      remove: () => void
    }

    const headChildren: MockEl[] = []
    const createMockEl = (tag: string): MockEl => {
      const el: MockEl = {
        tag: tag.toLowerCase(),
        attrs: {},
        textContent: '',
        setAttribute(k, v) {
          el.attrs[k] = v
        },
        getAttribute(k) {
          return el.attrs[k] ?? null
        },
        remove() {
          const idx = headChildren.indexOf(el)
          if (idx >= 0) headChildren.splice(idx, 1)
        },
      }
      return el
    }

    const matchesSelector = (el: MockEl, selector: string): boolean => {
      if (selector === 'link[rel="canonical"]') {
        return el.tag === 'link' && el.attrs.rel === 'canonical'
      }
      if (selector === 'link[rel="alternate"][hreflang]') {
        return el.tag === 'link' && el.attrs.rel === 'alternate' && Boolean(el.attrs.hreflang)
      }
      if (selector === 'script[type="application/ld+json"][data-moklu-seo]') {
        return (
          el.tag === 'script' &&
          el.attrs.type === 'application/ld+json' &&
          Boolean(el.attrs['data-moklu-seo'])
        )
      }
      const metaMatch = selector.match(/^meta\[(name|property)="([^"]+)"\]$/)
      if (metaMatch) {
        return el.tag === 'meta' && el.attrs[metaMatch[1]] === metaMatch[2]
      }
      return false
    }

    const mockDoc = {
      title: '',
      documentElement: { lang: 'en' },
      createElement: (tag: string) => createMockEl(tag),
      head: {
        appendChild: (el: MockEl) => {
          headChildren.push(el)
          return el
        },
        querySelector: (selector: string) =>
          headChildren.find((el) => matchesSelector(el, selector)) ?? null,
        querySelectorAll: (selector: string) =>
          headChildren.filter((el) => matchesSelector(el, selector)),
      },
    } as unknown as Document

    applySeoHead(mockDoc, resolvePathname('/browser-mockup'), 'https://moklu.app')
    const enBrowserCopy = getRouteCopy('en', 'browser-mockup')
    expect(mockDoc.documentElement.lang).toBe('en')
    expect(mockDoc.title).toContain('Browser Mockup')
    expect(headChildren.filter((el) => el.attrs.rel === 'alternate')).toHaveLength(5)
    expect(headChildren.filter((el) => el.attrs.type === 'application/ld+json')).toHaveLength(5)
    expect(headChildren.find((el) => el.attrs.property === 'og:image:width')?.attrs.content).toBe('1200')
    expect(headChildren.find((el) => el.attrs.property === 'og:image:height')?.attrs.content).toBe('630')
    expect(headChildren.find((el) => el.attrs.property === 'og:image:alt')?.attrs.content).toBe(
      enBrowserCopy.title,
    )
    expect(headChildren.find((el) => el.attrs.name === 'twitter:image:alt')?.attrs.content).toBe(
      enBrowserCopy.title,
    )
    expect(
      headChildren
        .filter((el) => el.attrs.property === 'og:locale:alternate')
        .map((el) => el.attrs.content),
    ).toEqual(['zh_CN', 'ja_JP', 'ko_KR'])

    // Transition to Korean route and verify zero stale duplicates
    applySeoHead(mockDoc, resolvePathname('/ko/merge-images'), 'https://moklu.app')
    const koMergeCopy = getRouteCopy('ko', 'merge-images')
    expect(mockDoc.documentElement.lang).toBe('ko')
    expect(mockDoc.title).toBe(koMergeCopy.title)
    expect(headChildren.filter((el) => el.attrs.rel === 'canonical')).toHaveLength(1)
    expect(headChildren.find((el) => el.attrs.rel === 'canonical')?.attrs.href).toBe(
      'https://moklu.app/ko/merge-images/',
    )
    expect(headChildren.filter((el) => el.attrs.rel === 'alternate')).toHaveLength(5)
    expect(headChildren.filter((el) => el.attrs.type === 'application/ld+json')).toHaveLength(5)
    expect(
      headChildren
        .filter((el) => el.attrs.property === 'og:locale:alternate')
        .map((el) => el.attrs.content),
    ).toEqual(['en_US', 'zh_CN', 'ja_JP'])
    expect(headChildren.find((el) => el.attrs.property === 'og:image:alt')?.attrs.content).toBe(
      koMergeCopy.title,
    )
    expect(headChildren.find((el) => el.attrs.name === 'twitter:image:alt')?.attrs.content).toBe(
      koMergeCopy.title,
    )

    // Fallback route uses localized 404 metadata, removes canonical/hreflang/og:url/og:locale:alternate, and emits only Organization + WebSite JSON-LD
    applySeoHead(mockDoc, resolvePathname('/ja/non-existent-route'), 'https://moklu.app')
    const jaNotFoundCopy = getNotFoundCopy('ja')
    expect(mockDoc.documentElement.lang).toBe('ja')
    expect(mockDoc.title).toBe(jaNotFoundCopy.title)
    expect(headChildren.find((el) => el.attrs.name === 'description')?.attrs.content).toBe(
      jaNotFoundCopy.metaDescription,
    )
    expect(headChildren.find((el) => el.attrs.name === 'robots')?.attrs.content).toBe(
      'noindex, follow',
    )
    expect(headChildren.filter((el) => el.attrs.rel === 'canonical')).toHaveLength(0)
    expect(headChildren.filter((el) => el.attrs.rel === 'alternate')).toHaveLength(0)
    expect(headChildren.filter((el) => el.attrs.property === 'og:url')).toHaveLength(0)
    expect(headChildren.filter((el) => el.attrs.property === 'og:locale:alternate')).toHaveLength(0)
    expect(headChildren.find((el) => el.attrs.property === 'og:title')?.attrs.content).toBe(
      jaNotFoundCopy.title,
    )
    expect(headChildren.find((el) => el.attrs.property === 'og:description')?.attrs.content).toBe(
      jaNotFoundCopy.metaDescription,
    )
    expect(headChildren.find((el) => el.attrs.property === 'og:image:alt')?.attrs.content).toBe(
      jaNotFoundCopy.title,
    )
    expect(headChildren.find((el) => el.attrs.name === 'twitter:title')?.attrs.content).toBe(
      jaNotFoundCopy.title,
    )
    expect(headChildren.find((el) => el.attrs.name === 'twitter:description')?.attrs.content).toBe(
      jaNotFoundCopy.metaDescription,
    )
    expect(headChildren.find((el) => el.attrs.name === 'twitter:image:alt')?.attrs.content).toBe(
      jaNotFoundCopy.title,
    )
    const fallbackJsonLd = headChildren
      .filter((el) => el.attrs.type === 'application/ld+json')
      .map((el) => JSON.parse(el.textContent)['@type'] as string)
    expect(fallbackJsonLd).toEqual(['Organization', 'WebSite'])

    // Navigating back to a valid route restores canonical, hreflang, og:url, og:locale:alternate, and indexable robots
    applySeoHead(mockDoc, resolvePathname('/ja/merge-images'), 'https://moklu.app')
    expect(headChildren.find((el) => el.attrs.name === 'robots')?.attrs.content).toBe(
      'index, follow',
    )
    expect(headChildren.filter((el) => el.attrs.rel === 'canonical')).toHaveLength(1)
    expect(headChildren.find((el) => el.attrs.rel === 'canonical')?.attrs.href).toBe(
      'https://moklu.app/ja/merge-images/',
    )
    expect(headChildren.filter((el) => el.attrs.rel === 'alternate')).toHaveLength(5)
    expect(headChildren.find((el) => el.attrs.property === 'og:url')?.attrs.content).toBe(
      'https://moklu.app/ja/merge-images/',
    )
    expect(headChildren.filter((el) => el.attrs.property === 'og:locale:alternate')).toHaveLength(3)
    expect(headChildren.filter((el) => el.attrs.type === 'application/ld+json')).toHaveLength(5)
  })
})

describe('SEO UI chrome SSR rendering', () => {
  it('renders SiteHeader, SeoLandingSections, and SiteFooter cleanly in light and dark modes', () => {
    const noop = () => {}
    for (const [pathname, theme] of [
      ['/', 'light'],
      ['/zh/id-card-watermark', 'dark'],
      ['/ja/carousel-splitter', 'light'],
      ['/ko/browser-mockup', 'dark'],
    ] as const) {
      const route = resolvePathname(pathname)
      const headerHtml = renderToStaticMarkup(
        createElement(SiteHeader, {
          route,
          theme,
          onNavigate: noop,
          onToggleTheme: noop,
          onOpenProModal: noop,
        }),
      )
      const sectionsHtml = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route,
          theme,
          onNavigate: noop,
        }),
      )
      const footerHtml = renderToStaticMarkup(
        createElement(SiteFooter, {
          route,
          theme,
          onNavigate: noop,
        }),
      )

      const copy = getRouteCopy(route.locale, route.slug)
      const ui = getUiLabels(route.locale)
      expect(headerHtml).toContain('Moklu')
      expect(headerHtml).toContain(`href="#main-content"`)
      expect(headerHtml).toContain(escapeHtml(ui.skipToContent))
      expect(headerHtml).toContain(`aria-label="${escapeHtml(ui.primaryNavAria)}"`)
      expect(headerHtml).toContain('aria-controls="mobile-tool-nav"')
      expect(headerHtml).toContain(`href="${buildLocalizedPath(route.locale, 'studio')}"`)
      expect(sectionsHtml).toContain(escapeHtml(copy.steps[0].title))
      for (const faq of copy.faqs) {
        expect(sectionsHtml).toContain(escapeHtml(faq.question))
        expect(sectionsHtml).toContain(escapeHtml(faq.answer))
      }
      expect(sectionsHtml).not.toContain('uppercase tracking-wider')
      expect(sectionsHtml).not.toContain('transition-all')
      expect(headerHtml).not.toContain('transition-all')
      expect(sectionsHtml).not.toContain('dark:divide-white/10')
      expect(sectionsHtml).toContain(theme === 'dark' ? 'divide-white/10' : 'divide-zinc-200/70')
      // Every below-the-fold <section> defers off-screen rendering via content-visibility
      const sectionTags = [...sectionsHtml.matchAll(/<section\b[^>]*>/g)].map((m) => m[0])
      expect(sectionTags.length).toBeGreaterThanOrEqual(7)
      for (const tag of sectionTags) {
        expect(tag).toContain('[content-visibility:auto]')
        expect(tag).toContain('[contain-intrinsic-size:auto_420px]')
      }
      if (route.slug === '') {
        expect(sectionsHtml).not.toContain('aria-label="Breadcrumbs"')
      } else {
        expect(sectionsHtml).toContain('aria-label="Breadcrumbs"')
        expect(sectionsHtml).toContain(`href="${buildLocalizedPath(route.locale, '')}"`)
        expect(sectionsHtml).toContain(`href="${route.path}" aria-current="page"`)
      }
      expect(footerHtml).toMatch(/hreflang="en"/i)
      expect(footerHtml).toMatch(/hreflang="zh-Hans"/i)
      expect(footerHtml).toMatch(/hreflang="ja"/i)
      expect(footerHtml).toMatch(/hreflang="ko"/i)
    }
  })

  it('computes active tool navigation state consistently and emits aria-current="page" only on exact URL matches', () => {
    const noop = () => {}
    const home = resolvePathname('/')
    expect(isToolNavActive(home, 'mockup')).toBe(false)
    expect(isToolNavActive(home, 'merge')).toBe(false)

    const zhHome = resolvePathname('/zh')
    expect(isToolNavActive(zhHome, 'mockup')).toBe(false)
    expect(isToolNavActive(zhHome, 'id-card')).toBe(false)

    const merge = resolvePathname('/zh/stitch-images-vertically')
    expect(isToolNavActive(merge, 'merge')).toBe(true)
    expect(isToolNavActive(merge, 'mockup')).toBe(false)

    const studio = resolvePathname('/studio')
    expect(isToolNavActive(studio, 'mockup')).toBe(false)
    expect(isToolNavActive(studio, 'merge')).toBe(false)

    // Homepage emits zero aria-current="page" in primary nav
    const homeHeader = renderToStaticMarkup(createElement(SiteHeader, { route: home, theme: 'light', onNavigate: noop, onToggleTheme: noop }))
    expect(homeHeader).not.toContain('aria-current="page"')
    // Secondary mockup route highlights category pill visually without false aria-current="page" on /browser-mockup/
    const iphoneHeader = renderToStaticMarkup(createElement(SiteHeader, { route: resolvePathname('/iphone-mockup'), theme: 'light', onNavigate: noop, onToggleTheme: noop }))
    expect(iphoneHeader).toContain('bg-accent-soft text-accent-text')
    expect(iphoneHeader).not.toContain('aria-current="page"')
    // Primary tool route emits aria-current="page" on its exact link
    const browserHeader = renderToStaticMarkup(createElement(SiteHeader, { route: resolvePathname('/browser-mockup'), theme: 'light', onNavigate: noop, onToggleTheme: noop }))
    expect(browserHeader).toContain('href="/browser-mockup/" aria-current="page"')
  })

  it('renders below-the-fold Pro CTA in SeoLandingSections and semantic success active Pro state', () => {
    const noop = () => {}
    const route = resolvePathname('/zh/browser-mockup')
    const ui = getUiLabels('zh')

    const freeSections = renderToStaticMarkup(
      createElement(SeoLandingSections, {
        route,
        theme: 'light',
        onNavigate: noop,
        onOpenProModal: noop,
        isPro: false,
      }),
    )
    expect(freeSections).toContain(escapeHtml(ui.studioBannerProAction))
    expect(freeSections).not.toContain('border-success/40')

    const proSections = renderToStaticMarkup(
      createElement(SeoLandingSections, {
        route,
        theme: 'dark',
        onNavigate: noop,
        onOpenProModal: noop,
        isPro: true,
      }),
    )
    expect(proSections).toContain(escapeHtml(ui.proActive))
    expect(proSections).toContain('border-success/40')
  })

  it('renders 4-locale NotFoundContent with 8 primary tool links, zero QuickWorkspace, and zero em-dashes', () => {
    const noop = () => {}
    for (const locale of LOCALE_CODES) {
      const route = resolvePathname(locale === 'en' ? '/non-existent-page' : `/${locale}/non-existent-page`)
      expect(route.isFallback).toBe(true)

      const copy = getNotFoundCopy(locale)
      for (const value of [
        copy.title, copy.metaDescription, copy.badge, copy.h1,
        copy.description, copy.homeCta, copy.studioCta, copy.toolsHeading,
      ]) {
        expect(value.trim().length).toBeGreaterThan(0)
        expect(value, `${locale} 404 copy contains em-dash: ${value}`).not.toContain('—')
        expect(value, `${locale} 404 copy contains en-dash: ${value}`).not.toContain('–')
      }
      expect(copy.studioCta).toBe(getUiLabels(locale).openStudio)

      const html = renderToStaticMarkup(
        createElement(NotFoundContent, { route, theme: locale === 'zh' || locale === 'ko' ? 'dark' : 'light', onNavigate: noop }),
      )

      expect(html).toContain('data-testid="not-found-page"')
      expect(html).not.toContain('data-testid="quick-workspace"')
      expect(html).not.toContain('—')
      expect(html).not.toContain('–')
      expect(html).toContain(escapeHtml(copy.h1))
      expect(html).toContain(escapeHtml(copy.homeCta))
      expect(html).toContain(escapeHtml(copy.studioCta))
      expect(html).toContain(`href="${buildLocalizedPath(locale, '')}"`)
      expect(html).toContain(`href="${buildLocalizedPath(locale, 'studio')}"`)

      for (const toolId of NAV_TOOL_ORDER) {
        const slug = PRIMARY_TOOL_SLUGS[toolId]
        const toolHref = buildLocalizedPath(locale, slug)
        const toolCopy = getRouteCopy(locale, slug)
        expect(html).toContain(`href="${toolHref}"`)
        expect(html).toContain(escapeHtml(toolCopy.navLabel))
        expect(html).toContain(escapeHtml(toolCopy.badge))
      }

      // Full page SSR via renderRouteMarkup renders NotFoundContent inside ToolLandingPage without QuickWorkspace
      const fullMarkup = renderRouteMarkup(route)
      expect(fullMarkup).toContain('data-testid="tool-landing-page"')
      expect(fullMarkup).toContain('data-testid="not-found-page"')
      expect(fullMarkup).not.toContain('data-testid="quick-workspace"')
    }
  })

  it('aligns Tailwind v4 dark variant to data-theme="dark" and defines light/dark scrollbars in src/index.css', async () => {
    const css = await readFile(path.resolve('src/index.css'), 'utf8')
    expect(css).toContain('@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));')
    expect(css).toContain('::-webkit-scrollbar-thumb { background: rgba(24, 24, 27, 0.22);')
    expect(css).toContain('html[data-theme="dark"]::-webkit-scrollbar-thumb')
  })
})
