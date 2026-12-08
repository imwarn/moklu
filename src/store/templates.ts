/**
 * [INPUT]: depends on zustand, Template type from @/types, and parseBoundedImportJson/validateTemplateImport from @/utils/importValidation
 * [OUTPUT]: exports TemplateLocalizedMeta, TemplateManifestEntry, resolveTemplateManifestMeta, toAbsolute URL helper, and useTemplatesStore Zustand store
 * [POS]: built-in template catalog loader in src/store/; fetches public/templates/index.json, resolves 4-locale metadata, and validates individual template JSON payloads on demand
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { create } from 'zustand'
import type { Template } from '@/types'
import { parseBoundedImportJson, validateTemplateImport } from '@/utils/importValidation'

export interface TemplateLocalizedMeta {
  name: string
  description: string
  category?: string
}

export interface TemplateManifestEntry {
  slug: string
  name: string
  description: string
  category?: string
  thumbnail?: string   // path relative to BASE_URL e.g. /templates/thumbs/slug.webp
  file: string         // path relative to BASE_URL e.g. /templates/slug.template.json
  slides?: number      // total slide count across all slide groups
  previewSize?: string // e.g. "1290×2796" — first slide group dimensions
  i18n?: Partial<Record<'en' | 'zh' | 'ja' | 'ko', TemplateLocalizedMeta>>
}

export function resolveTemplateManifestMeta(
  entry: TemplateManifestEntry,
  locale: 'en' | 'zh' | 'ja' | 'ko',
): { name: string; description: string; category?: string } {
  const loc = entry.i18n?.[locale]
  return {
    name: loc?.name || entry.name,
    description: loc?.description || entry.description,
    category: loc?.category || entry.category,
  }
}

interface TemplatesState {
  manifest: TemplateManifestEntry[]
  loading: boolean
  error: string | null
  loadManifest: () => Promise<void>
  fetchTemplate: (entry: TemplateManifestEntry) => Promise<Template>
}

export function toAbsolute(path: string): string {
  const base = (import.meta.env.BASE_URL ?? '/') as string
  const b = base.endsWith('/') ? base : `${base}/`
  const p = path.startsWith('/') ? path.slice(1) : path
  return `${b}${p}`
}

export const useTemplatesStore = create<TemplatesState>((set, get) => ({
  manifest: [],
  loading: false,
  error: null,

  loadManifest: async () => {
    if (get().manifest.length > 0 || get().loading) return
    set({ loading: true, error: null })
    try {
      const res = await fetch(toAbsolute('templates/index.json'))
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as { templates?: TemplateManifestEntry[] }
      set({ manifest: data.templates ?? [], loading: false })
    } catch (e) {
      set({ error: String(e), loading: false })
    }
  },

  fetchTemplate: async (entry) => {
    const res = await fetch(toAbsolute(entry.file))
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return validateTemplateImport(parseBoundedImportJson(await res.text()))
  },
}))
