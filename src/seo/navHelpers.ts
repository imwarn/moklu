/**
 * [INPUT]: depends on MouseEvent from react; depends on InfoPageSlug, ResolvedRoute, RouteSlug, and ToolId from ./types.ts
 * [OUTPUT]: exports isModifiedClick, handleSpaLinkClick, isToolNavActive, isMoreNavActive, isLgOverflowNavActive, NAV_TOOL_ORDER, DESKTOP_LG_INLINE_NAV_COUNT, DESKTOP_LG_OVERFLOW_TOOLS, FOOTER_LINK_GROUPS, and INFO_ROUTE_SLUGS
 * [POS]: shared navigation event, active-state, responsive overflow, and grouping helper within src/seo, preventing duplicated link-handling logic across SiteHeader, SeoLandingSections, and SiteFooter
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { MouseEvent } from 'react'
import type { InfoPageSlug, ResolvedRoute, RouteSlug, ToolId } from './types.ts'

export const NAV_TOOL_ORDER: readonly ToolId[] = [
  'mockup',
  'merge',
  'split',
  'compress',
  'resize',
  'annotate',
  'id-photo',
  'id-card',
] as const

/** Number of Tier-1 tool pills shown inline in the desktop header at lg (1024px-1279px); remaining tools fold into More. */
export const DESKTOP_LG_INLINE_NAV_COUNT = 6

export const DESKTOP_LG_OVERFLOW_TOOLS: readonly ToolId[] = NAV_TOOL_ORDER.slice(
  DESKTOP_LG_INLINE_NAV_COUNT,
)

export const INFO_ROUTE_SLUGS: readonly InfoPageSlug[] = ['about', 'privacy', 'terms'] as const

export const FOOTER_LINK_GROUPS: {
  mockups: readonly RouteSlug[]
  mergeSplit: readonly RouteSlug[]
  optimizeResize: readonly RouteSlug[]
  documentsStudio: readonly RouteSlug[]
} = {
  mockups: [
    'browser-mockup',
    'macbook-mockup',
    'iphone-mockup',
    'ipad-mockup',
    'watch-mockup',
    'device-mockup',
    'app-store-screenshots',
    'android-store-screenshots',
    'redact-screenshot',
  ],
  mergeSplit: [
    'merge-images',
    'combine-photos-side-by-side',
    'stitch-images-vertically',
    'stitch-screenshots',
    'photo-collage-grid',
    'merge-photos-to-pdf',
    'carousel-splitter',
    'image-grid-splitter',
  ],
  optimizeResize: [
    'compress-image',
    'compress-image-to-50kb',
    'compress-image-to-100kb',
    'compress-image-to-200kb',
    'heic-to-jpg',
    'remove-exif',
    'convert-image-format',
    'png-to-webp',
    'resize-image',
    'discord-emoji-resizer',
    'crop-image',
    'add-border-to-photo',
  ],
  documentsStudio: [
    'annotate-image',
    'draw-on-image',
    'passport-photo-maker',
    'ds-160-photo-tool',
    'dv-lottery-photo-tool',
    'id-photo-background-changer',
    'id-photo-print-sheet',
    'id-card-watermark',
    'magic-eraser',
    'film-photo-editor',
    'perler-bead-pattern-generator',
    'tools',
    'studio',
    '',
  ],
}

export function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
}

export function handleSpaLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  href: string,
  onNavigate?: (path: string) => void,
): void {
  if (!onNavigate || isModifiedClick(event)) return
  event.preventDefault()
  onNavigate(href)
}

export function isToolNavActive(
  route: Pick<ResolvedRoute, 'isStudio' | 'slug' | 'tool'> & {
    isInfoPage?: boolean
    isToolsDirectory?: boolean
    extendedToolId?: string
  },
  toolId: ToolId,
): boolean {
  return (
    route.slug !== '' &&
    !route.isStudio &&
    !route.isInfoPage &&
    !route.isToolsDirectory &&
    !route.extendedToolId &&
    route.tool === toolId
  )
}

export function isMoreNavActive(
  route: Pick<ResolvedRoute, 'isToolsDirectory' | 'extendedToolId'>,
): boolean {
  return Boolean(route.isToolsDirectory || route.extendedToolId)
}

export function isLgOverflowNavActive(
  route: Pick<
    ResolvedRoute,
    'isStudio' | 'slug' | 'tool' | 'isInfoPage' | 'isToolsDirectory' | 'extendedToolId'
  >,
): boolean {
  return DESKTOP_LG_OVERFLOW_TOOLS.some((toolId) => isToolNavActive(route, toolId))
}
