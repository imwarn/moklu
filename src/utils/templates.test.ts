/**
 * [INPUT]: depends on node:fs and node:path; describe, it, expect from vitest; template helpers from ./templates; parseBoundedImportJson and validateTemplateImport from ./importValidation; applyTemplateToCanvas from ./templateSlots; applyTemplateAppearance from ./templateAppearance; forEachLayerTree from ./layerTree; getMockupSvg and PHONE_MODELS from @/assets/mockups/registry; parseBrandToken from ./brandColors; resolveTemplateManifestMeta and TemplateManifestEntry from @/store/templates; domain types from @/types
 * [OUTPUT]: Vitest unit test suite verifying template export/import, ID regeneration, image stripping, 4-locale manifest resolution, WebP thumbnail integrity, and on-disk public/templates catalog quality
 * [POS]: unit test companion for src/utils/templates.ts, src/store/templates.ts, and built-in public/templates assets
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import {
  looksLikeTemplate,
  isTemplate,
  projectToTemplate,
  applyTemplate,
  extractInlineScreenshots,
} from './templates'
import { parseBoundedImportJson, validateTemplateImport } from './importValidation'
import { applyTemplateToCanvas } from './templateSlots'
import { applyTemplateAppearance } from './templateAppearance'
import { forEachLayerTree } from './layerTree'
import { parseBrandToken } from './brandColors'
import { getMockupSvg, PHONE_MODELS } from '@/assets/mockups/registry'
import { resolveTemplateManifestMeta, type TemplateManifestEntry } from '@/store/templates'
import type {
  Project,
  PhoneLayer,
  TextLayer,
  Layer,
  SlideGroup,
  GroupLayer,
  ImageLayer,
  BrandLayer,
  BackgroundLayer,
} from '@/types'

// ─── Fixtures ────────────────────────────────────────────────────────────────

function makeProject(): Project {
  const bgLayer: Layer = {
    id: 'bg1',
    name: 'Background',
    type: 'background',
    x: 0,
    y: 0,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: true,
    fill: '#000000',
    accents: [],
  }

  const phoneLayer: PhoneLayer = {
    id: 'phone1',
    name: 'iPhone',
    type: 'phone',
    x: 100,
    y: 100,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    model: 'iphone-16-pro',
    scale: 2.0,
    screenshotFit: 'cover',
    screenshotOffsetX: 0,
    screenshotOffsetY: 0,
    screenshotPath: 'my-screenshot.jpg',
  }

  const textLayer: TextLayer = {
    id: 'text1',
    name: 'Title',
    type: 'text',
    x: 50,
    y: 50,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    text: 'Hello',
    fontFamily: 'Inter',
    fontSize: 48,
    fontWeight: 700,
    fill: '#ffffff',
    letterSpacing: 0,
    lineHeight: 1,
    align: 'left',
  }

  const slideGroup: SlideGroup = {
    id: 'sg1',
    name: 'Slide 1',
    numSlides: 1,
    slideWidth: 1290,
    slideHeight: 2796,
    slideNames: ['slide-01'],
    layers: [bgLayer, phoneLayer, textLayer],
  }

  return {
    id: 'proj1',
    name: 'Test Project',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    settings: {
      defaultSlideWidth: 1290,
      defaultSlideHeight: 2796,
      defaultLocale: 'en',
      brandName: 'TestApp',
      outputPath: '/users/test/output', // should NOT appear in template
    },
    slideGroups: [slideGroup],
  }
}

// ─── looksLikeTemplate ────────────────────────────────────────────────────────

describe('looksLikeTemplate', () => {
  it('returns true for objects with kind:template', () => {
    expect(looksLikeTemplate({ kind: 'template', schemaVersion: 1, slideGroups: [] })).toBe(true)
  })

  it('returns true for legacy templates: slideGroups without id fields and no timestamps', () => {
    // Legacy pattern: groups lack "id", no createdAt/updatedAt
    expect(
      looksLikeTemplate({
        slideGroups: [{ name: 'Slide 1', layers: [] }],
        description: 'old template',
      }),
    ).toBe(true)
  })

  it('returns false for null', () => {
    expect(looksLikeTemplate(null)).toBe(false)
  })

  it('returns false for strings', () => {
    expect(looksLikeTemplate('template')).toBe(false)
  })

  it('returns false for plain objects without slideGroups', () => {
    expect(looksLikeTemplate({ name: 'foo', id: '123' })).toBe(false)
  })

  it('returns false for project-like objects that have slideGroup ids and timestamps', () => {
    // A Project has createdAt/updatedAt and slide groups with ids
    expect(
      looksLikeTemplate({
        slideGroups: [{ id: 'sg1', layers: [] }],
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
      }),
    ).toBe(false)
  })
})

// ─── isTemplate ───────────────────────────────────────────────────────────────

describe('isTemplate', () => {
  it('returns true only for objects with kind:template and schemaVersion:1', () => {
    expect(isTemplate({ kind: 'template', schemaVersion: 1 })).toBe(true)
    expect(isTemplate({ kind: 'template', schemaVersion: 2 })).toBe(false)
    expect(isTemplate({ kind: 'project' })).toBe(false)
    expect(isTemplate(null)).toBe(false)
  })
})

// ─── projectToTemplate ────────────────────────────────────────────────────────

describe('projectToTemplate', () => {
  it('output has kind:template and schemaVersion:1', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'My Template' })
    expect(tpl.kind).toBe('template')
    expect(tpl.schemaVersion).toBe(1)
  })

  it('uses the provided name', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'Export Test' })
    expect(tpl.name).toBe('Export Test')
  })

  it('strips screenshotPath from PhoneLayers', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'Strip Test' })
    const phoneLayer = tpl.slideGroups[0].layers.find((l) => l.type === 'phone') as PhoneLayer | undefined
    expect(phoneLayer).toBeDefined()
    expect(phoneLayer!.screenshotPath).toBeUndefined()
  })

  it('strips all project images from base layers, variants, and nested groups', () => {
    const project = makeProject()
    const background = project.slideGroups[0].layers[0]
    const phone = project.slideGroups[0].layers[1] as PhoneLayer
    if (background.type === 'background') {
      background.imageDataUrl = 'data:image/png;base64,background'
    }
    phone.screenshotDataUrl = 'data:image/png;base64,phone'
    phone.localeContent = {
      es: { screenshotPath: 'es.png', screenshotDataUrl: 'data:image/png;base64,es' },
    }
    phone.formatOverrides = {
      'iphone-69': { screenshotPath: 'format.png', screenshotDataUrl: 'data:image/png;base64,format' },
    } as unknown as PhoneLayer['formatOverrides']

    const image: ImageLayer = {
      id: 'image1', name: 'Photo', type: 'image', x: 10, y: 20, rotation: 0,
      opacity: 1, visible: true, locked: false, src: 'data:image/png;base64,image',
      width: 300, height: 200, cornerRadius: 12,
      localeContent: { es: { src: 'data:image/png;base64,image-es' } },
      formatOverrides: {
        'iphone-69': { src: 'data:image/png;base64,image-format' },
      } as unknown as ImageLayer['formatOverrides'],
    }
    const brand: BrandLayer = {
      id: 'brand1', name: 'Brand', type: 'brand', x: 0, y: 0, rotation: 0,
      opacity: 1, visible: true, locked: false, appName: 'TestApp',
      logoDataUrl: 'data:image/png;base64,logo', logoSize: 64, nameColor: '#fff',
      nameFontSize: 32, nameFontFamily: 'Inter', nameFontWeight: 700,
      direction: 'row', gap: 8,
    }
    const group: GroupLayer = {
      id: 'group1', name: 'Group', type: 'group', x: 0, y: 0, rotation: 0,
      opacity: 1, visible: true, locked: false, children: [brand],
    }
    project.slideGroups[0].layers.push(image, group)

    const tpl = projectToTemplate(project, { name: 'Image-free' })
    const exportedPhone = tpl.slideGroups[0].layers.find((layer) => layer.type === 'phone') as PhoneLayer
    const exportedImage = tpl.slideGroups[0].layers.find((layer) => layer.type === 'image') as ImageLayer
    const exportedGroup = tpl.slideGroups[0].layers.find((layer) => layer.type === 'group') as GroupLayer
    const exportedBrand = exportedGroup.children[0] as BrandLayer

    expect((tpl.slideGroups[0].layers[0] as BackgroundLayer).imageDataUrl).toBeUndefined()
    expect(exportedPhone.screenshotPath).toBeUndefined()
    expect(exportedPhone.screenshotDataUrl).toBeUndefined()
    expect(exportedPhone.localeContent?.es).toEqual({})
    expect(exportedPhone.formatOverrides?.['iphone-69']).toEqual({})
    expect(exportedImage.src).toBe('')
    expect(exportedImage.localeContent?.es).toEqual({})
    expect(exportedImage.formatOverrides?.['iphone-69']).toEqual({})
    expect(exportedBrand.logoDataUrl).toBeUndefined()
    expect(JSON.stringify(tpl)).not.toContain('data:image')
  })

  it('does not include outputPath or brandLogoDataUrl in settings', () => {
    const project = makeProject()
    project.settings.brandLogoDataUrl = 'data:image/png;base64,abc'
    const tpl = projectToTemplate(project, { name: 'Settings Test' })
    expect(tpl.settings?.outputPath).toBeUndefined()
    expect(tpl.settings?.brandLogoDataUrl).toBeUndefined()
  })

  it('includes brandColors in settings so {brand:id} tokens keep resolving', () => {
    const project = makeProject()
    project.settings.brandColors = [
      { id: 'bc1', name: 'Primary', value: '#1ED760' },
      { id: 'bc2', name: 'Surface', value: '#14151F' },
    ]
    const tpl = projectToTemplate(project, { name: 'Brand Test' })
    expect(tpl.settings?.brandColors).toEqual(project.settings.brandColors)
    // Deep copy — mutating the template must not touch the project
    expect(tpl.settings?.brandColors?.[0]).not.toBe(project.settings.brandColors[0])
  })

  it('omits brandColors from settings when the project has none', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'No Brand Test' })
    expect(tpl.settings).not.toHaveProperty('brandColors')
  })

  it('assigns deterministic layer ids (l0, l1, …) for clean diffs', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'ID Test' })
    const ids = tpl.slideGroups[0].layers.map((l) => l.id)
    expect(ids[0]).toBe('l0')
    expect(ids[1]).toBe('l1')
  })

  it('excludes specified slide group ids when slideGroupIds option is given', () => {
    const project = makeProject()
    // Only export the first (and only) group
    const tpl = projectToTemplate(project, { name: 'Filtered', slideGroupIds: ['sg1'] })
    expect(tpl.slideGroups).toHaveLength(1)
  })

  it('sets createdAt to an ISO date string', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'Date Test' })
    expect(tpl.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

// ─── applyTemplate ────────────────────────────────────────────────────────────

describe('applyTemplate', () => {
  it('produces SlideGroups with fresh nanoid IDs different from template layer IDs', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'Apply Test' })
    const { slideGroups } = applyTemplate(tpl)

    expect(slideGroups).toHaveLength(1)
    // Group gets a fresh id
    expect(slideGroups[0].id).toBeDefined()
    expect(slideGroups[0].id).not.toBe('sg1')
  })

  it('all layer ids are regenerated (not the deterministic l0/l1 template ids)', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'New IDs Test' })
    const { slideGroups } = applyTemplate(tpl)

    const ids = slideGroups[0].layers.map((l) => l.id)
    for (const id of ids) {
      expect(id).not.toMatch(/^l\d+$/)
    }
  })

  it('preserves the layer count and types from the template', () => {
    const project = makeProject()
    const tpl = projectToTemplate(project, { name: 'Preserve Types' })
    const { slideGroups } = applyTemplate(tpl)

    const types = slideGroups[0].layers.map((l) => l.type)
    expect(types).toContain('background')
    expect(types).toContain('phone')
    expect(types).toContain('text')
    expect(slideGroups[0].layers).toHaveLength(3)
  })

  it('returns optional settings from the template', () => {
    const tpl = projectToTemplate(makeProject(), { name: 'Settings Test' })
    const { settings } = applyTemplate(tpl)
    expect(settings).toBeDefined()
    expect(settings?.defaultLocale).toBe('en')
  })
})

describe('extractInlineScreenshots', () => {
  const dataUrl = 'data:image/png;base64,cG5n'

  const groupsWith = (...layers: Layer[]): SlideGroup[] => [{
    ...makeProject().slideGroups[0],
    layers,
  }]

  const makePhone = (id: string, screenshotDataUrl?: string): PhoneLayer => ({
    id,
    name: id,
    type: 'phone',
    x: 0,
    y: 0,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    model: 'iphone-16-pro',
    scale: 1,
    screenshotDataUrl,
    screenshotFit: 'cover',
    screenshotOffsetX: 0,
    screenshotOffsetY: 0,
  })

  it('replaces a base screenshotDataUrl with a screenshotPath asset reference', () => {
    const result = extractInlineScreenshots('Nutrition Coach', groupsWith(makePhone('p1', dataUrl)))
    const phone = result.slideGroups[0].layers[0] as PhoneLayer

    expect(phone.screenshotDataUrl).toBeUndefined()
    expect(phone.screenshotPath).toBe('template-nutrition-coach-1.png')
    expect(result.assets).toEqual([{ filename: phone.screenshotPath, dataUrl }])
  })

  it('deduplicates identical screenshots across base layers and locale overrides', () => {
    const first = makePhone('p1', dataUrl)
    const second = makePhone('p2')
    second.localeContent = { es: { screenshotDataUrl: dataUrl } }

    const result = extractInlineScreenshots('Dedupe', groupsWith(first, second))
    const phones = result.slideGroups[0].layers as PhoneLayer[]
    expect(phones[0].screenshotPath).toBe(phones[1].localeContent?.es.screenshotPath)
    expect(result.assets).toHaveLength(1)
  })

  it('extracts locale override screenshots and detects jpeg extensions', () => {
    const phone = makePhone('p1')
    const jpeg = 'data:image/jpeg;base64,anBlZw=='
    phone.localeContent = { fr: { screenshotDataUrl: jpeg } }

    const result = extractInlineScreenshots('Photo Set', groupsWith(phone))
    const patch = (result.slideGroups[0].layers[0] as PhoneLayer).localeContent?.fr
    expect(patch?.screenshotDataUrl).toBeUndefined()
    expect(patch?.screenshotPath).toBe('template-photo-set-1.jpg')
    expect(result.assets[0]).toEqual({ filename: 'template-photo-set-1.jpg', dataUrl: jpeg })
  })

  it('leaves layers without inline screenshots untouched', () => {
    const phone = makePhone('p1')
    phone.screenshotPath = 'existing.png'
    const result = extractInlineScreenshots('Untouched', groupsWith(phone))

    expect(result.slideGroups[0].layers[0]).toEqual(phone)
    expect(result.assets).toEqual([])
  })

  it('recurses into group children', () => {
    const group: GroupLayer = {
      id: 'g1', name: 'Group', type: 'group', x: 0, y: 0, rotation: 0,
      opacity: 1, visible: true, locked: false, children: [makePhone('p1', dataUrl)],
    }
    const result = extractInlineScreenshots('Nested', groupsWith(group))
    const nested = (result.slideGroups[0].layers[0] as GroupLayer).children[0] as PhoneLayer

    expect(nested.screenshotPath).toBe('template-nested-1.png')
    expect(nested.screenshotDataUrl).toBeUndefined()
  })

  it('does not mutate the input groups', () => {
    const input = groupsWith(makePhone('p1', dataUrl))
    extractInlineScreenshots('Clone', input)

    expect((input[0].layers[0] as PhoneLayer).screenshotDataUrl).toBe(dataUrl)
    expect((input[0].layers[0] as PhoneLayer).screenshotPath).toBeUndefined()
  })
})

// ─── Built-in public/templates catalog ────────────────────────────────────────

describe('built-in public/templates catalog', () => {
  const publicDir = resolve(process.cwd(), 'public')
  const manifestPath = resolve(publicDir, 'templates/index.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    schemaVersion: number
    templates: TemplateManifestEntry[]
  }
  const validModels = new Set(PHONE_MODELS.map((m) => m.id))

  it('registers all three multi-device templates in public/templates/index.json', () => {
    expect(manifest.schemaVersion).toBe(1)
    const slugs = manifest.templates.map((entry) => entry.slug)
    expect(slugs).toContain('saas-desktop-mobile')
    expect(slugs).toContain('harmony-multi-device')
    expect(slugs).toContain('google-play-launch')
  })

  it('provides 4-locale metadata and valid lightweight WebP thumbnails on disk for every template', () => {
    expect(manifest.templates.length).toBeGreaterThanOrEqual(7)

    for (const entry of manifest.templates) {
      expect(entry.i18n?.zh?.name.trim()).toBeTruthy()
      expect(entry.i18n?.zh?.description.trim()).toBeTruthy()
      expect(entry.i18n?.zh?.category?.trim()).toBeTruthy()
      expect(entry.i18n?.ja?.name.trim()).toBeTruthy()
      expect(entry.i18n?.ja?.description.trim()).toBeTruthy()
      expect(entry.i18n?.ja?.category?.trim()).toBeTruthy()
      expect(entry.i18n?.ko?.name.trim()).toBeTruthy()
      expect(entry.i18n?.ko?.description.trim()).toBeTruthy()
      expect(entry.i18n?.ko?.category?.trim()).toBeTruthy()

      expect(entry.thumbnail).toBe(`/templates/thumbs/${entry.slug}.webp`)
      const thumbPath = resolve(publicDir, entry.thumbnail!.replace(/^\/+/, ''))
      expect(existsSync(thumbPath)).toBe(true)

      const bytes = readFileSync(thumbPath)
      expect(bytes.length).toBeGreaterThan(1_000)
      expect(bytes.length).toBeLessThan(80_000)
      expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF')
      expect(bytes.subarray(8, 12).toString('ascii')).toBe('WEBP')
    }
  })

  it('contains zero "Moklu Cloud" references across all built-in template JSON files', () => {
    for (const entry of manifest.templates) {
      const fullPath = resolve(publicDir, entry.file.replace(/^\/+/, ''))
      const rawJson = readFileSync(fullPath, 'utf8')
      expect(rawJson).not.toContain('Moklu Cloud')
    }
  })

  it('populates symmetric 4-locale slide localeContent with valid UTF-16 mark bounds on the 3 multi-device templates', () => {
    const multiDeviceSlugs = ['saas-desktop-mobile', 'harmony-multi-device', 'google-play-launch']
    const locales = ['en', 'zh', 'ja', 'ko'] as const

    for (const slug of multiDeviceSlugs) {
      const entry = manifest.templates.find((item) => item.slug === slug)
      expect(entry).toBeDefined()
      const fullPath = resolve(publicDir, entry!.file.replace(/^\/+/, ''))
      const validated = validateTemplateImport(parseBoundedImportJson(readFileSync(fullPath, 'utf8')))
      expect(validated.settings?.locales).toEqual(['en', 'zh', 'ja', 'ko'])

      for (const group of validated.slideGroups) {
        forEachLayerTree(group.layers, (layer) => {
          if (layer.type !== 'text') return
          for (const locale of locales) {
            const localized = layer.localeContent?.[locale]
            expect(localized?.text?.trim()).toBeTruthy()
            if (localized?.marks) {
              for (const mark of localized.marks) {
                expect(mark.start).toBeGreaterThanOrEqual(0)
                expect(mark.end).toBeGreaterThan(mark.start)
                expect(mark.end).toBeLessThanOrEqual(localized.text!.length)
              }
            }
          }
        })
      }
    }
  })

  it('resolves localized and fallback template manifest metadata via resolveTemplateManifestMeta', () => {
    const sample: TemplateManifestEntry = {
      slug: 'sample',
      name: 'Sample Kit',
      description: 'English description',
      category: 'Multi-Device',
      file: '/templates/sample.template.json',
      i18n: {
        zh: { name: '示例套件', description: '中文描述', category: '多设备全场景' },
        ja: { name: 'サンプルキット', description: '' },
      },
    }

    expect(resolveTemplateManifestMeta(sample, 'en')).toEqual({
      name: 'Sample Kit',
      description: 'English description',
      category: 'Multi-Device',
    })
    expect(resolveTemplateManifestMeta(sample, 'zh')).toEqual({
      name: '示例套件',
      description: '中文描述',
      category: '多设备全场景',
    })
    expect(resolveTemplateManifestMeta(sample, 'ja')).toEqual({
      name: 'サンプルキット',
      description: 'English description',
      category: 'Multi-Device',
    })
    expect(resolveTemplateManifestMeta(sample, 'ko')).toEqual({
      name: 'Sample Kit',
      description: 'English description',
      category: 'Multi-Device',
    })
  })

  it('validates every listed .template.json file on disk through validateTemplateImport and applyTemplate', () => {
    expect(manifest.templates.length).toBeGreaterThanOrEqual(7)

    for (const entry of manifest.templates) {
      const relativeFile = entry.file.replace(/^\/+/, '')
      const fullPath = resolve(publicDir, relativeFile)
      const rawJson = readFileSync(fullPath, 'utf8')
      expect(rawJson).not.toContain('data:image')

      const parsed = parseBoundedImportJson(rawJson)
      const validated = validateTemplateImport(parsed)
      expect(isTemplate(validated)).toBe(true)
      expect(validated.name).toBe(entry.name)

      const totalSlides = validated.slideGroups.reduce((sum, g) => sum + g.numSlides, 0)
      if (entry.slides !== undefined) {
        expect(totalSlides).toBe(entry.slides)
      }
      if (entry.previewSize !== undefined) {
        const first = validated.slideGroups[0]
        expect(`${first.slideWidth}×${first.slideHeight}`).toBe(entry.previewSize)
      }

      const brandColorIds = new Set((validated.settings?.brandColors ?? []).map((c) => c.id))
      const applied = applyTemplate(validated)
      expect(applied.slideGroups).toHaveLength(validated.slideGroups.length)

      for (const group of applied.slideGroups) {
        expect(group.id).toBeTruthy()
        forEachLayerTree(group.layers, (layer) => {
          expect(layer.id).toBeTruthy()
          if (layer.type === 'phone') {
            expect(validModels.has(layer.model)).toBe(true)
            const svg = getMockupSvg(layer.model, {
              orientation: layer.deviceOrientation,
              showCameraCutout: layer.showCameraCutout,
              frameFinish: layer.frameFinish,
              browserChrome: layer.browserChrome,
            })
            expect(svg).toContain('<svg')
          }
          if (layer.type === 'text' && layer.marks) {
            for (const mark of layer.marks) {
              expect(mark.start).toBeGreaterThanOrEqual(0)
              expect(mark.end).toBeGreaterThan(mark.start)
              expect(mark.end).toBeLessThanOrEqual(layer.text.length)
              if (typeof mark.fill === 'string') {
                const token = parseBrandToken(mark.fill)
                if (token) expect(brandColorIds.has(token)).toBe(true)
              }
            }
          }
          if ('fill' in layer && typeof layer.fill === 'string') {
            const token = parseBrandToken(layer.fill)
            if (token) expect(brandColorIds.has(token)).toBe(true)
          }
          if (layer.type === 'brand') {
            const token = parseBrandToken(layer.nameColor)
            if (token) expect(brandColorIds.has(token)).toBe(true)
          }
        })
      }

      // Single-slide first groups must also apply cleanly via both layout & appearance modes.
      if (validated.slideGroups[0].numSlides === 1) {
        const destination = makeProject().slideGroups[0]
        const layoutApplied = applyTemplateToCanvas(validated, destination)
        expect(layoutApplied.layers.length).toBeGreaterThan(0)
        const styleApplied = applyTemplateAppearance(validated, destination)
        expect(styleApplied.layers).toHaveLength(destination.layers.length)
      }
    }
  })
})
