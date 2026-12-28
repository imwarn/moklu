/**
 * [INPUT]: depends on WorkspaceLocale from @/workspace/types; dynamically imports ./en, ./zh, ./ja, ./ko on demand (with automatic eager preload in SSR, Node, and Vitest)
 * [OUTPUT]: exports BeadBlueprintLabelsShape, BeadPatternStrings, hasBeadPatternLocale, preloadBeadPatternLocale, preloadAllBeadPatternLocales, and getBeadPatternStrings
 * [POS]: lazy-loaded 4-locale UI dictionary registry for the Fuse-Bead Pattern Generator in src/workspace/extended/locales/beadPattern
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { WorkspaceLocale } from '@/workspace/types'

export interface BeadBlueprintLabelsShape {
  sheetTitle: string
  boardSheetTitle: (panel: string) => string
  colsByRows: string
  totalBeads: string
  colorsUsed: string
  legendTitle: string
  boardDivisionHint: (bx: number, by: number, size: number) => string
  singleBoardHint: string
  sliceRangeHint: (r1: number, r2: number, c1: number, c2: number) => string
  emptyPegHint: (count: number) => string
  legendMetaHint: string
  emptyBoardText: string
  footerHint: (brandLabel: string) => string
  footerBoard: (panel: string, idx: number, total: number) => string
  footerFull: (cols: number, rows: number) => string
}

export interface BeadPatternStrings {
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
  draftSaved: string
  clearDraft: string

  settingsHeading: string
  settingsSummaryMobile: string
  brandLabel: string
  boardSpecLabel: string
  boardMiniLabel: string
  boardMidiLabel: string
  boardCustomLabel: string
  boardCustomInputLabel: string
  boardCellsUnit: string
  gridLongEdgeLabel: string
  gridPresetLabel: (mult: number, cells: number) => string
  gridCustomInputLabel: string
  samplingModeLabel: string
  samplingIllustration: string
  samplingPhoto: string
  samplingPixel: string
  maxColorsLabel: string
  maxColorsUnit: string
  framingLabel: string
  rotate90: string
  rotationBadge: (deg: number) => string
  aspectLabel: string
  aspectOriginal: string
  aspectSquare: string
  cropOffsetLabel: string
  keepAlphaLabel: string

  bgRemovalLabel: string
  bgModeNone: string
  bgModeFloodFill: string
  bgModeAiPortrait: string
  floodToleranceLabel: string
  aiCutoutRun: string
  aiCutoutActive: string
  aiCutoutOff: string
  aiCutoutClear: string
  aiStageDownloading: (pct: number) => string
  aiStageInferring: string
  aiStageRefining: string
  aiError: string
  aiPrivacyNote: string

  viewTablistLabel: string
  viewOriginal: string
  viewPreview3d: string
  viewBlueprint: string
  boardScopeLabel: string
  boardScopeAll: string
  boardScopeBoard: (panel: string) => string

  editToolbarLabel: string
  toolInspect: string
  toolBrush: string
  toolEraser: string
  toolEyedropper: string
  undo: string
  redo: string
  brushColorLabel: string
  brushPickerTitle: string
  brushPickerSearch: string
  brushPickerEmpty: string

  zoomOut: string
  zoomIn: string
  zoomFit: string
  canvasRegionLabel: string
  cellReadoutEmpty: string
  cellReadoutIdle: string
  cellCoords: (row: number, col: number) => string
  cellEmptyPeg: string
  keyboardHint: string
  computingLabel: string
  jumpHint: string

  bomHeading: string
  statBoards: string
  statColors: string
  statTotalBeads: string
  statEmptyPegs: string
  prepProgressLabel: (prepared: number, total: number) => string
  resetChecks: string
  highlightBanner: (code: string) => string
  clearHighlight: string
  excludedBarLabel: (count: number) => string
  restoreColorAria: (code: string) => string
  restoreAllExcluded: string
  swapColorAria: (code: string) => string
  excludeColorAria: (code: string) => string
  swapShort: string
  excludeShort: string
  preparedAria: (code: string) => string
  beadsCount: (count: number) => string
  mergeRareColors: (count: number) => string
  emptyBomText: string

  swapModalTitle: (code: string) => string
  swapModalDesc: string
  swapModalSearchLabel: string
  swapModalSearchPlaceholder: string
  swapModalInPattern: string
  swapModalAllPalette: string
  swapModalCancel: string
  swapModalClose: string
  swapModalNoMatches: string

  exportsHeading: string
  downloadBlueprintPng: string
  downloadPreviewPng: string
  downloadPdfA4: string
  downloadBomCsv: string
  printPerBoard: string
  openInStudio: string
  moreExports: string
  exportingLabel: string
  exportError: string
  printSheetMeta: (brand: string, cols: number, rows: number, totalBeads: number) => string

  csvHeaders: [string, string, string, string, string]
  blueprint: BeadBlueprintLabelsShape
}

const ALL_LOCALES: readonly WorkspaceLocale[] = ['en', 'zh', 'ja', 'ko']

const localeRegistry = new Map<WorkspaceLocale, BeadPatternStrings>()
const pendingLoads = new Map<WorkspaceLocale, Promise<BeadPatternStrings>>()

function importBeadPatternLocale(locale: WorkspaceLocale): Promise<BeadPatternStrings> {
  switch (locale) {
    case 'zh':
      return import('./zh').then((m) => m.BEAD_PATTERN_ZH)
    case 'ja':
      return import('./ja').then((m) => m.BEAD_PATTERN_JA)
    case 'ko':
      return import('./ko').then((m) => m.BEAD_PATTERN_KO)
    case 'en':
    default:
      return import('./en').then((m) => m.BEAD_PATTERN_EN)
  }
}

export function hasBeadPatternLocale(locale: WorkspaceLocale): boolean {
  return localeRegistry.has(locale)
}

export function preloadBeadPatternLocale(locale: WorkspaceLocale): Promise<BeadPatternStrings> {
  const cached = localeRegistry.get(locale)
  if (cached) return Promise.resolve(cached)

  const pending = pendingLoads.get(locale)
  if (pending) return pending

  const promise = importBeadPatternLocale(locale)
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

export async function preloadAllBeadPatternLocales(): Promise<void> {
  await Promise.all(ALL_LOCALES.map((locale) => preloadBeadPatternLocale(locale)))
}

// Eagerly load in SSR, Node, and Vitest; Rolldown dead-code-eliminates this branch in client builds.
if (typeof import.meta.env === 'undefined' || import.meta.env.SSR || import.meta.env.MODE === 'test') {
  await preloadAllBeadPatternLocales()
}

export function getBeadPatternStrings(locale: WorkspaceLocale): BeadPatternStrings | null {
  return (
    localeRegistry.get(locale) ??
    localeRegistry.get('en') ??
    localeRegistry.values().next().value ??
    null
  )
}
