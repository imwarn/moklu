/**
 * [INPUT]: depends on react (useEffect, useLayoutEffect, useRef, useState), createPortal from react-dom, konva type, useEditorStore from @/store, useBrandColors from @/hooks/useBrandColors, FillValue/GroupLayer/Layer/TextLayer types from @/types, useRichTextEditor and RichTextToolbar from @/components/text, STUDIO_POPOVER_CLS from @/components/ui/studioTokens, resolveFill from @/utils/brandColors, canvas format/locale helpers from @/utils/canvasFormats, and DEFAULT_TEXT_WIDTH from @/utils/textRendering
 * [OUTPUT]: exports CanvasTextEditor component projecting a body-portaled, transform-aligned, luminance-aware contentEditable overlay over the active Konva TextNode and portaling RichTextToolbar into the visible properties panel or a floating mobile fallback
 * [POS]: sole in-canvas WYSIWYG text editor in src/components/canvas; mounted by StageCanvas when editingTextId is set, hiding the underlying TextNode during edits
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type Konva from 'konva'
import { useEditorStore } from '@/store'
import { useBrandColors } from '@/hooks/useBrandColors'
import type { FillValue, GroupLayer, Layer, TextLayer } from '@/types'
import { useRichTextEditor } from '@/components/text/useRichTextEditor'
import { RichTextToolbar } from '@/components/text/RichTextToolbar'
import { STUDIO_POPOVER_CLS } from '@/components/ui/studioTokens'
import { resolveFill } from '@/utils/brandColors'
import {
  applyCanvasFormatToGroup,
  applyLocaleAdjustToGroup,
  getFormatScaleFactor,
  getProjectBaseFormat,
} from '@/utils/canvasFormats'
import { DEFAULT_TEXT_WIDTH } from '@/utils/textRendering'

// ─────────────────────────────────────────────────────────────────────────────
// In-canvas WYSIWYG text editor. Mounted by StageCanvas when editingTextId is
// set (canvas double-click or the panel's "Edit text" button). Renders a
// contentEditable overlay aligned with the hidden Konva node (position / scale
// / rotation aware) plus the style toolbar. This is THE text editor — the
// properties panel only offers a button that opens it.
// ─────────────────────────────────────────────────────────────────────────────

interface CanvasTextEditorProps {
  stageRef: React.RefObject<Konva.Stage | null>
}

interface Placement {
  x: number
  y: number
  scale: number
  rotation: number
}

/** Extract a representative CSS hex/color string for solid or gradient fills. */
function resolveEditableTextColor(fill: FillValue): string {
  if (typeof fill === 'string') return fill
  if (fill && 'stops' in fill && fill.stops.length > 0) return fill.stops[0].color
  return '#18181B'
}

