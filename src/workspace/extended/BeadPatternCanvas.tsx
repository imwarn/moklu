/**
 * [INPUT]: depends on react, BeadBrandId and BeadPaletteSpec from @/tools/beadPalettes, BeadBoardSlice and BeadPatternResult from @/tools/beadPatternEngine, renderBeadPreviewCanvas from @/tools/beadPatternRender, getWorkspaceThemeTokens from ../themeTokens, WorkspaceLocale and WorkspaceTheme from ../types, and BeadPatternStrings from ./locales/beadPattern
 * [OUTPUT]: exports BeadViewMode, BeadEditTool, BeadCellCoord, BeadPatternCanvasProps, and BeadPatternCanvas implementing segmented Original/3D Preview/Color-Code Blueprint tabs, multi-board selector, pixel touch-up toolbar (Inspect/Brush/Eraser/Eyedropper/Undo/Redo + brush color picker), wheel & pinch zoom, pan, 4-sided 5-unit rulers, 3D-to-Blueprint peg jump, and arrow-key cell stepping
 * [POS]: center interactive canvas and toolbar workspace for the Fuse-Bead Pattern Generator in src/workspace/extended
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { BeadBrandId, BeadPaletteSpec } from '@/tools/beadPalettes'
import type { BeadBoardSlice, BeadPatternResult } from '@/tools/beadPatternEngine'
import { renderBeadPreviewCanvas } from '@/tools/beadPatternRender'
import { getWorkspaceThemeTokens } from '../themeTokens'
import type { WorkspaceLocale, WorkspaceTheme } from '../types'
import type { BeadPatternStrings } from './locales/beadPattern'

export type BeadViewMode = 'original' | 'preview' | 'blueprint'
export type BeadEditTool = 'inspect' | 'brush' | 'eraser' | 'eyedropper'

export interface BeadCellCoord {
  /** Local column index within the active board slice (0-based). */
  col: number
  /** Local row index within the active board slice (0-based). */
  row: number
}

export interface BeadPatternCanvasProps {
  theme: WorkspaceTheme
  locale: WorkspaceLocale
  strings: BeadPatternStrings
  brand: BeadBrandId
  palette: BeadPaletteSpec
  sourcePreviewUrl: string | null
  result: BeadPatternResult | null
  slice: BeadBoardSlice | null
  viewMode: BeadViewMode
  onViewModeChange: (mode: BeadViewMode) => void
  boardIndex: number
  onBoardIndexChange: (index: number) => void
  editTool: BeadEditTool
  onEditToolChange: (tool: BeadEditTool) => void
  brushCode: string
  onBrushCodeChange: (code: string) => void
  highlightCode: string | null
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onPaintCell: (globalCol: number, globalRow: number, code: string, strokeStart: boolean) => void
  onStrokeEnd: () => void
  busy?: boolean
}

const BASE_CELL = 24
const MIN_ZOOM = 0.18
const MAX_ZOOM = 6.5

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z))
}

function getBoardLabel(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  if (index < letters.length) return letters[index]
  return `B${index + 1}`
}

function getLocalizedName(spec: { name: string; nameZh?: string }, locale: WorkspaceLocale): string {
  return locale === 'zh' && spec.nameZh ? spec.nameZh : spec.name
}

