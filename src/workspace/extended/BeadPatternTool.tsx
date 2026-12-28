/**
 * [INPUT]: depends on react, BEAD_BRAND_ORDER/getBeadPalette/getDefaultBeadBrandForLocale from @/tools/beadPalettes, createOriginalDemoMascotCanvas/generateBeadPattern/recomputeBeadPatternStats/replaceBeadGridColor/setBeadGridCell/sliceBeadBoard from @/tools/beadPatternEngine, buildBeadBomCsv/exportBeadPatternPdf/renderBeadBlueprintCanvas/renderBeadPreviewCanvas from @/tools/beadPatternRender, isHeicFile/decodeHeicToBlob from @/tools/heicDecoder, lazy dynamic import('@/tools/portraitMatting'), trackFunnelEvent from @/utils/telemetry, canvasUtils, themeTokens, uiPrimitives, useDebouncedValue, beadPatternDraft, BeadPatternCanvas, BeadPatternBomSidebar, and locales/beadPattern
 * [OUTPUT]: exports BeadPatternToolProps and BeadPatternTool implementing the complete 100% local-first Fuse-Bead Pattern Generator workspace (HEIC + drag/drop + paste, 4 brand palettes, dual solid-edge + lazy MODNet AI cutout, interactive 3D/blueprint/pixel-edit canvas, live BOM with highlight/swap/exclude/prep checklist, PNG/PDF/CSV/Print exports, IndexedDB draft persistence, and Moklu Studio handoff)
 * [POS]: standalone extended tool component mounted by ExtendedToolShell inside src/workspace/extended; zero watermark, SSR-safe, light + dark mode
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactElement,
} from 'react'
import {
  BEAD_BRAND_ORDER,
  getBeadPalette,
  getDefaultBeadBrandForLocale,
  type BeadBrandId,
} from '@/tools/beadPalettes'
import {
  BEAD_MAX_BOARD_SIZE,
  BEAD_MAX_COLORS,
  BEAD_MAX_LONG_EDGE,
  BEAD_MIN_BOARD_SIZE,
  BEAD_MIN_COLORS,
  BEAD_MIN_LONG_EDGE,
  createOriginalDemoMascotCanvas,
  generateBeadPattern,
  mergeRareBeadColors,
  recomputeBeadPatternStats,
  replaceBeadGridColor,
  setBeadGridCell,
  sliceBeadBoard,
  type BeadBgRemovalMode,
  type BeadGrid,
  type BeadPatternResult,
  type BeadSamplingStyle,
} from '@/tools/beadPatternEngine'
import {
  buildBeadBomCsv,
  exportBeadPatternPdf,
  renderBeadBlueprintCanvas,
  renderBeadPreviewCanvas,
} from '@/tools/beadPatternRender'
import { decodeHeicToBlob, isHeicFile } from '@/tools/heicDecoder'
import { trackFunnelEvent } from '@/utils/telemetry'
import {
  isSupportedImageFile,
  loadHtmlImage,
  stripExtension,
  triggerBlobDownload,
} from '../canvasUtils'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { StudioHandoffPayload, WorkspaceLocale, WorkspaceTheme } from '../types'
import {
  PrivacyBadge,
  SegmentedControl,
  SliderField,
  StudioHandoffButton,
} from '../uiPrimitives'
import { useDebouncedValue } from '../useDebouncedValue'
import {
  BeadPatternBomSidebar,
} from './BeadPatternBomSidebar'
import {
  BeadPatternCanvas,
  type BeadEditTool,
  type BeadViewMode,
} from './BeadPatternCanvas'
import {
  buildPrepChecklistKey,
  clearBeadPatternDraft,
  clearPrepChecklist,
  loadBeadPatternDraft,
  loadPrepChecklist,
  saveBeadPatternDraft,
  savePrepChecklist,
  type BeadPatternDraftSettings,
} from './beadPatternDraft'
import {
  getBeadPatternStrings,
  hasBeadPatternLocale,
  preloadBeadPatternLocale,
  type BeadPatternStrings,
} from './locales/beadPattern'

export interface BeadPatternToolProps {
  locale: WorkspaceLocale
  theme: WorkspaceTheme
  onOpenInStudio?: (payload: StudioHandoffPayload) => void
}

const MAX_UNDO_HISTORY = 40

interface PrintSheetItem {
  id: string
  title: string
  dataUrl: string
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.max(min, Math.min(max, Math.round(value)))
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to encode PNG blob'))
      },
      'image/png',
    )
  })
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read data URL'))
    }
    reader.onerror = () => reject(new Error('FileReader error'))
    reader.readAsDataURL(blob)
  })
}

function drawImageToCanvas(img: HTMLImageElement, maxEdge = 1600): HTMLCanvasElement {
  const natW = Math.max(1, img.naturalWidth || img.width)
  const natH = Math.max(1, img.naturalHeight || img.height)
  const scale = Math.min(1, maxEdge / Math.max(natW, natH))
  const w = Math.max(1, Math.round(natW * scale))
  const h = Math.max(1, Math.round(natH * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.drawImage(img, 0, 0, w, h)
  }
  return canvas
}

function createInitialSettings(locale: WorkspaceLocale): BeadPatternDraftSettings {
  const brand = getDefaultBeadBrandForLocale(locale)
  const palette = getBeadPalette(brand)
  return {
    brand,
    longEdge: palette.defaultBoardSize,
    boardSize: palette.defaultBoardSize,
    customBoardSize: false,
    style: 'illustration',
    maxColors: 24,
    keepAlpha: true,
    rotation: 0,
    aspect: 'original',
    cropOffset: 50,
    excludedCodes: [],
    removeBgMode: 'none',
    floodFillTolerance: 24,
  }
}

export function BeadPatternTool({
  locale,
  theme,
  onOpenInStudio,
}: BeadPatternToolProps): ReactElement {
  const tokens = getWorkspaceThemeTokens(theme)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const dragDepthRef = useRef(0)
  const moreExportsRef = useRef<HTMLDivElement | null>(null)

  const customBoardId = useId()
  const customLongEdgeId = useId()
  const maxColorsNumId = useId()
  const keepAlphaId = useId()

  // Lazy 4-locale dictionary state (synchronous in SSR/Node/Vitest via index.ts eager preload)
  const [loadedStrings, setLoadedStrings] = useState<BeadPatternStrings | null>(() =>
    getBeadPatternStrings(locale),
  )

  useEffect(() => {
    let cancelled = false
    if (hasBeadPatternLocale(locale)) {
      const cached = getBeadPatternStrings(locale)
      if (cached) {
        Promise.resolve().then(() => {
          if (!cancelled) setLoadedStrings(cached)
        })
      }
      return () => {
        cancelled = true
      }
    }
    void preloadBeadPatternLocale(locale).then((dict) => {
      if (!cancelled) setLoadedStrings(dict)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const s = (hasBeadPatternLocale(locale) ? getBeadPatternStrings(locale) : null) ?? loadedStrings

  // Core pattern settings
  const [settings, setSettings] = useState<BeadPatternDraftSettings>(() =>
    createInitialSettings(locale),
  )
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false)

  // Source image & AI matte cache
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null)
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null)
  const [sourceName, setSourceName] = useState<string>('moklu-fox-sample')
  const [isSample, setIsSample] = useState<boolean>(true)
  const [sourceRevision, setSourceRevision] = useState<number>(0)
  const [aiCutoutCache, setAiCutoutCache] = useState<{
    revision: number
    canvas: HTMLCanvasElement
  } | null>(null)
  const [aiStatusText, setAiStatusText] = useState<string | null>(null)
  const [aiBusy, setAiBusy] = useState(false)

  // Interactive canvas & manual editing state
  const [viewMode, setViewMode] = useState<BeadViewMode>('preview')
  const [boardIndex, setBoardIndex] = useState<number>(-1)
  const [editTool, setEditTool] = useState<BeadEditTool>('inspect')
  const [brushCode, setBrushCode] = useState<string>('')
  const [manualGrid, setManualGrid] = useState<BeadGrid | null>(null)
  const [historyPast, setHistoryPast] = useState<BeadGrid[]>([])
  const [historyFuture, setHistoryFuture] = useState<BeadGrid[]>([])

  // BOM highlight & per-scope prep checklist
  const [lockedHighlight, setLockedHighlight] = useState<string | null>(null)
  const [hoveredBomCode, setHoveredBomCode] = useState<string | null>(null)
  const [prepOverrides, setPrepOverrides] = useState<Record<string, Set<string>>>({})

  // Drag/drop, HEIC, export, print & draft UI status
  const [draggingOver, setDraggingOver] = useState(false)
  const [heicDecoding, setHeicDecoding] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [moreExportsOpen, setMoreExportsOpen] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [hasSavedDraft, setHasSavedDraft] = useState(false)
  const [draftHydrated, setDraftHydrated] = useState(false)
  const [printSheets, setPrintSheets] = useState<PrintSheetItem[]>([])

  // Debounce high-frequency sliders for buttery-smooth responsiveness
  const debouncedLongEdge = useDebouncedValue(settings.longEdge, 70)
  const debouncedMaxColors = useDebouncedValue(settings.maxColors, 70)
  const debouncedCropOffset = useDebouncedValue(settings.cropOffset, 70)
  const debouncedTolerance = useDebouncedValue(settings.floodFillTolerance, 70)

  const palette = useMemo(() => getBeadPalette(settings.brand), [settings.brand])

  const loadSampleMascot = useCallback(() => {
    if (typeof document === 'undefined') return
    const mascot = createOriginalDemoMascotCanvas(256) as HTMLCanvasElement
    let dataUrl: string | null
    try {
      dataUrl = mascot.toDataURL('image/png')
    } catch {
      dataUrl = null
    }
    setSourceCanvas(mascot)
    setSourcePreviewUrl(dataUrl)
    setSourceName('moklu-fox-sample')
    setIsSample(true)
    setSourceRevision((rev) => rev + 1)
    setAiCutoutCache(null)
    setManualGrid(null)
    setHistoryPast([])
    setHistoryFuture([])
    setBoardIndex(-1)
    setLockedHighlight(null)
    setErrorMsg(null)
  }, [])

  // Hydrate draft from IndexedDB on client mount, or load instant programmatic demo mascot
  useEffect(() => {
    if (typeof document === 'undefined') return
    let cancelled = false

    const init = async () => {
      try {
        const saved = await loadBeadPatternDraft()
        if (cancelled) return
        if (saved && saved.sourceDataUrl) {
          const img = await loadHtmlImage(saved.sourceDataUrl)
          if (cancelled) return
          const canvas = drawImageToCanvas(img)
          setSourceCanvas(canvas)
          setSourcePreviewUrl(saved.sourceDataUrl)
          setSourceName(saved.sourceName || 'pattern')
          setIsSample(false)
          setSettings({
            ...saved.settings,
            removeBgMode: saved.settings.removeBgMode === 'ai-portrait' ? 'none' : saved.settings.removeBgMode,
          })
          setManualGrid(saved.manualGrid)
          setHasSavedDraft(true)
          setSourceRevision((rev) => rev + 1)
          setDraftHydrated(true)
          return
        }
      } catch {
        // Fallback to built-in demo mascot
      }
      if (!cancelled) {
        loadSampleMascot()
        setDraftHydrated(true)
      }
    }

    void init()
    return () => {
      cancelled = true
    }
  }, [loadSampleMascot])

  // Debounced auto-save of user image, settings, excluded codes, and manual pixel edits to IndexedDB
  useEffect(() => {
    if (!draftHydrated || isSample || !sourcePreviewUrl) return
    const timer = window.setTimeout(() => {
      void saveBeadPatternDraft({
        sourceDataUrl: sourcePreviewUrl,
        sourceName,
        settings,
        manualGrid,
      }).then((savedAt) => {
        if (savedAt !== null) {
          setHasSavedDraft(true)
        }
      })
    }, 600)
    return () => window.clearTimeout(timer)
  }, [draftHydrated, isSample, manualGrid, settings, sourceName, sourcePreviewUrl])

  // Close "More Exports" menu on outside click or Escape
  useEffect(() => {
    if (!moreExportsOpen || typeof document === 'undefined') return
    const onPointerDown = (e: PointerEvent) => {
      if (moreExportsRef.current && !moreExportsRef.current.contains(e.target as Node)) {
        setMoreExportsOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreExportsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [moreExportsOpen])

  // Active canvas fed into pattern engine (uses cached AI matte canvas when AI portrait cutout is enabled)
  const effectiveSourceCanvas = useMemo(() => {
    if (
      settings.removeBgMode === 'ai-portrait' &&
      aiCutoutCache &&
      aiCutoutCache.revision === sourceRevision
    ) {
      return aiCutoutCache.canvas
    }
    return sourceCanvas
  }, [aiCutoutCache, settings.removeBgMode, sourceCanvas, sourceRevision])

  // Generate pattern deterministically from source canvas + settings
  const autoResult = useMemo<BeadPatternResult | null>(() => {
    if (!effectiveSourceCanvas) return null
    try {
      return generateBeadPattern(effectiveSourceCanvas, {
        brand: settings.brand,
        longEdge: debouncedLongEdge,
        boardSize: settings.boardSize,
        style: settings.style,
        maxColors: debouncedMaxColors,
        keepAlpha: settings.keepAlpha,
        rotation: settings.rotation,
        aspect: settings.aspect,
        cropOffset: debouncedCropOffset,
        excludedCodes: settings.excludedCodes,
        removeBgMode: settings.removeBgMode,
        floodFillTolerance: debouncedTolerance,
      })
    } catch {
      return null
    }
  }, [
    debouncedCropOffset,
    debouncedLongEdge,
    debouncedMaxColors,
    debouncedTolerance,
    effectiveSourceCanvas,
    settings.aspect,
    settings.boardSize,
    settings.brand,
    settings.excludedCodes,
    settings.keepAlpha,
    settings.removeBgMode,
    settings.rotation,
    settings.style,
  ])

  const result = useMemo<BeadPatternResult | null>(() => {
    if (manualGrid) {
      return recomputeBeadPatternStats(manualGrid, settings.brand, settings.boardSize)
    }
    return autoResult
  }, [autoResult, manualGrid, settings.boardSize, settings.brand])

  const safeBoardIndex = useMemo(() => {
    if (!result || boardIndex < 0) return -1
    return boardIndex < result.boardCount ? boardIndex : -1
  }, [boardIndex, result])

  const activeSlice = useMemo(
    () => (result ? sliceBeadBoard(result, safeBoardIndex) : null),
    [result, safeBoardIndex],
  )

  const effectiveBrushCode = useMemo(() => {
    if (brushCode && palette.byCode[brushCode]) return brushCode
    return result?.bom[0]?.code ?? palette.colors[0]?.code ?? ''
  }, [brushCode, palette.byCode, palette.colors, result?.bom])

  const effectiveHighlightCode = lockedHighlight ?? hoveredBomCode

  // Per-scope prep checklist
  const prepScopeKey = result
    ? buildPrepChecklistKey(result.brand, result.cols, result.rows, safeBoardIndex)
    : ''

  const preparedCodes = useMemo<Set<string>>(() => {
    if (!prepScopeKey) return new Set()
    return prepOverrides[prepScopeKey] ?? loadPrepChecklist(prepScopeKey)
  }, [prepOverrides, prepScopeKey])

  const handleTogglePrepared = useCallback(
    (code: string) => {
      if (!prepScopeKey) return
      const current = new Set(prepOverrides[prepScopeKey] ?? loadPrepChecklist(prepScopeKey))
      if (current.has(code)) current.delete(code)
      else current.add(code)
      savePrepChecklist(prepScopeKey, current)
      setPrepOverrides((prev) => ({ ...prev, [prepScopeKey]: current }))
    },
    [prepOverrides, prepScopeKey],
  )

  const handleResetPrepared = useCallback(() => {
    if (!prepScopeKey) return
    clearPrepChecklist(prepScopeKey)
    setPrepOverrides((prev) => ({ ...prev, [prepScopeKey]: new Set() }))
  }, [prepScopeKey])

  // Helper to mutate generation settings (clears manual grid overrides & undo history)
  const updateSettings = useCallback(
    (updater: (prev: BeadPatternDraftSettings) => BeadPatternDraftSettings) => {
      setManualGrid(null)
      setHistoryPast([])
      setHistoryFuture([])
      setSettings(updater)
    },
    [],
  )

  const handleBrandChange = useCallback(
    (nextBrand: BeadBrandId) => {
      const nextPalette = getBeadPalette(nextBrand)
      setLockedHighlight(null)
      setBrushCode('')
      updateSettings((prev) => ({
        ...prev,
        brand: nextBrand,
        boardSize: prev.customBoardSize ? prev.boardSize : nextPalette.defaultBoardSize,
        excludedCodes: [],
      }))
    },
    [updateSettings],
  )

  // File ingestion (PNG/JPG/WebP + lazy HEIC decoding)
  const ingestImageFile = useCallback(
    async (file: File) => {
      if (!s) return
      if (!isSupportedImageFile(file)) {
        setErrorMsg(s.invalidFileError)
        trackFunnelEvent('format_rejected', { tool: 'bead-pattern', mime: file.type || 'unknown' })
        return
      }
      setErrorMsg(null)
      const heic = isHeicFile({ name: file.name, type: file.type })
      try {
        let workingBlob: Blob = file
        if (heic) {
          setHeicDecoding(true)
          workingBlob = await decodeHeicToBlob(file, {
            outputType: 'image/png',
            quality: 0.94,
          })
        }
        const dataUrl = await blobToDataUrl(workingBlob)
        const img = await loadHtmlImage(dataUrl)
        const canvas = drawImageToCanvas(img)
        setSourceCanvas(canvas)
        setSourcePreviewUrl(dataUrl)
        setSourceName(stripExtension(file.name) || 'bead-pattern')
        setIsSample(false)
        setSourceRevision((rev) => rev + 1)
        setAiCutoutCache(null)
        setManualGrid(null)
        setHistoryPast([])
        setHistoryFuture([])
        setBoardIndex(-1)
        setLockedHighlight(null)
        setSettings((prev) => ({
          ...prev,
          removeBgMode: prev.removeBgMode === 'ai-portrait' ? 'none' : prev.removeBgMode,
        }))
        const dotIdx = file.name.lastIndexOf('.')
        const ext = dotIdx > 0 ? file.name.slice(dotIdx + 1).toLowerCase() : 'image'
        trackFunnelEvent('image_loaded', { tool: 'bead-pattern', ext })
      } catch {
        setErrorMsg(s.decodeError)
      } finally {
        setHeicDecoding(false)
      }
    },
    [s],
  )

  // Global clipboard paste (Ctrl/Cmd+V)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.kind !== 'file') continue
        const file = item.getAsFile()
        if (file) {
          event.preventDefault()
          void ingestImageFile(file)
          return
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [ingestImageFile])

  // Lazy Local AI Portrait Cutout (MODNet FP16 via dynamic import ONLY on user click)
  const handleRunAiPortraitCutout = useCallback(async () => {
    if (!sourceCanvas || !s || aiBusy) return

    // Reuse cached cutout for the active image without re-running MODNet
    if (aiCutoutCache && aiCutoutCache.revision === sourceRevision) {
      updateSettings((prev) => ({ ...prev, removeBgMode: 'ai-portrait', keepAlpha: true }))
      return
    }

    setAiBusy(true)
    setErrorMsg(null)
    setAiStatusText(s.aiStageDownloading(0))
    try {
      const { extractPortraitMatte } = await import('@/tools/portraitMatting')
      const matte = await extractPortraitMatte(
        {
          id: `bead-source-${sourceRevision}`,
          name: sourceName,
          originalBytes: 0,
          mimeType: 'image/png',
          source: sourceCanvas,
          width: sourceCanvas.width,
          height: sourceCanvas.height,
          dispose: () => {},
        },
        {
          mode: 'ai',
          onProgress: (stage, progress) => {
            if (stage === 'downloading') {
              setAiStatusText(s.aiStageDownloading(Math.round(progress * 100)))
            } else if (stage === 'inferring') {
              setAiStatusText(s.aiStageInferring)
            } else {
              setAiStatusText(s.aiStageRefining)
            }
          },
        },
      )

      const outCanvas = document.createElement('canvas')
      outCanvas.width = matte.width
      outCanvas.height = matte.height
      const ctx = outCanvas.getContext('2d')
      if (!ctx) throw new Error('2D canvas unavailable')
      const outData = ctx.createImageData(matte.width, matte.height)
      const dst = outData.data
      const src = matte.sourceRgba
      const alpha = matte.guidedAlpha
      const pxCount = matte.width * matte.height
      for (let i = 0; i < pxCount; i += 1) {
        const o = i * 4
        const a = Math.max(0, Math.min(255, Math.round((alpha[i] ?? 0) * 255)))
        dst[o] = src[o]
        dst[o + 1] = src[o + 1]
        dst[o + 2] = src[o + 2]
        dst[o + 3] = a < 28 ? 0 : a
      }
      ctx.putImageData(outData, 0, 0)

      setAiCutoutCache({ revision: sourceRevision, canvas: outCanvas })
      updateSettings((prev) => ({
        ...prev,
        removeBgMode: 'ai-portrait',
        keepAlpha: true,
      }))
    } catch {
      setErrorMsg(s.aiError)
    } finally {
      setAiBusy(false)
      setAiStatusText(null)
    }
  }, [aiBusy, aiCutoutCache, s, sourceCanvas, sourceName, sourceRevision, updateSettings])

  // Manual pixel painting & undo/redo
  const handlePaintCell = useCallback(
    (globalCol: number, globalRow: number, code: string, strokeStart: boolean) => {
      if (!result) return
      const baseGrid = manualGrid ?? result.grid
      const currentVal = baseGrid[globalRow]?.[globalCol]
      if (currentVal === undefined || currentVal === code) return

      if (strokeStart) {
        setHistoryPast((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), baseGrid])
        setHistoryFuture([])
      }
      setManualGrid((prev) => setBeadGridCell(prev ?? result.grid, globalCol, globalRow, code))
    },
    [manualGrid, result],
  )

  const handleStrokeEnd = useCallback(() => {
    // Stroke commit hook (history snapshot already pushed on stroke start)
  }, [])

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0 || !result) return
    const currentGrid = manualGrid ?? result.grid
    const previous = historyPast[historyPast.length - 1]
    setHistoryPast((prev) => prev.slice(0, -1))
    setHistoryFuture((prev) => [currentGrid, ...prev.slice(0, MAX_UNDO_HISTORY - 1)])
    setManualGrid(previous)
  }, [historyPast, manualGrid, result])

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0 || !result) return
    const currentGrid = manualGrid ?? result.grid
    const next = historyFuture[0]
    setHistoryFuture((prev) => prev.slice(1))
    setHistoryPast((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), currentGrid])
    setManualGrid(next)
  }, [historyFuture, manualGrid, result])

  // Global Undo / Redo keyboard shortcuts (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (!(e.metaKey || e.ctrlKey)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        if (historyPast.length > 0) {
          e.preventDefault()
          handleUndo()
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (historyFuture.length > 0) {
          e.preventDefault()
          handleRedo()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRedo, handleUndo, historyFuture.length, historyPast.length])

  // BOM Actions: Swap/Merge, Exclude Out-of-Stock, Restore, Merge Rare (<=2)
  const handleSwapColor = useCallback(
    (fromCode: string, toCode: string) => {
      if (!result || fromCode === toCode) return
      const baseGrid = manualGrid ?? result.grid
      const nextGrid = replaceBeadGridColor(baseGrid, fromCode, toCode)
      if (nextGrid === baseGrid) return
      setHistoryPast((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), baseGrid])
      setHistoryFuture([])
      setManualGrid(nextGrid)
      if (lockedHighlight === fromCode) setLockedHighlight(toCode)
    },
    [lockedHighlight, manualGrid, result],
  )

  const handleExcludeColor = useCallback(
    (code: string) => {
      if (lockedHighlight === code) setLockedHighlight(null)
      updateSettings((prev) => {
        if (prev.excludedCodes.includes(code)) return prev
        return { ...prev, excludedCodes: [...prev.excludedCodes, code] }
      })
    },
    [lockedHighlight, updateSettings],
  )

  const handleRestoreExcluded = useCallback(
    (code: string) => {
      updateSettings((prev) => ({
        ...prev,
        excludedCodes: prev.excludedCodes.filter((c) => c !== code),
      }))
    },
    [updateSettings],
  )

  const handleRestoreAllExcluded = useCallback(() => {
    updateSettings((prev) => ({ ...prev, excludedCodes: [] }))
  }, [updateSettings])

  const handleMergeRareColors = useCallback(
    (rareCodes: readonly string[]) => {
      if (!result || rareCodes.length === 0) return
      const baseGrid = manualGrid ?? result.grid
      const nextGrid = mergeRareBeadColors(baseGrid, settings.brand, 2)
      if (nextGrid === baseGrid) return
      setHistoryPast((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), baseGrid])
      setHistoryFuture([])
      setManualGrid(nextGrid)
      if (lockedHighlight && rareCodes.includes(lockedHighlight)) {
        setLockedHighlight(null)
      }
    },
    [lockedHighlight, manualGrid, result, settings.brand],
  )

  // Exports & Moklu Studio Handoff
  const handleDownloadBlueprintPng = useCallback(async () => {
    if (!result || !activeSlice || !s || exporting) return
    setExporting(true)
    setErrorMsg(null)
    try {
      const sheetCanvas = renderBeadBlueprintCanvas(activeSlice, result, {
        title: sourceName,
        labels: s.blueprint,
      }) as HTMLCanvasElement
      const blob = await canvasToPngBlob(sheetCanvas)
      const suffix = activeSlice.index < 0 ? 'blueprint' : `board-${activeSlice.label}`
      triggerBlobDownload(blob, `${sourceName}-${settings.brand}-${suffix}.png`)
      trackFunnelEvent('export_completed', {
        tool: 'bead-pattern',
        format: 'blueprint-png',
        brand: settings.brand,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setExporting(false)
    }
  }, [activeSlice, exporting, result, s, settings.brand, sourceName])

  const handleDownloadPreviewPng = useCallback(async () => {
    if (!activeSlice || !s || exporting) return
    setExporting(true)
    setMoreExportsOpen(false)
    setErrorMsg(null)
    try {
      const canvas = renderBeadPreviewCanvas(activeSlice, settings.brand, {
        highQuality: true,
      }) as HTMLCanvasElement
      const blob = await canvasToPngBlob(canvas)
      const suffix = activeSlice.index < 0 ? '3d-preview' : `board-${activeSlice.label}-3d`
      triggerBlobDownload(blob, `${sourceName}-${settings.brand}-${suffix}.png`)
      trackFunnelEvent('export_completed', {
        tool: 'bead-pattern',
        format: 'preview-png',
        brand: settings.brand,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setExporting(false)
    }
  }, [activeSlice, exporting, s, settings.brand, sourceName])

  const handleDownloadPdf = useCallback(async () => {
    if (!result || !s || exporting) return
    setExporting(true)
    setMoreExportsOpen(false)
    setErrorMsg(null)
    try {
      const blob = await exportBeadPatternPdf(result, {
        title: sourceName,
        labels: s.blueprint,
      })
      triggerBlobDownload(blob, `${sourceName}-${settings.brand}-a4-blueprint.pdf`)
      trackFunnelEvent('export_completed', {
        tool: 'bead-pattern',
        format: 'a4-pdf',
        brand: settings.brand,
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setExporting(false)
    }
  }, [exporting, result, s, settings.brand, sourceName])

  const handleDownloadCsv = useCallback(() => {
    if (!activeSlice || !s) return
    setMoreExportsOpen(false)
    const [code, name, hex, count, prepared] = s.csvHeaders
    const csv = buildBeadBomCsv(activeSlice.bom, preparedCodes, {
      code,
      name,
      hex,
      count,
      prepared,
    })
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const suffix = activeSlice.index < 0 ? 'bom' : `board-${activeSlice.label}-bom`
    triggerBlobDownload(blob, `${sourceName}-${settings.brand}-${suffix}.csv`)
    trackFunnelEvent('export_completed', {
      tool: 'bead-pattern',
      format: 'bom-csv',
      brand: settings.brand,
    })
  }, [activeSlice, preparedCodes, s, settings.brand, sourceName])

  const handlePrintPerBoard = useCallback(() => {
    if (!result || !s || typeof window === 'undefined') return
    setMoreExportsOpen(false)
    try {
      const sheets: PrintSheetItem[] = []
      const fullSlice = sliceBeadBoard(result, -1)
      const fullCanvas = renderBeadBlueprintCanvas(fullSlice, result, {
        title: sourceName,
        labels: s.blueprint,
      }) as HTMLCanvasElement
      sheets.push({
        id: 'full',
        title: s.blueprint.sheetTitle,
        dataUrl: fullCanvas.toDataURL('image/png'),
      })

      if (result.boardCount > 1) {
        for (let i = 0; i < result.boardCount; i += 1) {
          const bSlice = sliceBeadBoard(result, i)
          const bCanvas = renderBeadBlueprintCanvas(bSlice, result, {
            title: sourceName,
            labels: s.blueprint,
          }) as HTMLCanvasElement
          sheets.push({
            id: `board-${bSlice.label}`,
            title: s.blueprint.boardSheetTitle(bSlice.label),
            dataUrl: bCanvas.toDataURL('image/png'),
          })
        }
      }
      setPrintSheets(sheets)
      trackFunnelEvent('export_completed', {
        tool: 'bead-pattern',
        format: 'print',
        brand: settings.brand,
      })
      window.setTimeout(() => {
        window.print()
      }, 120)
    } catch {
      setErrorMsg(s.exportError)
    }
  }, [result, s, settings.brand, sourceName])

  const handleOpenInStudio = useCallback(async () => {
    if (!onOpenInStudio || !activeSlice || !s || exporting) return
    setExporting(true)
    setErrorMsg(null)
    try {
      const canvas = renderBeadPreviewCanvas(activeSlice, settings.brand, {
        highQuality: true,
      }) as HTMLCanvasElement
      const dataUrl = canvas.toDataURL('image/png')
      trackFunnelEvent('studio_handoff', {
        tool: 'bead-pattern',
        brand: settings.brand,
      })
      onOpenInStudio({
        images: [
          {
            dataUrl,
            name: `${sourceName}-${settings.brand}-bead-preview.png`,
            width: canvas.width,
            height: canvas.height,
          },
        ],
        mode: 'canvas',
      })
    } catch {
      setErrorMsg(s.exportError)
    } finally {
      setExporting(false)
    }
  }, [activeSlice, exporting, onOpenInStudio, s, settings.brand, sourceName])

  const handleClearDraft = useCallback(async () => {
    await clearBeadPatternDraft()
    setHasSavedDraft(false)
    setSettings(createInitialSettings(locale))
    loadSampleMascot()
  }, [loadSampleMascot, locale])

  // Drag-and-drop full-area handlers
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current += 1
    setDraggingOver(true)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setDraggingOver(false)
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current = 0
    setDraggingOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void ingestImageFile(file)
    }
  }

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      void ingestImageFile(file)
    }
    e.target.value = ''
  }

  // Brief non-blocking fallback while a non-preloaded client locale chunk resolves (~1ms)
  if (!s) {
    return (
      <div
        data-theme={theme}
        data-testid="bead-pattern-loading"
        className={`flex min-h-[420px] items-center justify-center rounded-2xl border p-6 ${tokens.shell}`}
      >
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent"
        />
      </div>
    )
  }

  const boardSpecPreset: '52' | '29' | 'custom' =
    !settings.customBoardSize && settings.boardSize === 52
      ? '52'
      : !settings.customBoardSize && settings.boardSize === 29
        ? '29'
        : 'custom'

  const gridPresets = [1, 2, 3].map((mult) => ({
    mult,
    cells: clampInt(settings.boardSize * mult, BEAD_MIN_LONG_EDGE, BEAD_MAX_LONG_EDGE),
  }))

  const hasAiCacheForCurrent = Boolean(aiCutoutCache && aiCutoutCache.revision === sourceRevision)

  return (
    <div
      data-theme={theme}
      data-testid="bead-pattern-tool"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-2xl border p-3 sm:p-4 ${tokens.shell}`}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif"
        onChange={handleFileInputChange}
        data-testid="bead-file-input"
        className="hidden"
      />

      {/* Full-Area Drag & Drop Overlay */}
      {draggingOver && (
        <div
          data-testid="bead-drop-overlay"
          className="pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-accent-soft/95 p-6 text-center backdrop-blur-xs"
        >
          <p className="text-base font-semibold text-accent-text">{s.dropOverlayTitle}</p>
          <p className={`mt-1 text-xs ${tokens.textMuted}`}>{s.dropOverlayHint}</p>
        </div>
      )}

      {/* Interactive Workspace (hidden when printing per-board sheets) */}
      <div className="print:hidden">
        {/* Top Action & Export Ribbon */}
        <div className={`flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 ${tokens.border}`}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              data-testid="bead-upload-btn"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${tokens.buttonPrimary} ${tokens.focusRing}`}
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 13V4m0 0-3.5 3.5M10 4l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4 14v1.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V14" strokeLinecap="round" />
              </svg>
              <span>{s.uploadImage}</span>
            </button>

            <button
              type="button"
              onClick={loadSampleMascot}
              data-testid="bead-restore-sample-btn"
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              {s.restoreSample}
            </button>

            <PrivacyBadge theme={theme} label={s.privacyBadge} />

            {isSample && (
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tokens.cardMuted} ${tokens.textMuted}`}>
                {s.sampleActiveBadge}
              </span>
            )}
          </div>

          {/* Primary Export + Secondary Exports + Studio Handoff */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={!result || exporting}
              onClick={() => void handleDownloadBlueprintPng()}
              data-testid="bead-export-blueprint-png"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tokens.buttonPrimary} ${tokens.focusRing}`}
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 3.5v9m0 0-3.2-3.2M10 12.5l3.2-3.2M4 15.5h12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{exporting ? s.exportingLabel : s.downloadBlueprintPng}</span>
            </button>

            <button
              type="button"
              disabled={!result || exporting}
              onClick={() => void handleDownloadPdf()}
              data-testid="bead-export-pdf"
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              {s.downloadPdfA4}
            </button>

            {/* More Exports Dropdown (3D Preview PNG, BOM CSV, Per-Board Print) */}
            <div ref={moreExportsRef} className="relative">
              <button
                type="button"
                aria-expanded={moreExportsOpen}
                aria-haspopup="menu"
                disabled={!result || exporting}
                onClick={() => setMoreExportsOpen((open) => !open)}
                data-testid="bead-more-exports-btn"
                className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tokens.buttonSecondary} ${tokens.focusRing}`}
              >
                <span>{s.moreExports}</span>
                <span aria-hidden="true" className="text-[10px]">▾</span>
              </button>

              {moreExportsOpen && (
                <div
                  role="menu"
                  data-testid="bead-more-exports-menu"
                  className={`absolute right-0 top-full z-30 mt-1.5 w-52 rounded-xl border p-1.5 shadow-xl ${tokens.card}`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleDownloadPreviewPng()}
                    data-testid="bead-export-preview-png"
                    className={`flex min-h-8 w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-panel-hover ${tokens.text} ${tokens.focusRing}`}
                  >
                    {s.downloadPreviewPng}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadCsv}
                    data-testid="bead-export-csv"
                    className={`flex min-h-8 w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-panel-hover ${tokens.text} ${tokens.focusRing}`}
                  >
                    {s.downloadBomCsv}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handlePrintPerBoard}
                    data-testid="bead-export-print"
                    className={`flex min-h-8 w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-panel-hover ${tokens.text} ${tokens.focusRing}`}
                  >
                    {s.printPerBoard}
                  </button>
                </div>
              )}
            </div>

            {onOpenInStudio && (
              <StudioHandoffButton
                theme={theme}
                label={s.openInStudio}
                disabled={!result || exporting}
                onClick={() => void handleOpenInStudio()}
              />
            )}
          </div>
        </div>

        {/* Status Notices: HEIC Decoding, Errors, Local Draft Bar */}
        {heicDecoding && (
          <div
            role="status"
            aria-live="polite"
            data-testid="bead-heic-status"
            className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${tokens.busyPill}`}
          >
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            <span>{s.heicDecoding}</span>
          </div>
        )}

        {errorMsg && (
          <p role="alert" data-testid="bead-error-alert" className={`mt-2.5 text-xs font-medium ${tokens.errorText}`}>
            {errorMsg}
          </p>
        )}

        {hasSavedDraft && !isSample && (
          <div
            role="status"
            aria-live="polite"
            data-testid="bead-draft-bar"
            className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] ${tokens.cardMuted}`}
          >
            <span className={`inline-flex items-center gap-1.5 font-medium ${tokens.textMuted}`}>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
              <span>{s.draftSaved}</span>
            </span>
            <button
              type="button"
              onClick={() => void handleClearDraft()}
              data-testid="bead-clear-draft-btn"
              className={`min-h-6 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${tokens.dangerGhost} ${tokens.focusRing}`}
            >
              {s.clearDraft}
            </button>
          </div>
        )}

        {/* 3-Column Desktop / Collapsible Mobile Workspace */}
        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[276px_minmax(0,1fr)_280px] xl:grid-cols-[288px_minmax(0,1fr)_296px]">
          {/* Left Column: Settings Sidebar (Collapsible Disclosure on <lg, Crisp Card on lg+) */}
          <section aria-label={s.settingsHeading} className={`rounded-2xl border ${tokens.card}`}>
            {/* Mobile Accordion Trigger (<lg) */}
            <button
              type="button"
              aria-expanded={mobileSettingsOpen}
              onClick={() => setMobileSettingsOpen((open) => !open)}
              data-testid="bead-mobile-settings-toggle"
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold lg:hidden ${tokens.text} ${tokens.focusRing}`}
            >
              <span>{s.settingsSummaryMobile}</span>
              <span aria-hidden="true" className={`transition-transform ${mobileSettingsOpen ? 'rotate-180' : ''}`}>
                ▾
              </span>
            </button>

            <div className={`${mobileSettingsOpen ? 'block' : 'hidden'} space-y-4 p-3.5 lg:block`}>
              <div className="hidden space-y-0.5 lg:block">
                <h2 className={`text-sm font-semibold tracking-tight ${tokens.text}`}>
                  {s.settingsHeading}
                </h2>
                <p className={`text-[11px] leading-snug ${tokens.textMuted}`}>
                  {s.dropHint.split('.')[0]}
                </p>
              </div>

              {/* Bead Brand Palette */}
              <div>
                <span className={`mb-1.5 block text-xs font-semibold ${tokens.textMuted}`}>
                  {s.brandLabel}
                </span>
                <div role="radiogroup" aria-label={s.brandLabel} className="grid grid-cols-2 gap-1.5">
                  {BEAD_BRAND_ORDER.map((brandId) => {
                    const spec = getBeadPalette(brandId)
                    const active = settings.brand === brandId
                    return (
                      <button
                        key={brandId}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`bead-brand-${brandId}`}
                        onClick={() => handleBrandChange(brandId)}
                        className={`min-h-8 rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${tokens.focusRing} ${
                          active ? tokens.pillActive : tokens.pillIdle
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Pegboard Size */}
              <div className="space-y-2">
                <SegmentedControl<'52' | '29' | 'custom'>
                  theme={theme}
                  label={s.boardSpecLabel}
                  value={boardSpecPreset}
                  options={[
                    { value: '52', label: s.boardMiniLabel },
                    { value: '29', label: s.boardMidiLabel },
                    { value: 'custom', label: s.boardCustomLabel },
                  ]}
                  onChange={(next) => {
                    if (next === '52') {
                      updateSettings((prev) => ({ ...prev, boardSize: 52, customBoardSize: false }))
                    } else if (next === '29') {
                      updateSettings((prev) => ({ ...prev, boardSize: 29, customBoardSize: false }))
                    } else {
                      updateSettings((prev) => ({ ...prev, customBoardSize: true }))
                    }
                  }}
                />

                {boardSpecPreset === 'custom' && (
                  <div className="flex items-center gap-2">
                    <label htmlFor={customBoardId} className={`text-xs ${tokens.textMuted}`}>
                      {s.boardCustomInputLabel}
                    </label>
                    <input
                      id={customBoardId}
                      type="number"
                      min={BEAD_MIN_BOARD_SIZE}
                      max={BEAD_MAX_BOARD_SIZE}
                      value={settings.boardSize}
                      onChange={(e) => {
                        const val = clampInt(Number(e.target.value), BEAD_MIN_BOARD_SIZE, BEAD_MAX_BOARD_SIZE)
                        updateSettings((prev) => ({ ...prev, boardSize: val, customBoardSize: true }))
                      }}
                      className={`w-20 rounded-lg border px-2 py-1 text-xs font-mono tabular-nums ${tokens.input}`}
                    />
                  </div>
                )}
              </div>

              {/* Grid Long Edge (16-208) + 1x / 2x / 3x Board Presets */}
              <div className="space-y-2">
                <SliderField
                  theme={theme}
                  label={s.gridLongEdgeLabel}
                  value={settings.longEdge}
                  min={BEAD_MIN_LONG_EDGE}
                  max={BEAD_MAX_LONG_EDGE}
                  unit={` ${s.boardCellsUnit}`}
                  onChange={(val) =>
                    updateSettings((prev) => ({
                      ...prev,
                      longEdge: clampInt(val, BEAD_MIN_LONG_EDGE, BEAD_MAX_LONG_EDGE),
                    }))
                  }
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {gridPresets.map((preset) => {
                    const active = settings.longEdge === preset.cells
                    return (
                      <button
                        key={preset.mult}
                        type="button"
                        aria-pressed={active}
                        data-testid={`bead-grid-preset-${preset.mult}x`}
                        onClick={() => updateSettings((prev) => ({ ...prev, longEdge: preset.cells }))}
                        className={`min-h-7 rounded-lg border px-1.5 py-1 text-center text-[11px] font-semibold tabular-nums transition-colors ${tokens.focusRing} ${
                          active ? tokens.pillActive : tokens.pillIdle
                        }`}
                      >
                        {s.gridPresetLabel(preset.mult, preset.cells)}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={customLongEdgeId} className={`text-[11px] font-medium ${tokens.textMuted}`}>
                    {s.gridCustomInputLabel}
                  </label>
                  <input
                    id={customLongEdgeId}
                    type="number"
                    min={BEAD_MIN_LONG_EDGE}
                    max={BEAD_MAX_LONG_EDGE}
                    value={settings.longEdge}
                    data-testid="bead-long-edge-input"
                    onChange={(e) => {
                      const val = clampInt(Number(e.target.value), BEAD_MIN_LONG_EDGE, BEAD_MAX_LONG_EDGE)
                      updateSettings((prev) => ({ ...prev, longEdge: val }))
                    }}
                    className={`w-20 rounded-lg border px-2 py-1 text-xs font-mono tabular-nums ${tokens.input}`}
                  />
                </div>
              </div>

              {/* Sampling Mode */}
              <SegmentedControl<BeadSamplingStyle>
                theme={theme}
                label={s.samplingModeLabel}
                value={settings.style}
                options={[
                  { value: 'illustration', label: s.samplingIllustration },
                  { value: 'photo', label: s.samplingPhoto },
                  { value: 'pixel', label: s.samplingPixel },
                ]}
                onChange={(next) => updateSettings((prev) => ({ ...prev, style: next }))}
              />

              {/* Max Colors (2-64) */}
              <div className="space-y-1.5">
                <SliderField
                  theme={theme}
                  label={s.maxColorsLabel}
                  value={settings.maxColors}
                  min={BEAD_MIN_COLORS}
                  max={BEAD_MAX_COLORS}
                  unit={` ${s.maxColorsUnit}`}
                  onChange={(val) =>
                    updateSettings((prev) => ({
                      ...prev,
                      maxColors: clampInt(val, BEAD_MIN_COLORS, BEAD_MAX_COLORS),
                    }))
                  }
                />
                <div className="flex justify-end">
                  <label htmlFor={maxColorsNumId} className="sr-only">
                    {s.maxColorsLabel}
                  </label>
                  <input
                    id={maxColorsNumId}
                    type="number"
                    min={BEAD_MIN_COLORS}
                    max={BEAD_MAX_COLORS}
                    value={settings.maxColors}
                    data-testid="bead-max-colors-input"
                    onChange={(e) => {
                      const val = clampInt(Number(e.target.value), BEAD_MIN_COLORS, BEAD_MAX_COLORS)
                      updateSettings((prev) => ({ ...prev, maxColors: val }))
                    }}
                    className={`w-16 rounded-lg border px-2 py-1 text-xs font-mono tabular-nums ${tokens.input}`}
                  />
                </div>
              </div>

              {/* Framing: Rotate 90°, Aspect Ratio, Square Crop Offset, Keep Alpha */}
              <div className={`space-y-2.5 border-t pt-3 ${tokens.border}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${tokens.textMuted}`}>{s.framingLabel}</span>
                  <button
                    type="button"
                    data-testid="bead-rotate-btn"
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        rotation: ((prev.rotation + 1) % 4) as 0 | 1 | 2 | 3,
                      }))
                    }
                    className={`inline-flex min-h-7 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
                  >
                    <span>{s.rotate90}</span>
                    {settings.rotation > 0 && (
                      <span className="font-mono text-accent-text">
                        {s.rotationBadge(settings.rotation * 90)}
                      </span>
                    )}
                  </button>
                </div>

                <SegmentedControl<'original' | 'square'>
                  theme={theme}
                  label={s.aspectLabel}
                  value={settings.aspect}
                  options={[
                    { value: 'original', label: s.aspectOriginal },
                    { value: 'square', label: s.aspectSquare },
                  ]}
                  onChange={(next) => updateSettings((prev) => ({ ...prev, aspect: next }))}
                />

                {settings.aspect === 'square' && (
                  <SliderField
                    theme={theme}
                    label={s.cropOffsetLabel}
                    value={settings.cropOffset}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(val) =>
                      updateSettings((prev) => ({ ...prev, cropOffset: clampInt(val, 0, 100) }))
                    }
                  />
                )}

                <label
                  htmlFor={keepAlphaId}
                  className={`flex min-h-8 cursor-pointer items-center gap-2 text-xs font-medium ${tokens.text}`}
                >
                  <input
                    id={keepAlphaId}
                    type="checkbox"
                    checked={settings.keepAlpha}
                    data-testid="bead-keep-alpha-checkbox"
                    onChange={(e) =>
                      updateSettings((prev) => ({ ...prev, keepAlpha: e.target.checked }))
                    }
                    className={`h-4 w-4 shrink-0 cursor-pointer rounded accent-accent ${tokens.focusRing}`}
                  />
                  <span>{s.keepAlphaLabel}</span>
                </label>
              </div>

              {/* Dual Local Background Removal */}
              <div className={`space-y-2.5 border-t pt-3 ${tokens.border}`}>
                <SegmentedControl<BeadBgRemovalMode>
                  theme={theme}
                  label={s.bgRemovalLabel}
                  value={settings.removeBgMode}
                  options={[
                    { value: 'none', label: s.bgModeNone },
                    { value: 'flood-fill', label: s.bgModeFloodFill },
                    { value: 'ai-portrait', label: s.bgModeAiPortrait },
                  ]}
                  onChange={(next) => {
                    if (next === 'ai-portrait') {
                      void handleRunAiPortraitCutout()
                    } else {
                      updateSettings((prev) => ({ ...prev, removeBgMode: next }))
                    }
                  }}
                />

                {settings.removeBgMode === 'flood-fill' && (
                  <SliderField
                    theme={theme}
                    label={s.floodToleranceLabel}
                    value={settings.floodFillTolerance}
                    min={0}
                    max={100}
                    onChange={(val) =>
                      updateSettings((prev) => ({
                        ...prev,
                        floodFillTolerance: clampInt(val, 0, 100),
                      }))
                    }
                  />
                )}

                {settings.removeBgMode === 'ai-portrait' || aiBusy || hasAiCacheForCurrent ? (
                  <div className={`space-y-2 rounded-xl border p-2.5 ${tokens.cardMuted}`}>
                    {aiStatusText ? (
                      <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs font-medium text-accent-text">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                        />
                        <span>{aiStatusText}</span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {settings.removeBgMode === 'ai-portrait' && hasAiCacheForCurrent ? (
                          <>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${tokens.badgePositive}`}>
                              {s.aiCutoutActive}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateSettings((prev) => ({ ...prev, removeBgMode: 'none' }))}
                              data-testid="bead-ai-off-btn"
                              className={`min-h-7 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${tokens.buttonSecondary} ${tokens.focusRing}`}
                            >
                              {s.aiCutoutOff}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAiCutoutCache(null)
                                updateSettings((prev) => ({ ...prev, removeBgMode: 'none' }))
                              }}
                              className={`min-h-7 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${tokens.dangerGhost} ${tokens.focusRing}`}
                            >
                              {s.aiCutoutClear}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={!sourceCanvas || aiBusy}
                            onClick={() => void handleRunAiPortraitCutout()}
                            data-testid="bead-ai-run-btn"
                            className={`min-h-8 w-full rounded-lg border px-3 py-1.5 text-xs font-semibold ${tokens.buttonSecondary} ${tokens.focusRing}`}
                          >
                            {s.aiCutoutRun}
                          </button>
                        )}
                      </div>
                    )}
                    <p className={`text-[11px] leading-relaxed ${tokens.textMuted}`}>{s.aiPrivacyNote}</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!sourceCanvas || aiBusy}
                    onClick={() => void handleRunAiPortraitCutout()}
                    data-testid="bead-ai-run-btn"
                    className={`min-h-8 w-full rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${tokens.buttonSecondary} ${tokens.focusRing}`}
                  >
                    {s.aiCutoutRun}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Center Column: Interactive 3D / Blueprint / Pixel-Edit Canvas */}
          <BeadPatternCanvas
            theme={theme}
            locale={locale}
            strings={s}
            brand={settings.brand}
            palette={palette}
            sourcePreviewUrl={sourcePreviewUrl}
            result={result}
            slice={activeSlice}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            boardIndex={safeBoardIndex}
            onBoardIndexChange={setBoardIndex}
            editTool={editTool}
            onEditToolChange={setEditTool}
            brushCode={effectiveBrushCode}
            onBrushCodeChange={setBrushCode}
            highlightCode={effectiveHighlightCode}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onPaintCell={handlePaintCell}
            onStrokeEnd={handleStrokeEnd}
            busy={heicDecoding || aiBusy}
          />

          {/* Right Column: Live BOM, Highlight, Swap/Merge, Out-of-Stock Exclude, Prep Checklist */}
          <BeadPatternBomSidebar
            theme={theme}
            locale={locale}
            strings={s}
            palette={palette}
            bom={activeSlice?.bom ?? []}
            totalBeads={activeSlice?.totalBeads ?? 0}
            emptyPegs={activeSlice?.emptyPegs ?? 0}
            boardCount={result?.boardCount ?? 1}
            boardsX={result?.boardsX ?? 1}
            boardsY={result?.boardsY ?? 1}
            highlightCode={lockedHighlight}
            excludedCodes={settings.excludedCodes}
            preparedCodes={preparedCodes}
            onToggleHighlight={(code) =>
              setLockedHighlight((prev) => (prev === code ? null : code))
            }
            onClearHighlight={() => setLockedHighlight(null)}
            onHoverColor={setHoveredBomCode}
            onMergeRareColors={handleMergeRareColors}
            onTogglePrepared={handleTogglePrepared}
            onResetPrepared={handleResetPrepared}
            onExcludeColor={handleExcludeColor}
            onRestoreExcluded={handleRestoreExcluded}
            onRestoreAllExcluded={handleRestoreAllExcluded}
            onSwapColor={handleSwapColor}
          />
        </div>
      </div>

      {/* Print-Only Clean Per-Board Construction Sheets (@media print via Tailwind print: utilities) */}
      {printSheets.length > 0 && (
        <div className="hidden print:block" data-testid="bead-print-sheets">
          {printSheets.map((sheet, index) => (
            <section
              key={sheet.id}
              className={index < printSheets.length - 1 ? 'break-after-page py-2' : 'py-2'}
            >
              <div className="mb-2 flex items-baseline justify-between border-b border-zinc-300 pb-1 text-black">
                <h2 className="text-sm font-bold">{sheet.title}</h2>
                {result && (
                  <span className="font-mono text-[11px]">
                    {s.printSheetMeta(palette.label, result.cols, result.rows, result.totalBeads)}
                  </span>
                )}
              </div>
              <img
                src={sheet.dataUrl}
                alt={sheet.title}
                className="mx-auto max-h-[92vh] w-full object-contain"
              />
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
