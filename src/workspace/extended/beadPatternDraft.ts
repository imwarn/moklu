/**
 * [INPUT]: depends on browser IndexedDB and localStorage (gracefully degrades in SSR, Node, or quota-restricted environments)
 * [OUTPUT]: exports BEAD_DRAFT_DB_NAME, BEAD_DRAFT_STORE_NAME, BEAD_DRAFT_KEY, BEAD_DRAFT_SCHEMA_VERSION, BeadPatternDraftSettings, BeadPatternDraftRecord, isBeadDraftSupported, loadBeadPatternDraft, saveBeadPatternDraft, clearBeadPatternDraft, resetBeadDraftDbCache, buildPrepChecklistKey, loadPrepChecklist, savePrepChecklist, and clearPrepChecklist
 * [POS]: SSR-safe, quota-safe IndexedDB draft persistence and localStorage per-scope BOM checklist persistence for the Fuse-Bead Pattern Generator in src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export const BEAD_DRAFT_DB_NAME = 'moklu-bead-pattern-drafts'
export const BEAD_DRAFT_STORE_NAME = 'drafts'
export const BEAD_DRAFT_KEY = 'active-bead-pattern'
export const BEAD_DRAFT_SCHEMA_VERSION = 1

const PREP_STORAGE_PREFIX = 'moklu:bead-prep:v1:'

export interface BeadPatternDraftSettings {
  brand: 'mard' | 'perler' | 'hama' | 'artkal'
  longEdge: number
  boardSize: number
  customBoardSize: boolean
  style: 'illustration' | 'photo' | 'pixel'
  maxColors: number
  keepAlpha: boolean
  rotation: 0 | 1 | 2 | 3
  aspect: 'original' | 'square'
  cropOffset: number
  excludedCodes: string[]
  removeBgMode: 'none' | 'flood-fill' | 'ai-portrait'
  floodFillTolerance: number
}

export interface BeadPatternDraftRecord {
  version: typeof BEAD_DRAFT_SCHEMA_VERSION
  updatedAt: number
  /** User-uploaded source image data URL (null when using the built-in sample mascot). */
  sourceDataUrl: string | null
  sourceName: string
  settings: BeadPatternDraftSettings
  /** Optional manual pixel-edit grid snapshot when user painted/erased/swapped cells. */
  manualGrid: string[][] | null
}

let cachedDbPromise: Promise<IDBDatabase> | null = null

export function isBeadDraftSupported(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null && typeof indexedDB.open === 'function'
  } catch {
    return false
  }
}

export function resetBeadDraftDbCache(): void {
  cachedDbPromise = null
}

function txError(tx: IDBTransaction, fallback: string): Error {
  return tx.error ?? new Error(fallback)
}

function openBeadDraftDb(): Promise<IDBDatabase> {
  if (!isBeadDraftSupported()) {
    return Promise.reject(new Error('IndexedDB unavailable'))
  }
  if (cachedDbPromise) return cachedDbPromise

  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let settled = false
    const fail = (err: unknown) => {
      if (settled) return
      settled = true
      cachedDbPromise = null
      reject(err instanceof Error ? err : new Error(String(err)))
    }
    try {
      const req = indexedDB.open(BEAD_DRAFT_DB_NAME, BEAD_DRAFT_SCHEMA_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(BEAD_DRAFT_STORE_NAME)) {
          db.createObjectStore(BEAD_DRAFT_STORE_NAME)
        }
      }
      req.onsuccess = () => {
        if (settled) return
        settled = true
        const db = req.result
        db.onversionchange = () => {
          cachedDbPromise = null
          try {
            db.close()
          } catch {
            // ignore close error
          }
        }
        db.onclose = () => {
          cachedDbPromise = null
        }
        resolve(db)
      }
      req.onerror = () => fail(req.error ?? new Error('Failed to open bead draft DB'))
      req.onblocked = () => fail(new Error('Bead draft DB blocked'))
    } catch (err) {
      fail(err)
    }
  })

  return cachedDbPromise
}

function isValidBrand(v: unknown): v is BeadPatternDraftSettings['brand'] {
  return v === 'mard' || v === 'perler' || v === 'hama' || v === 'artkal'
}