export function BeadPatternCanvas({
  theme,
  locale,
  strings: s,
  brand,
  palette,
  sourcePreviewUrl,
  result,
  slice,
  viewMode,
  onViewModeChange,
  boardIndex,
  onBoardIndexChange,
  editTool,
  onEditToolChange,
  brushCode,
  onBrushCodeChange,
  highlightCode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onPaintCell,
  onStrokeEnd,
  busy = false,
}: BeadPatternCanvasProps) {
  const tokens = getWorkspaceThemeTokens(theme)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const pickerRef = useRef<HTMLDivElement | null>(null)
  const pickerSearchId = useId()

  const [stageSize, setStageSize] = useState({ width: 640, height: 480 })
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 32, y: 32 })
  const [hoveredCell, setHoveredCell] = useState<BeadCellCoord | null>(null)
  const [selectedCell, setSelectedCell] = useState<BeadCellCoord | null>(null)
  const [spacePressed, setSpacePressed] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')

  // Pointer gesture state
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number; panX: number; panY: number } | null>(null)
  const dragPanRef = useRef<{ startX: number; startY: number; panX: number; panY: number; moved: boolean } | null>(null)
  const paintingRef = useRef<{ active: boolean; lastKey: string; started: boolean }>({
    active: false,
    lastKey: '',
    started: false,
  })
  const suppressAutoFitRef = useRef(false)

  // Cache rendered 3D preview offscreen canvas for smooth 60fps zoom/pan
  const previewBitmap = useMemo(() => {
    if (!slice || typeof document === 'undefined') return null
    try {
      return renderBeadPreviewCanvas(slice, brand, {
        highQuality: false,
        highlightCode: highlightCode ?? undefined,
      }) as HTMLCanvasElement
    } catch {
      return null
    }
  }, [slice, brand, highlightCode])

  const computeFitTransform = useCallback(
    (cols: number, rows: number, width: number, height: number) => {
      const margin = viewMode === 'blueprint' ? 76 : 36
      const availW = Math.max(80, width - margin)
      const availH = Math.max(80, height - margin)
      const worldW = Math.max(1, cols * BASE_CELL)
      const worldH = Math.max(1, rows * BASE_CELL)
      const fitZoom = clampZoom(Math.min(availW / worldW, availH / worldH))
      return {
        zoom: fitZoom,
        pan: {
          x: (width - worldW * fitZoom) / 2,
          y: (height - worldH * fitZoom) / 2,
        },
      }
    },
    [viewMode],
  )

  const handleFitToWindow = useCallback(() => {
    if (!slice) return
    const next = computeFitTransform(slice.cols, slice.rows, stageSize.width, stageSize.height)
    setZoom(next.zoom)
    setPan(next.pan)
  }, [computeFitTransform, slice, stageSize.height, stageSize.width])

  // Observe stage container size on client
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 40 && rect.height > 40) {
        setStageSize({ width: Math.round(rect.width), height: Math.round(rect.height) })
      }
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Auto-fit when slice dimensions or board index change (unless jumping to a specific peg)
  const sliceDimsKey = slice ? `${slice.cols}x${slice.rows}:${boardIndex}` : ''
  useEffect(() => {
    if (!slice || typeof window === 'undefined') return
    if (suppressAutoFitRef.current) {
      suppressAutoFitRef.current = false
      return
    }
    const cols = slice.cols
    const rows = slice.rows
    const rafId = window.requestAnimationFrame(() => {
      const next = computeFitTransform(cols, rows, stageSize.width, stageSize.height)
      setZoom(next.zoom)
      setPan(next.pan)
      setHoveredCell(null)
      setSelectedCell((prev) => {
        if (!prev) return null
        if (prev.col < cols && prev.row < rows) return prev
        return null
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [sliceDimsKey, stageSize.width, stageSize.height, computeFitTransform, slice])

  // Track Spacebar for temporary pan mode + Escape to close brush picker
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const inField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)

      if (e.key === 'Escape' && pickerOpen) {
        setPickerOpen(false)
        return
      }
      if (!inField && e.code === 'Space') {
        setSpacePressed(true)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [pickerOpen])

  // Close brush color picker on outside click
  useEffect(() => {
    if (!pickerOpen || typeof document === 'undefined') return
    const onPointerDown = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [pickerOpen])

  // Screen-to-cell mapping
  const screenToCell = useCallback(
    (clientX: number, clientY: number): BeadCellCoord | null => {
      const canvas = canvasRef.current
      if (!canvas || !slice) return null
      const rect = canvas.getBoundingClientRect()
      const sx = clientX - rect.left
      const sy = clientY - rect.top
      const wx = (sx - pan.x) / zoom
      const wy = (sy - pan.y) / zoom
      const col = Math.floor(wx / BASE_CELL)
      const row = Math.floor(wy / BASE_CELL)
      if (col < 0 || row < 0 || col >= slice.cols || row >= slice.rows) return null
      return { col, row }
    },
    [pan.x, pan.y, slice, zoom],
  )

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, cx: number, cy: number) => {
      const nextZoom = clampZoom(nextZoomRaw)
      setZoom((prevZoom) => {
        const ratio = nextZoom / prevZoom
        setPan((prevPan) => ({
          x: cx - (cx - prevPan.x) * ratio,
          y: cy - (cy - prevPan.y) * ratio,
        }))
        return nextZoom
      })
    },
    [],
  )

  // Non-passive wheel listener for smooth cursor-centered zoom
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || viewMode === 'original') return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14
      zoomAtPoint(zoom * factor, cx, cy)
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [viewMode, zoom, zoomAtPoint])

  const jumpToBlueprintCell = useCallback(
    (cell: BeadCellCoord) => {
      if (!slice) return
      const fit = computeFitTransform(slice.cols, slice.rows, stageSize.width, stageSize.height)
      const targetZoom = clampZoom(Math.max(fit.zoom * 2.2, 1.55))
      const targetPanX = stageSize.width / 2 - (cell.col + 0.5) * BASE_CELL * targetZoom
      const targetPanY = stageSize.height / 2 - (cell.row + 0.5) * BASE_CELL * targetZoom
      suppressAutoFitRef.current = true
      setSelectedCell(cell)
      setHoveredCell(cell)
      setZoom(targetZoom)
      setPan({ x: targetPanX, y: targetPanY })
      onViewModeChange('blueprint')
    },
    [computeFitTransform, onViewModeChange, slice, stageSize.height, stageSize.width],
  )

  // Render interactive 3D Preview or Color-Code Blueprint on HTML5 canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !slice || viewMode === 'original') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
    const w = Math.max(1, stageSize.width)
    const h = Math.max(1, stageSize.height)
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const isDark = theme === 'dark'
    ctx.fillStyle = isDark ? '#0e0e11' : '#f4f4f5'
    ctx.fillRect(0, 0, w, h)

    const worldW = slice.cols * BASE_CELL
    const worldH = slice.rows * BASE_CELL
    const cellPx = BASE_CELL * zoom

    // Draw subtle board mat shadow
    ctx.save()
    ctx.fillStyle = isDark ? '#18181b' : '#ffffff'
    ctx.strokeStyle = isDark ? '#27272a' : '#d4d4d8'
    ctx.lineWidth = 1
    ctx.fillRect(pan.x, pan.y, worldW * zoom, worldH * zoom)
    ctx.strokeRect(pan.x - 0.5, pan.y - 0.5, worldW * zoom + 1, worldH * zoom + 1)
    ctx.restore()

    if (viewMode === 'preview') {
      if (previewBitmap) {
        ctx.imageSmoothingEnabled = zoom < 1.5
        ctx.drawImage(previewBitmap, pan.x, pan.y, worldW * zoom, worldH * zoom)
      }
    } else if (viewMode === 'blueprint') {
      // Visible cell bounds culling for crisp 60fps even on 208x208 grids
      const cStart = Math.max(0, Math.floor(-pan.x / cellPx) - 1)
      const cEnd = Math.min(slice.cols - 1, Math.ceil((w - pan.x) / cellPx) + 1)
      const rStart = Math.max(0, Math.floor(-pan.y / cellPx) - 1)
      const rEnd = Math.min(slice.rows - 1, Math.ceil((h - pan.y) / cellPx) + 1)

      const showLabels = cellPx >= 15
      const fontSize = Math.max(8, Math.min(13, Math.floor(cellPx * 0.34)))
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      for (let r = rStart; r <= rEnd; r += 1) {
        const rowArr = slice.grid[r]
        const py = pan.y + r * cellPx
        for (let c = cStart; c <= cEnd; c += 1) {
          const code = rowArr?.[c] ?? ''
          const px = pan.x + c * cellPx
          if (!code) {
            // Empty peg dot
            ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7'
            ctx.beginPath()
            ctx.arc(px + cellPx / 2, py + cellPx / 2, Math.max(1.2, cellPx * 0.1), 0, Math.PI * 2)
            ctx.fill()
            continue
          }
          const spec = palette.byCode[code]
          const dimmed = Boolean(highlightCode && highlightCode !== code)
          ctx.globalAlpha = dimmed ? 0.16 : 1
          ctx.fillStyle = spec ? spec.hex : '#9ca3af'
          ctx.fillRect(px, py, cellPx, cellPx)

          if (showLabels) {
            ctx.fillStyle = spec?.dark ? '#ffffff' : '#18181b'
            ctx.fillText(code, px + cellPx / 2, py + cellPx / 2 + 0.5, cellPx - 2)
          }
        }
      }
      ctx.globalAlpha = 1

      // Cell grid lines
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(24,24,27,0.14)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let c = cStart; c <= cEnd + 1; c += 1) {
        const x = Math.round(pan.x + c * cellPx) + 0.5
        ctx.moveTo(x, pan.y + rStart * cellPx)
        ctx.lineTo(x, pan.y + (rEnd + 1) * cellPx)
      }
      for (let r = rStart; r <= rEnd + 1; r += 1) {
        const y = Math.round(pan.y + r * cellPx) + 0.5
        ctx.moveTo(pan.x + cStart * cellPx, y)
        ctx.lineTo(pan.x + (cEnd + 1) * cellPx, y)
      }
      ctx.stroke()

      // Every-5-unit major guide lines
      ctx.strokeStyle = isDark ? 'rgba(96,165,250,0.45)' : 'rgba(37,99,235,0.35)'
      ctx.lineWidth = 1.25
      ctx.beginPath()
      for (let c = 5; c < slice.cols; c += 5) {
        if (c < cStart || c > cEnd + 1) continue
        const x = Math.round(pan.x + c * cellPx) + 0.5
        ctx.moveTo(x, pan.y)
        ctx.lineTo(x, pan.y + worldH * zoom)
      }
      for (let r = 5; r < slice.rows; r += 5) {
        if (r < rStart || r > rEnd + 1) continue
        const y = Math.round(pan.y + r * cellPx) + 0.5
        ctx.moveTo(pan.x, y)
        ctx.lineTo(pan.x + worldW * zoom, y)
      }
      ctx.stroke()

      // 4-sided 5-unit coordinate rulers (top, bottom, left, right)
      const rulerFont = Math.max(9, Math.min(11, Math.round(cellPx * 0.42)))
      ctx.font = `600 ${rulerFont}px ui-monospace, SFMono-Regular, Menlo, monospace`
      ctx.fillStyle = isDark ? '#93c5fd' : '#1d4ed8'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      const step = cellPx < 10 ? 10 : 5
      for (let c = 0; c < slice.cols; c += 1) {
        const labelNum = slice.dx + c + 1
        if (c === 0 || (c + 1) % step === 0 || c === slice.cols - 1) {
          const cx = pan.x + (c + 0.5) * cellPx
          if (cx >= -20 && cx <= w + 20) {
            ctx.fillText(String(labelNum), cx, pan.y - 12)
            ctx.fillText(String(labelNum), cx, pan.y + worldH * zoom + 13)
          }
        }
      }
      for (let r = 0; r < slice.rows; r += 1) {
        const labelNum = slice.dy + r + 1
        if (r === 0 || (r + 1) % step === 0 || r === slice.rows - 1) {
          const cy = pan.y + (r + 0.5) * cellPx
          if (cy >= -20 && cy <= h + 20) {
            ctx.textAlign = 'right'
            ctx.fillText(String(labelNum), pan.x - 7, cy)
            ctx.textAlign = 'left'
            ctx.fillText(String(labelNum), pan.x + worldW * zoom + 7, cy)
          }
        }
      }
      ctx.textAlign = 'center'
    }

    // Orange pegboard seam lines when viewing Full Pattern across multiple boards
    if (result && boardIndex < 0 && result.boardCount > 1) {
      const bSize = result.boardSize
      ctx.strokeStyle = '#e5541f'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let c = bSize; c < slice.cols; c += bSize) {
        const x = Math.round(pan.x + c * cellPx) + 0.5
        ctx.moveTo(x, pan.y)
        ctx.lineTo(x, pan.y + worldH * zoom)
      }
      for (let r = bSize; r < slice.rows; r += bSize) {
        const y = Math.round(pan.y + r * cellPx) + 0.5
        ctx.moveTo(pan.x, y)
        ctx.lineTo(pan.x + worldW * zoom, y)
      }
      ctx.stroke()
    }

    // Selected cell crosshair + Signal Orange outline
    if (selectedCell && selectedCell.col < slice.cols && selectedCell.row < slice.rows) {
      const sx = pan.x + selectedCell.col * cellPx
      const sy = pan.y + selectedCell.row * cellPx

      if (viewMode === 'blueprint') {
        ctx.fillStyle = 'rgba(229, 84, 31, 0.10)'
        ctx.fillRect(pan.x, sy, worldW * zoom, cellPx)
        ctx.fillRect(sx, pan.y, cellPx, worldH * zoom)
      }

      ctx.strokeStyle = '#e5541f'
      ctx.lineWidth = 2.5
      ctx.strokeRect(sx + 1, sy + 1, Math.max(2, cellPx - 2), Math.max(2, cellPx - 2))
    }

    // Hovered cell highlight outline
    if (
      hoveredCell &&
      hoveredCell.col < slice.cols &&
      hoveredCell.row < slice.rows &&
      (!selectedCell || hoveredCell.col !== selectedCell.col || hoveredCell.row !== selectedCell.row)
    ) {
      const hx = pan.x + hoveredCell.col * cellPx
      const hy = pan.y + hoveredCell.row * cellPx
      ctx.strokeStyle = isDark ? '#f4f4f5' : '#18181b'
      ctx.lineWidth = 1.75
      ctx.strokeRect(hx + 1, hy + 1, Math.max(2, cellPx - 2), Math.max(2, cellPx - 2))
    }

    ctx.restore()
  }, [
    boardIndex,
    highlightCode,
    hoveredCell,
    palette.byCode,
    pan.x,
    pan.y,
    previewBitmap,
    result,
    selectedCell,
    slice,
    stageSize.height,
    stageSize.width,
    theme,
    viewMode,
    zoom,
  ])

  const applyToolToCell = useCallback(
    (cell: BeadCellCoord, isStart: boolean) => {
      if (!slice) return
      const globalCol = slice.dx + cell.col
      const globalRow = slice.dy + cell.row
      if (editTool === 'brush') {
        if (!brushCode) return
        onPaintCell(globalCol, globalRow, brushCode, isStart)
      } else if (editTool === 'eraser') {
        onPaintCell(globalCol, globalRow, '', isStart)
      } else if (editTool === 'eyedropper') {
        const picked = slice.grid[cell.row]?.[cell.col] ?? ''
        if (picked) {
          onBrushCodeChange(picked)
          onEditToolChange('brush')
        }
      }
    },
    [brushCode, editTool, onBrushCodeChange, onEditToolChange, onPaintCell, slice],
  )

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (viewMode === 'original' || !slice) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    // Two-finger pinch zoom start
    if (pointersRef.current.size === 2) {
      dragPanRef.current = null
      paintingRef.current.active = false
      const [p1, p2] = Array.from(pointersRef.current.values())
      const rect = e.currentTarget.getBoundingClientRect()
      pinchStartRef.current = {
        dist: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
        zoom,
        midX: (p1.x + p2.x) / 2 - rect.left,
        midY: (p1.y + p2.y) / 2 - rect.top,
        panX: pan.x,
        panY: pan.y,
      }
      return
    }

    const isPanGesture = e.button === 1 || spacePressed || editTool === 'inspect'
    if (isPanGesture) {
      dragPanRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        panX: pan.x,
        panY: pan.y,
        moved: false,
      }
      return
    }

    const cell = screenToCell(e.clientX, e.clientY)
    if (cell) {
      setSelectedCell(cell)
      setHoveredCell(cell)
      if (editTool === 'brush' || editTool === 'eraser') {
        paintingRef.current = {
          active: true,
          lastKey: `${cell.col},${cell.row}`,
          started: true,
        }
        applyToolToCell(cell, true)
      } else if (editTool === 'eyedropper') {
        applyToolToCell(cell, true)
      }
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (viewMode === 'original' || !slice) return

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }

    // Pinch zoom move
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values())
      const rect = e.currentTarget.getBoundingClientRect()
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1
      const midX = (p1.x + p2.x) / 2 - rect.left
      const midY = (p1.y + p2.y) / 2 - rect.top
      const nextZoom = clampZoom(pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist))
      const ratio = nextZoom / pinchStartRef.current.zoom
      setZoom(nextZoom)
      setPan({
        x: midX - (pinchStartRef.current.midX - pinchStartRef.current.panX) * ratio,
        y: midY - (pinchStartRef.current.midY - pinchStartRef.current.panY) * ratio,
      })
      return
    }

    if (dragPanRef.current) {
      const dx = e.clientX - dragPanRef.current.startX
      const dy = e.clientY - dragPanRef.current.startY
      if (Math.hypot(dx, dy) > 4) {
        dragPanRef.current.moved = true
      }
      setPan({
        x: dragPanRef.current.panX + dx,
        y: dragPanRef.current.panY + dy,
      })
      return
    }

    const cell = screenToCell(e.clientX, e.clientY)
    setHoveredCell(cell)

    if (paintingRef.current.active && cell) {
      const key = `${cell.col},${cell.row}`
      if (key !== paintingRef.current.lastKey) {
        paintingRef.current.lastKey = key
        applyToolToCell(cell, false)
      }
    }
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null
    }

    if (dragPanRef.current) {
      const wasClick = !dragPanRef.current.moved
      dragPanRef.current = null
      if (wasClick && editTool === 'inspect' && !spacePressed) {
        const cell = screenToCell(e.clientX, e.clientY)
        if (cell) {
          setSelectedCell(cell)
          if (viewMode === 'preview') {
            jumpToBlueprintCell(cell)
          }
        }
      }
      return
    }

    if (paintingRef.current.active) {
      paintingRef.current.active = false
      paintingRef.current.started = false
      onStrokeEnd()
    }
  }

  // Arrow-key cell stepping on focused canvas stage
  const handleStageKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!slice || viewMode === 'original') return
    let dCol = 0
    let dRow = 0
    if (e.key === 'ArrowRight') dCol = 1
    else if (e.key === 'ArrowLeft') dCol = -1
    else if (e.key === 'ArrowDown') dRow = 1
    else if (e.key === 'ArrowUp') dRow = -1
    else return

    e.preventDefault()
    const base = selectedCell ?? hoveredCell ?? { col: 0, row: 0 }
    const nextCol = Math.max(0, Math.min(slice.cols - 1, base.col + dCol))
    const nextRow = Math.max(0, Math.min(slice.rows - 1, base.row + dRow))
    const nextCell = { col: nextCol, row: nextRow }
    setSelectedCell(nextCell)
    setHoveredCell(nextCell)

    // Keep stepped cell smoothly inside viewport
    const cellPx = BASE_CELL * zoom
    const sx = pan.x + (nextCol + 0.5) * cellPx
    const sy = pan.y + (nextRow + 0.5) * cellPx
    const pad = 44
    let nextPanX = pan.x
    let nextPanY = pan.y
    if (sx < pad) nextPanX += pad - sx
    else if (sx > stageSize.width - pad) nextPanX -= sx - (stageSize.width - pad)
    if (sy < pad) nextPanY += pad - sy
    else if (sy > stageSize.height - pad) nextPanY -= sy - (stageSize.height - pad)
    if (nextPanX !== pan.x || nextPanY !== pan.y) {
      setPan({ x: nextPanX, y: nextPanY })
    }
  }

  // Accessible view tabs keyboard navigation
  const viewTabs: Array<{ id: BeadViewMode; label: string }> = [
    { id: 'original', label: s.viewOriginal },
    { id: 'preview', label: s.viewPreview3d },
    { id: 'blueprint', label: s.viewBlueprint },
  ]
  const activeTabIdx = Math.max(0, viewTabs.findIndex((t) => t.id === viewMode))

  const handleTabKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % viewTabs.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + viewTabs.length) % viewTabs.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = viewTabs.length - 1
    if (nextIdx === null) return
    e.preventDefault()
    onViewModeChange(viewTabs[nextIdx].id)
    tabRefs.current[nextIdx]?.focus()
  }

  // Active readout cell (hover takes precedence over selected)
  const activeCell = hoveredCell ?? selectedCell
  const activeCellCode = activeCell && slice ? (slice.grid[activeCell.row]?.[activeCell.col] ?? '') : ''
  const activeCellSpec = activeCellCode ? palette.byCode[activeCellCode] : undefined

  const brushSpec = palette.byCode[brushCode] ?? palette.colors[0]
  const filteredBrushColors = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase()
    const bomSet = new Set(result?.bom.map((b) => b.code) ?? [])
    const ordered = [...palette.colors].sort((a, b) => {
      const aIn = bomSet.has(a.code) ? 0 : 1
      const bIn = bomSet.has(b.code) ? 0 : 1
      return aIn - bIn
    })
    if (!q) return ordered.slice(0, 72)
    return ordered.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.nameZh ? c.nameZh.toLowerCase().includes(q) : false),
    )
  }, [palette.colors, pickerQuery, result?.bom])

  const boardOptions = useMemo(() => {
    const count = result?.boardCount ?? 1
    return Array.from({ length: count }, (_, i) => ({
      index: i,
      label: getBoardLabel(i),
    }))
  }, [result?.boardCount])

  const cursorClass =
    viewMode === 'original'
      ? 'cursor-default'
      : spacePressed || editTool === 'inspect'
        ? 'cursor-grab active:cursor-grabbing'
        : 'cursor-crosshair'

  return (
    <div className={`flex min-w-0 flex-col rounded-2xl border ${tokens.card}`}>
      {/* Top Bar: View Mode Tabs + Board Scope */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 ${tokens.border}`}>
        <div
          role="tablist"
          aria-label={s.viewTablistLabel}
          className={`inline-flex items-center rounded-xl border p-0.5 ${tokens.tabBar}`}
        >
          {viewTabs.map((tab, idx) => {
            const active = tab.id === viewMode
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el
                }}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={idx === activeTabIdx ? 0 : -1}
                data-testid={`bead-view-tab-${tab.id}`}
                onClick={() => onViewModeChange(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${tokens.focusRing} ${
                  active ? tokens.tabActive : tokens.tabIdle
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Board Scope Selector */}
        {result && result.boardCount > 1 && (
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label={s.boardScopeLabel}>
            <button
              type="button"
              aria-pressed={boardIndex < 0}
              onClick={() => onBoardIndexChange(-1)}
              data-testid="bead-board-all"
              className={`min-h-7 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
                boardIndex < 0 ? tokens.pillActive : tokens.pillIdle
              }`}
            >
              {s.boardScopeAll}
            </button>
            {boardOptions.map((b) => (
              <button
                key={b.index}
                type="button"
                aria-pressed={boardIndex === b.index}
                onClick={() => onBoardIndexChange(b.index)}
                data-testid={`bead-board-${b.label}`}
                className={`min-h-7 min-w-7 rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${tokens.focusRing} ${
                  boardIndex === b.index ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pixel Touch-Up Toolbar */}
      <div
        role="toolbar"
        aria-label={s.editToolbarLabel}
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${tokens.border} ${tokens.cardMuted}`}
      >
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'inspect', label: s.toolInspect },
              { id: 'brush', label: s.toolBrush },
              { id: 'eraser', label: s.toolEraser },
              { id: 'eyedropper', label: s.toolEyedropper },
            ] as const
          ).map((item) => {
            const active = editTool === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                data-testid={`bead-tool-${item.id}`}
                onClick={() => {
                  onEditToolChange(item.id)
                  if (item.id !== 'inspect' && viewMode === 'original') {
                    onViewModeChange('blueprint')
                  }
                }}
                className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${tokens.focusRing} ${
                  active ? tokens.pillActive : tokens.pillIdle
                }`}
              >
                {item.label}
              </button>
            )
          })}

          {/* Brush Color Swatch Picker */}
          <div ref={pickerRef} className="relative ml-1">
            <button
              type="button"
              aria-expanded={pickerOpen}
              aria-label={`${s.brushColorLabel}: ${brushSpec?.code ?? ''}`}
              data-testid="bead-brush-color-trigger"
              onClick={() => setPickerOpen((open) => !open)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                style={{ backgroundColor: brushSpec?.hex ?? '#e5541f' }}
              />
              <span className="font-mono">{brushSpec?.code ?? ''}</span>
            </button>

            {pickerOpen && (
              <div
                data-testid="bead-brush-picker-popover"
                className={`absolute left-0 top-full z-30 mt-1.5 w-64 rounded-xl border p-2.5 shadow-xl ${tokens.card}`}
              >
                <div className={`mb-1.5 text-[11px] font-semibold ${tokens.textMuted}`}>
                  {s.brushPickerTitle}
                </div>
                <label htmlFor={pickerSearchId} className="sr-only">
                  {s.brushPickerTitle}
                </label>
                <input
                  id={pickerSearchId}
                  type="search"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder={s.brushPickerSearch}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${tokens.input}`}
                />
                <div className="mt-2 grid max-h-48 grid-cols-4 gap-1 overflow-y-auto pr-0.5">
                  {filteredBrushColors.length === 0 ? (
                    <p className={`col-span-4 py-3 text-center text-[11px] ${tokens.textMuted}`}>
                      {s.brushPickerEmpty}
                    </p>
                  ) : (
                    filteredBrushColors.map((spec) => {
                      const active = spec.code === brushCode
                      return (
                        <button
                          key={spec.code}
                          type="button"
                          onClick={() => {
                            onBrushCodeChange(spec.code)
                            onEditToolChange('brush')
                            setPickerOpen(false)
                          }}
                          title={`${spec.code} · ${getLocalizedName(spec, locale)}`}
                          className={`flex min-h-8 flex-col items-center justify-center rounded-lg border p-1 text-[10px] font-mono font-bold transition-transform ${tokens.focusRing} ${
                            active ? tokens.accentRing : tokens.border
                          }`}
                          style={{
                            backgroundColor: spec.hex,
                            color: spec.dark ? '#ffffff' : '#18181b',
                          }}
                        >
                          {spec.code}
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            data-testid="bead-undo-btn"
            title={`${s.undo} (Ctrl/Cmd+Z)`}
            className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tokens.buttonSecondary} ${tokens.focusRing}`}
          >
            {s.undo}
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            data-testid="bead-redo-btn"
            title={`${s.redo} (Ctrl/Cmd+Shift+Z)`}
            className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tokens.buttonSecondary} ${tokens.focusRing}`}
          >
            {s.redo}
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Viewport */}
      <div
        ref={stageRef}
        tabIndex={viewMode === 'original' ? -1 : 0}
        role="region"
        aria-label={s.canvasRegionLabel}
        onKeyDown={handleStageKeyDown}
        data-testid="bead-canvas-stage"
        className={`relative h-[420px] w-full overflow-hidden select-none sm:h-[500px] lg:h-[560px] ${tokens.stage} ${tokens.focusRing}`}
      >
        {busy && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tokens.busyPill}`}
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            <span>{s.computingLabel}</span>
          </div>
        )}

        {viewMode === 'original' ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            {sourcePreviewUrl ? (
              <img
                src={sourcePreviewUrl}
                alt={s.viewOriginal}
                className="max-h-full max-w-full rounded-lg border border-border object-contain shadow-xs"
              />
            ) : (
              <p className={`text-xs ${tokens.textMuted}`}>{s.cellReadoutEmpty}</p>
            )}
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            data-testid="bead-interactive-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              if (!paintingRef.current.active) {
                setHoveredCell(null)
              }
            }}
            style={{ touchAction: 'none' }}
            className={`block h-full w-full ${cursorClass}`}
          />
        )}

      </div>

      {/* Live Cell Readout, Zoom Controls & Hints Footer */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs ${tokens.border}`}
      >
        <div role="status" aria-live="polite" data-testid="bead-cell-readout" className="flex min-w-0 flex-1 items-center gap-2">
          {!slice ? (
            <span className={`truncate ${tokens.textMuted}`}>{s.cellReadoutEmpty}</span>
          ) : activeCell ? (
            <>
              {activeCellSpec ? (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                  style={{ backgroundColor: activeCellSpec.hex }}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded-full border border-dashed border-zinc-400"
                />
              )}
              <span className={`shrink-0 font-mono font-bold ${tokens.text}`}>
                {activeCellSpec ? activeCellSpec.code : s.cellEmptyPeg}
              </span>
              {activeCellSpec && (
                <span className={`truncate ${tokens.textMuted}`}>{getLocalizedName(activeCellSpec, locale)}</span>
              )}
              <span className={`shrink-0 font-mono tabular-nums ${tokens.textMuted}`}>
                · {s.cellCoords(slice.dy + activeCell.row + 1, slice.dx + activeCell.col + 1)}
              </span>
            </>
          ) : (
            <span className={`truncate ${tokens.textMuted}`} title={s.keyboardHint}>
              {viewMode === 'preview' ? s.jumpHint : s.cellReadoutIdle}
            </span>
          )}
        </div>

        {/* Docked Zoom Controls (keeps all 4 coordinate rulers unobstructed) */}
        {viewMode !== 'original' && slice ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={s.zoomOut}
              onClick={() => zoomAtPoint(zoom / 1.25, stageSize.width / 2, stageSize.height / 2)}
              data-testid="bead-zoom-out"
              className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              −
            </button>
            <span className={`min-w-11 text-center font-mono text-[11px] font-semibold tabular-nums ${tokens.text}`}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label={s.zoomIn}
              onClick={() => zoomAtPoint(zoom * 1.25, stageSize.width / 2, stageSize.height / 2)}
              data-testid="bead-zoom-in"
              className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              +
            </button>
            <button
              type="button"
              onClick={handleFitToWindow}
              data-testid="bead-zoom-fit"
              className={`ml-0.5 min-h-7 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${tokens.buttonSecondary} ${tokens.focusRing}`}
            >
              {s.zoomFit}
            </button>
          </div>
        ) : (
          <span className={`hidden text-[11px] sm:inline ${tokens.textMuted}`}>{s.keyboardHint}</span>
        )}
      </div>
    </div>
  )
}
