/**
 * [INPUT]: depends on ExtendedToolId and ExtendedRouteSlug types from ./types.ts
 * [OUTPUT]: exports ExtendedToolCategory, ExtendedToolBadgeType, ExtendedToolSlug, ExtendedToolRegistryEntry, EXTENDED_TOOLS, EXTENDED_TOOL_SLUGS, isExtendedToolId, getExtendedToolById, and getExtendedToolBySlug
 * [POS]: declarative Extended Tool Registry within src/seo, registering secondary and creative tools for /tools/, Header More dropdown, and ExtendedToolShell without expanding the Tier-1 QuickWorkspace 8-tab bar
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedRouteSlug, ExtendedToolId } from './types.ts'

export type ExtendedToolCategory = 'creative' | 'utility'

export type ExtendedToolBadgeType = 'new' | 'local' | 'craft'

export type ExtendedToolSlug = Exclude<ExtendedRouteSlug, 'tools'>

export interface ExtendedToolRegistryEntry {
  id: ExtendedToolId
  slug: ExtendedToolSlug
  category: ExtendedToolCategory
  featured: boolean
  badgeType: ExtendedToolBadgeType
  tags: readonly string[]
}

export const EXTENDED_TOOLS: readonly ExtendedToolRegistryEntry[] = [
  {
    id: 'magic-eraser',
    slug: 'magic-eraser',
    category: 'utility',
    featured: true,
    badgeType: 'new',
    tags: ['0MB Pull-Push', 'LaMa ONNX', 'WebGPU / WASM', 'ROI Lossless'],
  },
  {
    id: 'film-darkroom',
    slug: 'film-photo-editor',
    category: 'creative',
    featured: true,
    badgeType: 'new',
    tags: ['Linear Film', 'Red Halation', '0MB / AI Bokeh', 'EXIF Frame'],
  },
  {
    id: 'bead-pattern',
    slug: 'perler-bead-pattern-generator',
    category: 'creative',
    featured: true,
    badgeType: 'new',
    tags: ['MARD 221', 'Perler', 'Hama', 'Artkal'],
  },
] as const

export const EXTENDED_TOOL_SLUGS: readonly ExtendedToolSlug[] = EXTENDED_TOOLS.map(
  (entry) => entry.slug,
)

const EXTENDED_TOOL_BY_ID = new Map<ExtendedToolId, ExtendedToolRegistryEntry>(
  EXTENDED_TOOLS.map((entry) => [entry.id, entry]),
)

const EXTENDED_TOOL_BY_SLUG = new Map<string, ExtendedToolRegistryEntry>(
  EXTENDED_TOOLS.map((entry) => [entry.slug, entry]),
)

export function isExtendedToolId(value: string): value is ExtendedToolId {
  return EXTENDED_TOOL_BY_ID.has(value as ExtendedToolId)
}

export function getExtendedToolById(id: ExtendedToolId): ExtendedToolRegistryEntry | undefined {
  return EXTENDED_TOOL_BY_ID.get(id)
}

export function getExtendedToolBySlug(slug: string): ExtendedToolRegistryEntry | undefined {
  return EXTENDED_TOOL_BY_SLUG.get(slug)
}
