/**
 * [INPUT]: depends on vitest, node:fs/promises, node:path, react, react-dom/server, src/seo/* exports, and @/i18n getStudioDictionary
 * [OUTPUT]: automated GEO verification suite covering 45-route / 180-URL llms.txt non-HTML contract (incl. /tools/, /magic-eraser/, and /perler-bead-pattern-generator/), semantic specTable & Hub/Spoke quick-links strip rendering, native <details>/<summary> FAQ DOM parity, 9 Merge FAQs, Quick Facts & capability boundaries (incl. 23 device & browser frames across 6 categories and extended Magic Eraser & Fuse-Bead apps), /about /privacy /terms pages with visible breadcrumbs, route-archetype JSON-LD compliance (incl. CollectionPage+ItemList on /tools/), zh-CN/zh-Hans tags, /merge-photos-to-pdf preset, and cross-file em-dash bans
 * [POS]: dedicated GEO and E-E-A-T regression test suite within src/seo alongside seo.test.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getStudioDictionary } from '@/i18n'
import {
  DEFAULT_SITE_URL,
  INFO_ROUTE_DEFINITIONS,
  LOCALE_CODES,
  MOKLU_GITHUB_URL,
  SeoLandingSections,
  buildCanonicalUrl,
  buildRouteSchemaList,
  buildRouteSchemas,
  getHreflangCode,
  getHtmlLang,
  getHubQuickLinks,
  getRouteCopy,
  getToolQuickFacts,
  getUiLabels,
  resolveApplicationCategory,
  resolvePathname,
} from './index.ts'
import { escapeHtml, generateLlmsTxt } from './ssg.ts'
import { renderRouteMarkup } from './ssrEntry.ts'

function collectLeafStrings(obj: unknown): string[] {
  if (typeof obj === 'string') return [obj]
  if (!obj || typeof obj !== 'object') return []
  return Object.values(obj).flatMap((v) => collectLeafStrings(v))
}

describe('GEO deliverables: llms.txt, native details FAQ, Quick Facts, trust pages, and rich JSON-LD', () => {
  it('generates structured 4-language llms.txt markdown that is never HTML and contains no em-dashes', () => {
    const llms = generateLlmsTxt('https://moklu.app')

    expect(llms.startsWith('# Moklu\n')).toBe(true)
    expect(llms).not.toMatch(/<!doctype html|<html|<body|<script/i)
    expect(llms).not.toContain('—')
    expect(llms).not.toContain('–')
    expect(llms).toContain('## English (en)')
    expect(llms).toContain('## 简体中文 (zh-CN)')
    expect(llms).toContain('## 日本語 (ja)')
    expect(llms).toContain('## 한국어 (ko)')
    expect(llms).toContain('在线图片拼接')
    expect(llms).toContain('无痕消除笔')
    expect(llms).toContain('胶片色彩与景深相框')
    expect(llms).toContain('拼豆图纸生成器')
    expect(llms).toContain(buildCanonicalUrl('en', 'tools', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('zh', 'tools', DEFAULT_SITE_URL))
    for (const loc of LOCALE_CODES) {
      expect(llms).toContain(buildCanonicalUrl(loc, 'magic-eraser', DEFAULT_SITE_URL))
      expect(llms).toContain(buildCanonicalUrl(loc, 'film-photo-editor', DEFAULT_SITE_URL))
      expect(llms).toContain(buildCanonicalUrl(loc, 'perler-bead-pattern-generator', DEFAULT_SITE_URL))
    }
    expect(llms).toContain(buildCanonicalUrl('zh', 'merge-images', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'merge-photos-to-pdf', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'macbook-mockup', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'android-store-screenshots', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('zh', 'android-store-screenshots', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'ipad-mockup', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'watch-mockup', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'stitch-screenshots', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'heic-to-jpg', DEFAULT_SITE_URL))
    expect(llms).toContain(buildCanonicalUrl('en', 'remove-exif', DEFAULT_SITE_URL))
    expect(llms).toContain('46 dedicated routes')
    expect(llms).toContain('184 localized SSG URLs')
    expect(llms).toContain('https://moklu.app/compress-image-to-50kb/')
    expect(llms).toContain('https://moklu.app/compress-image-to-100kb/')
    expect(llms).toContain('https://moklu.app/compress-image-to-200kb/')
    expect(llms).toContain('https://moklu.app/discord-emoji-resizer/')
    expect(llms).toContain('https://moklu.app/redact-screenshot/')
    expect(llms).toContain('https://moklu.app/annotate-image/')
    expect(llms).toContain('https://moklu.app/draw-on-image/')
    expect(llms).toContain('https://moklu.app/passport-photo-maker/')
    expect(llms).toContain('https://moklu.app/ds-160-photo-tool/')
    expect(llms).toContain('https://moklu.app/dv-lottery-photo-tool/')
    expect(llms).toContain('https://moklu.app/id-photo-background-changer/')
    expect(llms).toContain('https://moklu.app/id-photo-print-sheet/')
    expect(llms).toContain('https://moklu.app/about/')
    expect(llms).toContain('https://moklu.app/zh/privacy/')
    expect(llms).toContain('https://moklu.app/ja/terms/')
    expect(llms).toContain(MOKLU_GITHUB_URL)
    expect(llms).toContain('MODNet FP16')
    expect(llms).toContain('MARD 221')
    expect(llms).toContain('DS-160')
    expect(llms).toContain('DV Lottery')
    expect(llms).toContain('50KB / 100KB / 200KB')
    expect(llms).toContain('Discord Emoji Resizer')
    expect(llms).toContain('6-up')
    expect(llms).toContain('300 DPI')
    expect(llms).toContain('overlap removal')
    expect(llms).toContain('multi-layer handoff')
    expect(llms).toContain('IndexedDB')
    expect(llms).toContain('Multi-Page A4')
    expect(llms).toContain('HEIC')
    expect(llms).toContain('EXIF')
    expect(llms).toContain('200KB')
    expect(llms).toContain('23 device & browser frames across 6 categories')
    expect(llms).toContain('2880x1800')
    expect(llms).toContain('HarmonyOS NEXT')
    expect(llms).not.toContain('does not auto-remove overlapping scroll regions')
  })

  it('renders native <details>/<summary> FAQs with 100% of answers in SSG HTML and 8-10 FAQs on merge-images across all 4 locales', () => {
    const noop = () => {}
    for (const locale of LOCALE_CODES) {
      const route = resolvePathname(locale === 'en' ? '/merge-images' : `/${locale}/merge-images`)
      const copy = getRouteCopy(locale, 'merge-images')
      expect(copy.faqs.length).toBeGreaterThanOrEqual(8)
      expect(copy.faqs.length).toBeLessThanOrEqual(10)

      const html = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route,
          theme: 'light',
          onNavigate: noop,
        }),
      )

      const detailsCount = html.match(/<details\b/g)?.length ?? 0
      const summaryCount = html.match(/<summary\b/g)?.length ?? 0
      expect(detailsCount).toBe(copy.faqs.length)
      expect(summaryCount).toBe(copy.faqs.length)

      const faqSchema = buildRouteSchemas(route, 'https://moklu.app').faqPage
      expect(faqSchema.mainEntity).toHaveLength(copy.faqs.length)
      for (const item of faqSchema.mainEntity) {
        expect(html).toContain(escapeHtml(item.name))
        expect(html).toContain(escapeHtml(item.acceptedAnswer.text))
      }
    }
  })

  it('aligns /zh/merge-images to 在线图片拼接 and renders Quick Facts and capability boundaries', () => {
    const zhMerge = getRouteCopy('zh', 'merge-images')
    expect(zhMerge.title).toContain('在线图片拼接')
    expect(zhMerge.h1).toContain('在线图片拼接')
    expect(zhMerge.navLabel).toContain('在线图片拼接')

    const noop = () => {}
    for (const locale of LOCALE_CODES) {
      const route = resolvePathname(locale === 'en' ? '/merge-images' : `/${locale}/merge-images`)
      const quickFacts = getToolQuickFacts(locale, route)
      expect(quickFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(quickFacts.boundaries.length).toBeGreaterThanOrEqual(2)
      for (const value of [
        quickFacts.heading,
        quickFacts.subheading,
        quickFacts.boundariesHeading,
        ...quickFacts.facts.flatMap((f) => [f.label, f.value]),
        ...quickFacts.boundaries,
      ]) {
        expect(value, `QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }
      expect(quickFacts.boundaries.join(' ')).toContain('IndexedDB')

      const html = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route,
          theme: 'dark',
          onNavigate: noop,
        }),
      )
      expect(html).toContain('id="seo-quick-facts-heading"')
      expect(html).toContain(escapeHtml(quickFacts.facts[0].value))
      expect(html).toContain(escapeHtml(quickFacts.boundaries[0]))
    }
  })

  it('renders /about, /privacy, and /terms trust pages in all 4 locales with GitHub link and zero QuickWorkspace', () => {
    expect(INFO_ROUTE_DEFINITIONS.map((d) => d.slug)).toEqual(['about', 'privacy', 'terms'])

    for (const locale of LOCALE_CODES) {
      for (const slug of ['about', 'privacy', 'terms'] as const) {
        const route = resolvePathname(locale === 'en' ? `/${slug}` : `/${locale}/${slug}`)
        expect(route.isInfoPage).toBe(true)
        expect(route.isFallback).toBe(false)

        const markup = renderRouteMarkup(route)
        const copy = getRouteCopy(locale, slug)
        expect(markup).toContain(escapeHtml(copy.h1))
        expect(markup).toContain('aria-label="Breadcrumbs"')
        expect(markup).toContain(`href="${route.path}" aria-current="page"`)
        expect(markup).toContain(MOKLU_GITHUB_URL)
        expect(markup).toContain('<details')
        expect(markup).not.toContain('data-testid="quick-workspace"')

        const schemas = buildRouteSchemaList(route, 'https://moklu.app')
        const types = schemas.map((s) => s['@type'])
        expect(types).toEqual(['Organization', 'WebSite', 'BreadcrumbList', 'WebPage', 'FAQPage'])
      }
    }
  })

  it('emits Organization(sameAs), WebSite, BreadcrumbList, per-tool applicationCategory, and zh-CN/zh-Hans tags', () => {
    expect(getHtmlLang('zh')).toBe('zh-CN')
    expect(getHreflangCode('zh')).toBe('zh-Hans')
    expect(resolveApplicationCategory('mockup')).toBe('DesignApplication')
    expect(resolveApplicationCategory('annotate')).toBe('DesignApplication')
    expect(resolveApplicationCategory('merge')).toBe('MultimediaApplication')
    expect(resolveApplicationCategory('compress')).toBe('MultimediaApplication')
    expect(resolveApplicationCategory('id-photo')).toBe('UtilitiesApplication')
    expect(resolveApplicationCategory('id-card')).toBe('UtilitiesApplication')

    const zhMergeRoute = resolvePathname('/zh/merge-images')
    const schemas = buildRouteSchemas(zhMergeRoute, 'https://moklu.app')
    expect(schemas.organization.sameAs).toContain(MOKLU_GITHUB_URL)
    expect(schemas.organization.logo).toBe('https://moklu.app/apple-touch-icon.png')
    expect(schemas.webSite.inLanguage).toBe('zh-CN')
    expect(schemas.breadcrumbList.itemListElement).toHaveLength(2)
    expect(schemas.breadcrumbList.itemListElement[0].item).toBe('https://moklu.app/zh/')
    expect(schemas.breadcrumbList.itemListElement[1].item).toBe('https://moklu.app/zh/merge-images/')
    expect(schemas.webApplication.applicationCategory).toBe('MultimediaApplication')
    expect(schemas.webApplication.inLanguage).toBe('zh-CN')

    // Route-archetype compliance: no deprecated HowTo, no 1-item root hub BreadcrumbList, no hidden Studio FAQPage
    expect(buildRouteSchemaList(resolvePathname('/zh/'), 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'WebApplication',
      'FAQPage',
    ])
    expect(buildRouteSchemaList(zhMergeRoute, 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebApplication',
      'FAQPage',
    ])
    expect(buildRouteSchemaList(resolvePathname('/zh/studio'), 'https://moklu.app').map((s) => s['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebApplication',
    ])
  })

  it('resolves /merge-photos-to-pdf with application/pdf and multipage pdfMode preset across all 4 locales', () => {
    for (const locale of LOCALE_CODES) {
      const route = resolvePathname(
        locale === 'en' ? '/merge-photos-to-pdf' : `/${locale}/merge-photos-to-pdf`,
      )
      expect(route.isFallback).toBe(false)
      expect(route.tool).toBe('merge')
      expect(route.preset.mergeDirection).toBe('vertical')
      expect(route.preset.mergeFormat).toBe('application/pdf')
      expect(route.preset.pdfMode).toBe('multipage')
    }
  })

  it('provides 4-locale Quick Facts and zero em-dashes for annotate-image and draw-on-image', () => {
    for (const locale of LOCALE_CODES) {
      const annotateRoute = resolvePathname(
        locale === 'en' ? '/annotate-image' : `/${locale}/annotate-image`,
      )
      const drawRoute = resolvePathname(
        locale === 'en' ? '/draw-on-image' : `/${locale}/draw-on-image`,
      )
      expect(annotateRoute.tool).toBe('annotate')
      expect(annotateRoute.preset.annotateTool).toBe('rect')
      expect(drawRoute.tool).toBe('annotate')
      expect(drawRoute.preset.annotateTool).toBe('brush')

      const quickFacts = getToolQuickFacts(locale, annotateRoute)
      expect(quickFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(quickFacts.boundaries.length).toBeGreaterThanOrEqual(2)
      for (const value of [
        quickFacts.heading,
        quickFacts.subheading,
        quickFacts.boundariesHeading,
        ...quickFacts.facts.flatMap((f) => [f.label, f.value]),
        ...quickFacts.boundaries,
      ]) {
        expect(value, `Annotate QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `Annotate QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }
    }
  })

  it('provides 4-locale Quick Facts, UtilitiesApplication schema, and zero em-dashes for all 3 ID Photo routes', () => {
    for (const locale of LOCALE_CODES) {
      const makerRoute = resolvePathname(
        locale === 'en' ? '/passport-photo-maker' : `/${locale}/passport-photo-maker`,
      )
      const bgRoute = resolvePathname(
        locale === 'en' ? '/id-photo-background-changer' : `/${locale}/id-photo-background-changer`,
      )
      const sheetRoute = resolvePathname(
        locale === 'en' ? '/id-photo-print-sheet' : `/${locale}/id-photo-print-sheet`,
      )

      expect(makerRoute.tool).toBe('id-photo')
      expect(makerRoute.preset.idPhotoTab).toBe('single')
      expect(bgRoute.tool).toBe('id-photo')
      expect(bgRoute.preset.idPhotoTab).toBe('trio')
      expect(sheetRoute.tool).toBe('id-photo')
      expect(sheetRoute.preset.idPhotoTab).toBe('sheet')

      const schemas = buildRouteSchemas(makerRoute, 'https://moklu.app')
      expect(schemas.webApplication.applicationCategory).toBe('UtilitiesApplication')
      expect(schemas.faqPage.mainEntity.length).toBeGreaterThanOrEqual(4)

      const quickFacts = getToolQuickFacts(locale, makerRoute)
      expect(quickFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(quickFacts.boundaries.length).toBeGreaterThanOrEqual(2)
      expect(quickFacts.facts.map((f) => f.value).join(' ')).toContain('MODNet FP16')
      for (const value of [
        quickFacts.heading,
        quickFacts.subheading,
        quickFacts.boundariesHeading,
        ...quickFacts.facts.flatMap((f) => [f.label, f.value]),
        ...quickFacts.boundaries,
      ]) {
        expect(value, `ID Photo QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `ID Photo QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }
    }
  })

  it('keeps Studio i18n dictionaries, index.html, and bilingual README.md free of em-dashes', async () => {
    for (const locale of LOCALE_CODES) {
      const strings = collectLeafStrings(getStudioDictionary(locale))
      for (const value of strings) {
        expect(value, `Studio i18n (${locale}) contains em-dash: ${value}`).not.toContain('—')
      }
    }

    const indexHtml = await readFile(path.resolve('index.html'), 'utf8')
    expect(indexHtml).not.toContain('—')

    const readme = await readFile(path.resolve('README.md'), 'utf8')
    expect(readme).not.toContain('—')
    expect(readme).toContain('https://moklu.app')
    expect(readme).toContain('在线图片拼接')
    expect(readme).toContain('智能长截图去重叠')
    expect(readme).toContain('IndexedDB')
    expect(readme).not.toContain('不包含自动去除重复滚动区域')
    expect(readme).not.toContain('without auto-removing overlapping scroll regions')
    expect(readme).toContain('## English')
    expect(readme).toContain('## 简体中文')
    expect(readme).toContain('https://github.com/Pr0xS/PixelDeck')
    expect(readme).toContain('THIRD_PARTY_NOTICES.md')

    const license = await readFile(path.resolve('LICENSE'), 'utf8')
    expect(license).toContain('Copyright (c) 2025-2026 PixelDeck contributors')
    expect(license).toContain('Copyright (c) 2026 Moklu contributors')
    expect(license).toContain('Permission is hereby granted, free of charge')

    const notices = await readFile(path.resolve('THIRD_PARTY_NOTICES.md'), 'utf8')
    expect(notices).not.toContain('—')
    expect(notices).toContain('https://github.com/Pr0xS/PixelDeck')
    expect(notices).toContain('OFL-1.1')
    expect(notices).toContain('konva')
    expect(notices).toContain('@dnd-kit/core')
    expect(notices).toContain('jszip')
    expect(notices).not.toContain('public/icons.svg')
    expect(notices).not.toContain('待确认')
    expect(notices).toContain('布局数据，作者署名 PixelDeck')
    expect(notices).toContain('src/assets/mockups/browser.ts')

    for (const locale of LOCALE_CODES) {
      const aboutRoute = resolvePathname(locale === 'en' ? '/about' : `/${locale}/about`)
      const aboutMarkup = renderRouteMarkup(aboutRoute)
      expect(aboutMarkup).toContain('https://github.com/Pr0xS/PixelDeck')
      expect(aboutMarkup).toContain('https://github.com/imwarn/moklu')
    }
  })

  it('renders semantic specTable and Hub & Spoke quick-links strip across long-tail, print-sheet, and store-mockup routes in 4 locales', () => {
    const noop = () => {}
    const specSlugs = [
      'macbook-mockup',
      'android-store-screenshots',
      'ds-160-photo-tool',
      'dv-lottery-photo-tool',
      'compress-image-to-50kb',
      'compress-image-to-100kb',
      'discord-emoji-resizer',
      'id-photo-print-sheet',
    ] as const

    // Verify Hub & Spoke quick-link cluster mappings
    expect(getHubQuickLinks('compress-image', 'en').map((r) => r.slug)).toEqual([
      'compress-image',
      'compress-image-to-50kb',
      'compress-image-to-100kb',
      'compress-image-to-200kb',
      'discord-emoji-resizer',
    ])
    expect(getHubQuickLinks('ds-160-photo-tool', 'zh').map((r) => r.slug)).toEqual([
      'passport-photo-maker',
      'ds-160-photo-tool',
      'dv-lottery-photo-tool',
      'id-photo-print-sheet',
      'id-photo-background-changer',
    ])
    expect(getHubQuickLinks('discord-emoji-resizer', 'ja').map((r) => r.slug)).toEqual([
      'resize-image',
      'discord-emoji-resizer',
      'crop-image',
      'compress-image-to-50kb',
      'compress-image-to-100kb',
    ])
    expect(getHubQuickLinks('browser-mockup', 'en')).toEqual([])
    expect(renderRouteMarkup(resolvePathname('/browser-mockup'))).not.toContain('data-testid="hub-quick-links"')

    // Verify 23-device Quick Facts refresh on mockup family across all 4 locales
    for (const locale of LOCALE_CODES) {
      const macRoute = resolvePathname(locale === 'en' ? '/macbook-mockup' : `/${locale}/macbook-mockup`)
      const androidRoute = resolvePathname(
        locale === 'en' ? '/android-store-screenshots' : `/${locale}/android-store-screenshots`,
      )
      expect(macRoute.preset).toEqual({ tool: 'mockup', mockupModel: 'macbook-pro', canvasSize: 'wide' })
      expect(androidRoute.preset).toEqual({
        tool: 'mockup',
        mockupModel: 'cn-android-flagship',
        canvasSize: 'story',
      })
      const mockupFacts = getToolQuickFacts(locale, macRoute)
      expect(mockupFacts.facts.map((f) => f.value).join(' ')).toContain('23')
    }

    for (const locale of LOCALE_CODES) {
      const ui = getUiLabels(locale)
      for (const slug of specSlugs) {
        const route = resolvePathname(locale === 'en' ? `/${slug}` : `/${locale}/${slug}`)
        const copy = getRouteCopy(locale, slug)

        expect(copy.specTable, `${locale}/${slug} must define specTable`).toBeDefined()
        expect(copy.specTable!.columns.length).toBeGreaterThanOrEqual(2)
        expect(copy.specTable!.rows.length).toBeGreaterThanOrEqual(3)

        const theme = locale === 'zh' || locale === 'ko' ? 'dark' : 'light'
        const sectionsHtml = renderToStaticMarkup(
          createElement(SeoLandingSections, {
            route,
            theme,
            onNavigate: noop,
          }),
        )
        expect(sectionsHtml).toContain('data-testid="seo-spec-table"')
        expect(sectionsHtml).toContain('<table')
        expect(sectionsHtml).toContain('<thead')
        expect(sectionsHtml).toContain('<tbody')
        expect(sectionsHtml).toContain(escapeHtml(copy.specTable!.heading))
        expect(sectionsHtml).toContain(escapeHtml(copy.specTable!.columns[0]))
        expect(sectionsHtml).toContain(escapeHtml(copy.specTable!.rows[0][0]))
        // Spec table appears before Quick Facts for crawler & AI Overview priority
        expect(sectionsHtml.indexOf('data-testid="seo-spec-table"')).toBeLessThan(
          sectionsHtml.indexOf('id="seo-quick-facts-heading"'),
        )

        const fullPageHtml = renderRouteMarkup(route)
        expect(fullPageHtml).toContain('data-testid="hub-quick-links"')
        expect(fullPageHtml).toContain(`aria-label="${escapeHtml(ui.quickLinksLabel)}"`)
        expect(fullPageHtml).not.toContain('—')
        expect(fullPageHtml).not.toContain('–')
      }
    }
  })

  it('provides 4-locale Quick Facts, specTable, and JSON-LD for /tools/, /magic-eraser/, and /perler-bead-pattern-generator/', () => {
    const noop = () => {}
    expect(resolveApplicationCategory('extended')).toBe('DesignApplication')
    expect(resolveApplicationCategory('tools-hub')).toBe('DesignApplication')

    for (const locale of LOCALE_CODES) {
      const toolsRoute = resolvePathname(locale === 'en' ? '/tools' : `/${locale}/tools`)
      const magicRoute = resolvePathname(
        locale === 'en' ? '/magic-eraser' : `/${locale}/magic-eraser`,
      )
      const filmRoute = resolvePathname(
        locale === 'en' ? '/film-photo-editor' : `/${locale}/film-photo-editor`,
      )
      const beadRoute = resolvePathname(
        locale === 'en' ? '/perler-bead-pattern-generator' : `/${locale}/perler-bead-pattern-generator`,
      )
      expect(toolsRoute.isToolsDirectory).toBe(true)
      expect(magicRoute.extendedToolId).toBe('magic-eraser')
      expect(filmRoute.extendedToolId).toBe('film-darkroom')
      expect(beadRoute.extendedToolId).toBe('bead-pattern')

      const filmCopy = getRouteCopy(locale, 'film-photo-editor')
      expect(filmCopy.specTable).toBeDefined()
      expect(filmCopy.specTable!.rows).toHaveLength(4)
      const filmFacts = getToolQuickFacts(locale, filmRoute)
      expect(filmFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(filmFacts.facts.map((f) => f.value).join(' ')).toContain('Depth Anything V2')
      for (const value of [
        filmFacts.heading,
        filmFacts.subheading,
        filmFacts.boundariesHeading,
        ...filmFacts.facts.flatMap((f) => [f.label, f.value]),
        ...filmFacts.boundaries,
      ]) {
        expect(value, `FilmDarkroom QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `FilmDarkroom QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }
      const filmSectionsHtml = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route: filmRoute,
          theme: locale === 'zh' || locale === 'ko' ? 'dark' : 'light',
          onNavigate: noop,
        }),
      )
      expect(filmSectionsHtml).toContain('data-testid="seo-spec-table"')
      expect(filmSectionsHtml).toContain(escapeHtml(filmCopy.specTable!.heading))
      expect(filmSectionsHtml).toContain(escapeHtml(filmFacts.facts[0].value))

      const magicCopy = getRouteCopy(locale, 'magic-eraser')
      expect(magicCopy.specTable).toBeDefined()
      expect(magicCopy.specTable!.rows).toHaveLength(4)
      const magicFacts = getToolQuickFacts(locale, magicRoute)
      expect(magicFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(magicFacts.facts.map((f) => f.value).join(' ')).toContain('LaMa')
      for (const value of [
        magicFacts.heading,
        magicFacts.subheading,
        magicFacts.boundariesHeading,
        ...magicFacts.facts.flatMap((f) => [f.label, f.value]),
        ...magicFacts.boundaries,
      ]) {
        expect(value, `MagicEraser QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `MagicEraser QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }
      const magicSectionsHtml = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route: magicRoute,
          theme: locale === 'zh' || locale === 'ko' ? 'dark' : 'light',
          onNavigate: noop,
        }),
      )
      expect(magicSectionsHtml).toContain('data-testid="seo-spec-table"')
      expect(magicSectionsHtml).toContain(escapeHtml(magicCopy.specTable!.heading))
      expect(magicSectionsHtml).toContain(escapeHtml(magicFacts.facts[0].value))

      const toolsSchemas = buildRouteSchemaList(toolsRoute, 'https://moklu.app')
      expect(toolsSchemas.map((s) => s['@type'])).toEqual([
        'Organization',
        'WebSite',
        'BreadcrumbList',
        'CollectionPage',
      ])

      const beadCopy = getRouteCopy(locale, 'perler-bead-pattern-generator')
      expect(beadCopy.specTable).toBeDefined()
      expect(beadCopy.specTable!.rows).toHaveLength(4)

      const beadFacts = getToolQuickFacts(locale, beadRoute)
      expect(beadFacts.facts.length).toBeGreaterThanOrEqual(5)
      expect(beadFacts.boundaries.length).toBeGreaterThanOrEqual(2)
      expect(beadFacts.facts.map((f) => f.value).join(' ')).toContain('MARD 221')
      for (const value of [
        beadFacts.heading,
        beadFacts.subheading,
        beadFacts.boundariesHeading,
        ...beadFacts.facts.flatMap((f) => [f.label, f.value]),
        ...beadFacts.boundaries,
      ]) {
        expect(value, `Extended QuickFacts (${locale}) contains em-dash: ${value}`).not.toContain('—')
        expect(value, `Extended QuickFacts (${locale}) contains en-dash: ${value}`).not.toContain('–')
      }

      const sectionsHtml = renderToStaticMarkup(
        createElement(SeoLandingSections, {
          route: beadRoute,
          theme: locale === 'zh' || locale === 'ko' ? 'dark' : 'light',
          onNavigate: noop,
        }),
      )
      expect(sectionsHtml).toContain('data-testid="seo-spec-table"')
      expect(sectionsHtml).toContain(escapeHtml(beadCopy.specTable!.heading))
      expect(sectionsHtml).toContain(escapeHtml(beadFacts.facts[0].value))
    }
  })
})
