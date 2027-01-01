/**
 * [INPUT]: depends on WorkspaceLocale from @/workspace/types; dynamically imports ./en, ./zh, ./ja, ./ko on demand (with automatic eager preload in SSR, Node, and Vitest)
 * [OUTPUT]: exports MagicEraserStrings, hasMagicEraserLocale, preloadMagicEraserLocale, preloadAllMagicEraserLocales, and getMagicEraserStrings
 * [POS]: lazy-loaded 4-locale UI dictionary registry for the standalone Magic Eraser extended tool in src/workspace/extended/locales/magicEraser
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { WorkspaceLocale } from '@/workspace/types'

export interface MagicEraserStrings {
  toolTitle: string
  privacyBadge: string
  uploadImage: string
  restoreSample: string
  sampleActiveBadge: string
  dropTitle: string
  dropHint: string
  dropOverlayTitle: string
  dropOverlayHint: string
  heicDecoding: string
  invalidFileError: string
  decodeError: string

  toolbarLabel: string
  modeBrush: string
  modeRect: string
  brushSizeLabel: string
  undo: string
  redo: string
  clearAll: string
  compareHold: string
  comparingOriginalBadge: string

  canvasAriaLabel: string
  strokesCount: (count: number) => string
  emptyCanvasHint: string
  shortcutsHint: string
  roiLosslessTitle: string
  roiLosslessDesc: string

  exportFormatLabel: string
  qualityLabel: string
  downloadBtn: string
  downloadingBtn: string
  copyBtn: string
  copiedBtn: string
  copyError: string
  exportError: string
  exportTrustNote: string
  openInStudio: string
}

const ALL_LOCALES: readonly WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

const localeRegistry = new Map<WorkspaceLocale, MagicEraserStrings>()
const pendingLoads = new Map<WorkspaceLocale, Promise<MagicEraserStrings>>()

function importMagicEraserLocale(locale: WorkspaceLocale): Promise<MagicEraserStrings> {
  switch (locale) {
    case 'zh':
      return import('./zh').then((m) => m.MAGIC_ERASER_ZH)
    case 'ja':
      return import('./ja').then((m) => m.MAGIC_ERASER_JA)
    case 'ko':
      return import('./ko').then((m) => m.MAGIC_ERASER_KO)
    case 'en':
    default:
      return import('./en').then((m) => m.MAGIC_ERASER_EN)
  }
}

export function hasMagicEraserLocale(locale: WorkspaceLocale): boolean {
  return localeRegistry.has(locale)
}

export function preloadMagicEraserLocale(locale: WorkspaceLocale): Promise<MagicEraserStrings> {
  const cached = localeRegistry.get(locale)
  if (cached) return Promise.resolve(cached)

  const pending = pendingLoads.get(locale)
  if (pending) return pending

  const promise = importMagicEraserLocale(locale)
    .then((strings) => {
      localeRegistry.set(locale, strings)
      return strings
    })
    .finally(() => {
      pendingLoads.delete(locale)
    })

  pendingLoads.set(locale, promise)
  return promise
}

export async function preloadAllMagicEraserLocales(): Promise<void> {
  await Promise.all(ALL_LOCALES.map((locale) => preloadMagicEraserLocale(locale)))
}

// Eagerly load in SSR, Node, and Vitest; Rolldown dead-code-eliminates this branch in client builds.
if (typeof import.meta.env === 'undefined' || import.meta.env.SSR || import.meta.env.MODE === 'test') {
  await preloadAllMagicEraserLocales()
}

export function getMagicEraserStrings(locale: WorkspaceLocale): MagicEraserStrings | null {
  return (
    localeRegistry.get(locale) ??
    localeRegistry.get('en') ??
    localeRegistry.values().next().value ??
    null
  )
}