function isValidStyle(v: unknown): v is BeadPatternDraftSettings['style'] {
  return v === 'illustration' || v === 'photo' || v === 'pixel'
}

function isValidRotation(v: unknown): v is BeadPatternDraftSettings['rotation'] {
  return v === 0 || v === 1 || v === 2 || v === 3
}

function isValidAspect(v: unknown): v is BeadPatternDraftSettings['aspect'] {
  return v === 'original' || v === 'square'
}

function isValidBgMode(v: unknown): v is BeadPatternDraftSettings['removeBgMode'] {
  return v === 'none' || v === 'flood-fill' || v === 'ai-portrait'
}

function isValidManualGrid(v: unknown): v is string[][] {
  if (!Array.isArray(v) || v.length === 0 || v.length > 256) return false
  const cols = Array.isArray(v[0]) ? v[0].length : 0
  if (cols === 0 || cols > 256) return false
  for (const row of v) {
    if (!Array.isArray(row) || row.length !== cols) return false
    for (const cell of row) {
      if (typeof cell !== 'string') return false
    }
  }
  return true
}

function sanitizeDraftRecord(raw: unknown): BeadPatternDraftRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (r.version !== BEAD_DRAFT_SCHEMA_VERSION) return null
  if (!r.settings || typeof r.settings !== 'object') return null
  const s = r.settings as Record<string, unknown>

  if (
    !isValidBrand(s.brand) ||
    !isValidStyle(s.style) ||
    !isValidRotation(s.rotation) ||
    !isValidAspect(s.aspect) ||
    !isValidBgMode(s.removeBgMode)
  ) {
    return null
  }

  const longEdge = typeof s.longEdge === 'number' && Number.isFinite(s.longEdge)
    ? Math.max(16, Math.min(208, Math.round(s.longEdge)))
    : 52
  const boardSize = typeof s.boardSize === 'number' && Number.isFinite(s.boardSize)
    ? Math.max(10, Math.min(64, Math.round(s.boardSize)))
    : 52
  const maxColors = typeof s.maxColors === 'number' && Number.isFinite(s.maxColors)
    ? Math.max(2, Math.min(64, Math.round(s.maxColors)))
    : 24
  const cropOffset = typeof s.cropOffset === 'number' && Number.isFinite(s.cropOffset)
    ? Math.max(0, Math.min(100, Math.round(s.cropOffset)))
    : 50
  const floodFillTolerance = typeof s.floodFillTolerance === 'number' && Number.isFinite(s.floodFillTolerance)
    ? Math.max(0, Math.min(100, Math.round(s.floodFillTolerance)))
    : 24

  const excludedCodes = Array.isArray(s.excludedCodes)
    ? s.excludedCodes.filter((c): c is string => typeof c === 'string' && c.length > 0).slice(0, 256)
    : []

  const sourceDataUrl =
    typeof r.sourceDataUrl === 'string' && r.sourceDataUrl.startsWith('data:image/')
      ? r.sourceDataUrl
      : null
  const sourceName = typeof r.sourceName === 'string' && r.sourceName.trim() ? r.sourceName.trim().slice(0, 120) : 'pattern'
  const manualGrid = isValidManualGrid(r.manualGrid) ? r.manualGrid : null
  const updatedAt = typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : Date.now()

  return {
    version: BEAD_DRAFT_SCHEMA_VERSION,
    updatedAt,
    sourceDataUrl,
    sourceName,
    settings: {
      brand: s.brand,
      longEdge,
      boardSize,
      customBoardSize: Boolean(s.customBoardSize),
      style: s.style,
      maxColors,
      keepAlpha: s.keepAlpha !== false,
      rotation: s.rotation,
      aspect: s.aspect,
      cropOffset,
      excludedCodes,
      removeBgMode: s.removeBgMode,
      floodFillTolerance,
    },
    manualGrid,
  }
}