/** Pick a contrast-preserving editing scrim based on text ink luminance. */
function resolveEditorScrim(color: string): string {
  const clean = color.trim().replace(/^#/, '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 'rgba(0,0,0,0.22)'
  const [r, g, b] = [0, 2, 4].map((o) => {
    const c = parseInt(full.slice(o, o + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance < 0.45 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)'
}

function isSlotVisible(el: HTMLElement | null): el is HTMLElement {
  if (!el || typeof window === 'undefined') return false
  if (el.offsetParent === null) return false
  if (el.closest('[aria-hidden="true"]') !== null) return false
  const style = window.getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

/** Find a text layer (top-level or group child) and its parent group, if any */
function findTextLayer(
  layers: Layer[],
  layerId: string,
): { layer: TextLayer; parentGroup: GroupLayer | null } | null {
  for (const layer of layers) {
    if (layer.id === layerId) {
      return layer.type === 'text' ? { layer, parentGroup: null } : null
    }
    if (layer.type === 'group') {
      const child = layer.children.find((c) => c.id === layerId)
      if (child) {
        return child.type === 'text' ? { layer: child, parentGroup: layer } : null
      }
    }
  }
  return null
}

export function CanvasTextEditor({ stageRef }: CanvasTextEditorProps) {
  const editingTextId = useEditorStore((s) => s.editingTextId)
  const stopTextEdit = useEditorStore((s) => s.stopTextEdit)
  const settings = useEditorStore((s) => s.project.settings)
  const slideGroups = useEditorStore((s) => s.project.slideGroups)
  const activeSlideGroupId = useEditorStore((s) => s.activeSlideGroupId)
  const activeLocale = useEditorStore((s) => s.activeLocale)
  const activeCanvasFormat = useEditorStore((s) => s.activeCanvasFormat)
  // Subscribe to viewport so the overlay follows zoom / pan
  const zoom = useEditorStore((s) => s.zoom)
  const viewportX = useEditorStore((s) => s.viewportX)
  const viewportY = useEditorStore((s) => s.viewportY)

  // Resolve the active format so the overlay aligns with what the canvas renders.
  // Content edits still flow to the shared base via updateLayer's format routing.
  const rawGroup = slideGroups.find((g) => g.id === activeSlideGroupId)
  const baseFormat = getProjectBaseFormat({ settings })
  const group = rawGroup
    ? applyLocaleAdjustToGroup(
        applyCanvasFormatToGroup(rawGroup, activeCanvasFormat, baseFormat, settings.customFormats),
        activeLocale,
        activeCanvasFormat,
        settings.defaultLocale,
        getFormatScaleFactor(rawGroup, activeCanvasFormat, baseFormat, settings.customFormats),
      )
    : undefined
  const found = editingTextId && group ? findTextLayer(group.layers, editingTextId) : null
  const layerId = found?.layer.id

  // Stop editing if the layer disappeared (undo, slide switch, deletion)
  useEffect(() => {
    if (editingTextId && !found) stopTextEdit()
  }, [editingTextId, found, stopTextEdit])

  // ── Overlay placement from the Konva node's absolute transform ────────────
  // Local (0,0) maps to the box top-left (offsetX/offsetY shift the origin),
  // already in stage-container pixel space (stage scale + position applied).
  // Computed in a layout effect (refs must not be read during render). The
  // editor box is only mounted once the placement is known, so the editor's
  // own mount effects (content sync, focus) run with the DOM in place.
  const [placement, setPlacement] = useState<Placement | null>(null)
  const layerX = found?.layer.x
  const layerY = found?.layer.y
  const layerRotation = found?.layer.rotation
  useLayoutEffect(() => {
    let next: Placement | null = null
    const stage = stageRef.current
    const node = layerId ? stage?.findOne(`#layer-${layerId}`) : null
    if (node && stage) {
      const stageRect = stage.container().getBoundingClientRect()
      const d = node.getAbsoluteTransform().decompose()
      const p = node.getAbsoluteTransform().point({ x: 0, y: 0 })
      next = { x: stageRect.left + p.x, y: stageRect.top + p.y, scale: d.scaleX, rotation: d.rotation }
    }
    setPlacement(next)
  }, [stageRef, layerId, layerX, layerY, layerRotation, zoom, viewportX, viewportY])

  if (!found || !placement) return null
  return (
    <CanvasTextEditorBox
      key={found.layer.id}
      layer={found.layer}
      parentGroup={found.parentGroup}
      placement={placement}
    />
  )
}

function CanvasTextEditorBox({
  layer,
  parentGroup,
  placement,
}: {
  layer: TextLayer
  parentGroup: GroupLayer | null
  placement: Placement
}) {
  const stopTextEdit = useEditorStore((s) => s.stopTextEdit)
  const updateLayer = useEditorStore((s) => s.updateLayer)
  const updateChildLayer = useEditorStore((s) => s.updateChildLayer)
  const brandColors = useBrandColors()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const baseFill = resolveFill(layer.fill, brandColors)
  const textColor = resolveEditableTextColor(baseFill)
  const editorScrim = resolveEditorScrim(textColor)

  const api = useRichTextEditor(layer, editorRef, {
    commitLayer: (patch) => {
      if (parentGroup) updateChildLayer(parentGroup.id, layer.id, patch as Partial<Layer>)
      else updateLayer(layer.id, patch as Partial<Layer>)
    },
    onConfirm: stopTextEdit,
  })

  // Focus + select all once on mount (after the hook's sync effect filled the DOM)
  const focusedOnce = useRef(false)
  useEffect(() => {
    if (focusedOnce.current) return
    focusedOnce.current = true
    api.focusAndSelectAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Click outside the overlay → confirm & close.
  // Clicks inside the properties panel do NOT close the editor: the styling
  // toolbar is docked there and the user adjusts font/size/position mid-edit.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node
      const el = target instanceof Element ? target : target.parentElement
      if (wrapperRef.current?.contains(target)) return
      if (el?.closest('[data-properties-panel]')) return
      stopTextEdit()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [stopTextEdit])

  // ── Toolbar portal target: the slot rendered by the panel's Content tab ───
  // Only portal into #rich-text-toolbar-slot when it is actually visible
  // (desktop >= lg or open mobile Properties drawer); otherwise render a
  // compact floating toolbar near the active text box.
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null)
  const [slotChecked, setSlotChecked] = useState(false)
  useEffect(() => {
    const update = () => {
      const slot = document.getElementById('rich-text-toolbar-slot')
      setToolbarSlot(isSlotVisible(slot) ? slot : null)
      setSlotChecked(true)
    }
    const raf = requestAnimationFrame(update)
    const mo = new MutationObserver(update)
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden', 'inert'],
    })
    document.addEventListener('transitionstart', update, true)
    document.addEventListener('transitionend', update, true)
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(raf)
      mo.disconnect()
      document.removeEventListener('transitionstart', update, true)
      document.removeEventListener('transitionend', update, true)
      window.removeEventListener('resize', update)
    }
  }, [])

  const scale = placement.scale
  const boxW = (layer.width ?? DEFAULT_TEXT_WIDTH) * scale
  const boxH = layer.height != null ? layer.height * scale : undefined
  const minH = layer.fontSize * layer.lineHeight * scale
  const justify =
    (layer.verticalAlign ?? 'top') === 'middle'
      ? 'center'
      : (layer.verticalAlign ?? 'top') === 'bottom'
        ? 'flex-end'
        : 'flex-start'

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720
  const floatingToolbarW = Math.min(264, vw - 16)
  const floatingLeft = Math.max(8, Math.min(placement.x, vw - floatingToolbarW - 8))
  const estimatedBoxH = boxH ?? minH
  const placeToolbarAbove = placement.y > 168
  const floatingTop = placeToolbarAbove
    ? Math.max(68, placement.y - 96)
    : Math.min(vh - 150, placement.y + estimatedBoxH + 10)

  const overlay = (
    <div ref={wrapperRef} className="pointer-events-none fixed inset-0 z-[45]">
      {/* Style toolbar — docked in visible properties panel via portal, or floating fallback on mobile/hidden panel */}
      {toolbarSlot
        ? createPortal(<RichTextToolbar api={api} fillPopoverClassName="mt-2" />, toolbarSlot)
        : slotChecked && (
          <div
            data-testid="floating-rich-text-toolbar"
            className={`pointer-events-auto fixed z-[46] p-2.5 ${STUDIO_POPOVER_CLS}`}
            style={{ left: floatingLeft, top: floatingTop, width: floatingToolbarW }}
          >
            <RichTextToolbar api={api} fillPopoverClassName="mt-2" />
          </div>
        )}

      {/* Editable box aligned with the hidden Konva node */}
      <div
        className="pointer-events-auto"
        style={{
          position: 'fixed',
          left: placement.x,
          top: placement.y,
          width: boxW,
          transform: `rotate(${placement.rotation}deg)`,
          transformOrigin: 'top left',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: justify,
            height: boxH,
            minHeight: minH,
            outline: '2px solid color-mix(in srgb, var(--color-accent) 80%, transparent)',
            outlineOffset: 2,
            borderRadius: 2,
            background: editorScrim,
          }}
        >
          <div
            ref={editorRef}
            {...api.editableProps}
            style={{
              width: '100%',
              outline: 'none',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: layer.fontFamily,
              fontSize: layer.fontSize * scale,
              fontWeight: layer.fontWeight,
              fontStyle: layer.italic ? 'italic' : 'normal',
              lineHeight: String(layer.lineHeight),
              letterSpacing: `${layer.letterSpacing * scale}px`,
              textAlign: layer.align,
              textDecoration:
                [layer.underline ? 'underline' : '', layer.strikethrough ? 'line-through' : '']
                  .filter(Boolean)
                  .join(' ') || undefined,
              color: textColor,
              caretColor: 'var(--color-accent)',
            }}
          />
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay
}
