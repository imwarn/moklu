/**
 * [INPUT]: depends on WorkspaceLocale from @/workspace/types and FilmFramePaper/FilmFrameStyle/FilmStockId from @/tools/filmDarkroomEngine; dynamically imports ./en, ./zh, ./ja, ./ko on demand (with automatic eager preload in SSR, Node, and Vitest)
 * [OUTPUT]: exports FilmDarkroomStrings, hasFilmDarkroomLocale, preloadFilmDarkroomLocale, preloadAllFilmDarkroomLocales, and getFilmDarkroomStrings
 * [POS]: lazy-loaded 4-locale UI dictionary registry for the standalone Film & Bokeh Darkroom extended tool in src/workspace/extended/locales/filmDarkroom
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type {
  FilmFramePaper,
  FilmFrameStyle,
  FilmStockId,
} from '@/tools/filmDarkroomEngine'
import type { WorkspaceLocale } from '@/workspace/types'

export interface FilmDarkroomStrings {
  toolTitle: string
  privacyBadge: string
  uploadImage: string
  restoreSample: string
  sampleActiveBadge: string
  dropOverlayTitle: string
  dropOverlayHint: string
  heicDecoding: string
  invalidFileError: string
  decodeError: string

  compareHold: string
  comparingOriginalBadge: string
  resetParams: string
  showDepthMap: string
  hideDepthMap: string
  depthOverlayBadge: string
  canvasAriaLabel: string
  focusTapHint: string
  exifDetectedBadge: string

  tabFilm: string
  tabBokeh: string
  tabFrame: string

  filmStockHeading: string
  stocks: Record<FilmStockId, { name: string; subtitle: string }>
  filmStrengthLabel: string
  exposureLabel: string
  warmthLabel: string
  halationLabel: string
  grainLabel: string
  vignetteLabel: string

  bokehModeLabel: string
  bokehOff: string
  bokehRadial: string
  bokehTiltShift: string
  bokehAiDepth: string
  bokehAmountLabel: string
  focusRangeLabel: string
  tiltAngleLabel: string
  aiCardTitle: string
  aiCardBadgeZero: string
  aiCardBadgeCached: string
  aiCardDesc: string
  aiDownloadBtn: string
  aiEnableCachedBtn: string
  aiDownloadingLabel: string
  aiCancelBtn: string
  aiClearCacheBtn: string
  aiUnavailableHint: string

  frameStyleLabel: string
  frameStyles: Record<FilmFrameStyle, string>
  framePaperLabel: string
  framePapers: Record<FilmFramePaper, string>
  cameraTitleLabel: string
  specsLineLabel: string
  dateStampLabel: string
  showDateToggle: string
  frameGpsSafeHint: string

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

const localeRegistry = new Map<WorkspaceLocale, FilmDarkroomStrings>()
const pendingLoads = new Map<WorkspaceLocale, Promise<FilmDarkroomStrings>>()

function importFilmDarkroomLocale(locale: WorkspaceLocale): Promise<FilmDarkroomStrings> {
  switch (locale) {
    case 'zh':
      return import('./zh').then((m) => m.FILM_DARKROOM_ZH)
    case 'ja':
      return import('./ja').then((m) => m.FILM_DARKROOM_JA)
    case 'ko':
      return import('./ko').then((m) => m.FILM_DARKROOM_KO)
    case 'en':
    default:
      return import('./en').then((m) => m.FILM_DARKROOM_EN)
  }
}

export function hasFilmDarkroomLocale(locale: WorkspaceLocale): boolean {
  return localeRegistry.has(locale)
}

export function preloadFilmDarkroomLocale(
  locale: WorkspaceLocale,
): Promise<FilmDarkroomStrings> {
  const cached = localeRegistry.get(locale)
  if (cached) return Promise.resolve(cached)

  const pending = pendingLoads.get(locale)
  if (pending) return pending

  const promise = importFilmDarkroomLocale(locale)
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

export async function preloadAllFilmDarkroomLocales(): Promise<void> {
  await Promise.all(ALL_LOCALES.map((locale) => preloadFilmDarkroomLocale(locale)))
}

// Eagerly load in SSR, Node, and Vitest; Rolldown dead-code-eliminates this branch in client builds.
if (typeof import.meta.env === 'undefined' || import.meta.env.SSR || import.meta.env.MODE === 'test') {
  await preloadAllFilmDarkroomLocales()
}

export function getFilmDarkroomStrings(locale: WorkspaceLocale): FilmDarkroomStrings | null {
  return (
    localeRegistry.get(locale) ??
    localeRegistry.get('en') ??
    localeRegistry.values().next().value ??
    null
  )
}