export async function loadBeadPatternDraft(): Promise<BeadPatternDraftRecord | null> {
  if (!isBeadDraftSupported()) return null
  try {
    const db = await openBeadDraftDb()
    const raw = await new Promise<unknown>((resolve, reject) => {
      let settled = false
      const done = (v: unknown) => {
        if (settled) return
        settled = true
        resolve(v)
      }
      const fail = (err: Error) => {
        if (settled) return
        settled = true
        reject(err)
      }
      const tx = db.transaction(BEAD_DRAFT_STORE_NAME, 'readonly')
      const req = tx.objectStore(BEAD_DRAFT_STORE_NAME).get(BEAD_DRAFT_KEY)
      req.onsuccess = () => done(req.result)
      req.onerror = () => fail(req.error ?? new Error('Failed to read bead draft'))
      tx.onerror = () => fail(txError(tx, 'Bead draft read transaction failed'))
      tx.onabort = () => fail(txError(tx, 'Bead draft read transaction aborted'))
    })
    return sanitizeDraftRecord(raw)
  } catch {
    return null
  }
}

export async function saveBeadPatternDraft(
  payload: Omit<BeadPatternDraftRecord, 'version' | 'updatedAt'>,
): Promise<number | null> {
  if (!isBeadDraftSupported()) return null
  try {
    const db = await openBeadDraftDb()
    const updatedAt = Date.now()
    const record: BeadPatternDraftRecord = {
      version: BEAD_DRAFT_SCHEMA_VERSION,
      updatedAt,
      sourceDataUrl: payload.sourceDataUrl,
      sourceName: payload.sourceName,
      settings: payload.settings,
      manualGrid: payload.manualGrid,
    }
    await new Promise<void>((resolve, reject) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      const fail = (err: Error) => {
        if (settled) return
        settled = true
        reject(err)
      }
      const tx = db.transaction(BEAD_DRAFT_STORE_NAME, 'readwrite')
      tx.objectStore(BEAD_DRAFT_STORE_NAME).put(record, BEAD_DRAFT_KEY)
      tx.oncomplete = () => done()
      tx.onerror = () => fail(txError(tx, 'Bead draft save failed'))
      tx.onabort = () => fail(txError(tx, 'Bead draft save aborted'))
    })
    return updatedAt
  } catch {
    // Gracefully ignore storage quota or private-mode IndexedDB errors
    return null
  }
}

export async function clearBeadPatternDraft(): Promise<void> {
  if (!isBeadDraftSupported()) return
  try {
    const db = await openBeadDraftDb()
    await new Promise<void>((resolve, reject) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      const fail = (err: Error) => {
        if (settled) return
        settled = true
        reject(err)
      }
      const tx = db.transaction(BEAD_DRAFT_STORE_NAME, 'readwrite')
      tx.objectStore(BEAD_DRAFT_STORE_NAME).delete(BEAD_DRAFT_KEY)
      tx.oncomplete = () => done()
      tx.onerror = () => fail(txError(tx, 'Bead draft clear failed'))
      tx.onabort = () => fail(txError(tx, 'Bead draft clear aborted'))
    })
  } catch {
    // silent fallback
  }
}

/**
 * Build a deterministic localStorage key scoped to brand + grid dimensions + board index (-1 for full sheet).
 */
export function buildPrepChecklistKey(
  brand: string,
  cols: number,
  rows: number,
  boardIndex: number,
): string {
  const scope = boardIndex < 0 ? 'all' : `b${boardIndex}`
  return `${PREP_STORAGE_PREFIX}${brand}:${cols}x${rows}:${scope}`
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function loadPrepChecklist(scopeKey: string): Set<string> {
  const storage = getSafeLocalStorage()
  if (!storage) return new Set()
  try {
    const raw = storage.getItem(scopeKey)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0))
  } catch {
    return new Set()
  }
}

export function savePrepChecklist(scopeKey: string, codes: ReadonlySet<string>): void {
  const storage = getSafeLocalStorage()
  if (!storage) return
  try {
    if (codes.size === 0) {
      storage.removeItem(scopeKey)
    } else {
      storage.setItem(scopeKey, JSON.stringify(Array.from(codes)))
    }
  } catch {
    // ignore quota errors
  }
}

export function clearPrepChecklist(scopeKey: string): void {
  const storage = getSafeLocalStorage()
  if (!storage) return
  try {
    storage.removeItem(scopeKey)
  } catch {
    // ignore errors
  }
}
