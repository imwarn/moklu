/**
 * [INPUT]: depends on react, zustand useShallow, @dnd-kit/core, @dnd-kit/sortable, useEditorStore from @/store, useAssetStore from @/store/assets, layer row/asset/context subcomponents, StudioIcons from @/components/ui/StudioIcons, STUDIO_ISLAND_CLS from @/components/ui/studioTokens, and useStudioLocale from @/i18n
 * [OUTPUT]: exports LayersPanel and LayersPanelProps floating-island sidebar component with [Layers | Assets] segmented tabs, onCollapse toggle, compact single-row SVG Insert icon rail, fullTab AssetsSection, and sortable Layers tree
 * [POS]: collapsible left floating sidebar island of StudioPage inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useEditorStore } from '@/store'
import type { GroupLayer, Layer } from '@/types'
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, KeyboardSensor,
  DragOverlay,
} from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import {
  SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable'
import { useAssetStore } from '@/store/assets'
import {
  ChipIcon,
  ImageIcon,
  LockIcon,
  PaletteIcon,
  PanelLeftIcon,
  SmartphoneIcon,
  SmileIcon,
  SquareIcon,
  TagIcon,
  TypeIcon,
} from '@/components/ui/StudioIcons'
import { STUDIO_ISLAND_CLS } from '@/components/ui/studioTokens'
import type { ContextMenu } from './layers/constants'
import { SortableLayer, SortableGroup, DragPreview } from './layers/SortableLayerRow'
import { AssetsSection } from './layers/AssetsSection'
import { LayerContextMenu } from './layers/LayerContextMenu'
import { useStudioLocale } from '@/i18n'

// ─── LayersPanel ──────────────────────────────────────────────────────────────

export interface LayersPanelProps {
  onCollapse?: () => void
}

export function LayersPanel({ onCollapse }: LayersPanelProps = {}) {
  const { t } = useStudioLocale()
  const {
    project, activeSlideGroupId, selection, select,
    addPhone, addText, addShape, addEmoji, addChipGroup, addBrand, addImage,
    removeLayer, duplicateLayer, moveLayerUp, moveLayerDown, updateLayer,
    setLayerVisibility, setLayerLocked, reorderLayers, dissolveGroup,
    selectedLayerIds, toggleLayerSelection, setMultiSelection, clearMultiSelection,
    editingGroupId, copyLayers, cutLayers, pasteLayers, clipboard,
    reorderGroupChildren, moveLayerIntoGroup, moveChildToTopLevel, moveChildBetweenGroups,
    updateChildLayer,
  } = useEditorStore(useShallow((s) => ({
    project: s.project,
    activeSlideGroupId: s.activeSlideGroupId,
    selection: s.selection,
    select: s.select,
    addPhone: s.addPhone,
    addText: s.addText,
    addShape: s.addShape,
    addEmoji: s.addEmoji,
    addChipGroup: s.addChipGroup,
    addBrand: s.addBrand,
    addImage: s.addImage,
    removeLayer: s.removeLayer,
    duplicateLayer: s.duplicateLayer,
    moveLayerUp: s.moveLayerUp,
    moveLayerDown: s.moveLayerDown,
    updateLayer: s.updateLayer,
    setLayerVisibility: s.setLayerVisibility,
    setLayerLocked: s.setLayerLocked,
    reorderLayers: s.reorderLayers,
    dissolveGroup: s.dissolveGroup,
    selectedLayerIds: s.selectedLayerIds,
    toggleLayerSelection: s.toggleLayerSelection,
    setMultiSelection: s.setMultiSelection,
    clearMultiSelection: s.clearMultiSelection,
    editingGroupId: s.editingGroupId,
    copyLayers: s.copyLayers,
    cutLayers: s.cutLayers,
    pasteLayers: s.pasteLayers,
    clipboard: s.clipboard,
    reorderGroupChildren: s.reorderGroupChildren,
    moveLayerIntoGroup: s.moveLayerIntoGroup,
    moveChildToTopLevel: s.moveChildToTopLevel,
    moveChildBetweenGroups: s.moveChildBetweenGroups,
    updateChildLayer: s.updateChildLayer,
  })))

  const activeGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)
  const layers = activeGroup?.layers ?? []

  const assetCount = useAssetStore((s) => Object.keys(s.assets).length)
  const [sidebarTab, setSidebarTab] = useState<'layers' | 'assets'>('layers')
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const toggleGroupCollapse = (id: string) =>
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const selectedLayer = (() => {
    if (!selection?.layerId) return null
    for (const layer of layers) {
      if (layer.id === selection.layerId) return layer
      if (layer.type === 'group') {
        const child = (layer as GroupLayer).children.find((item) => item.id === selection.layerId)
        if (child) return child
      }
    }
    return null
  })()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    if (!contextMenu) return
    const close = () => setContextMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [contextMenu])

  const handleContextMenu = (e: React.MouseEvent, layerId: string) => {
    const layer = layers.find((l) => l.id === layerId)
    if (layer?.type === 'background') return
    e.preventDefault(); e.stopPropagation()
    const MENU_HEIGHT = 220 // up to 8 items × ~28px
    const y = e.clientY + MENU_HEIGHT > window.innerHeight ? e.clientY - MENU_HEIGHT : e.clientY
    setContextMenu({ layerId, x: e.clientX, y })
  }

  const handleMenuOpen = (e: React.MouseEvent, layerId: string) => {
    const layer = layers.find((l) => l.id === layerId)
    if (layer?.type === 'background') return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const MENU_HEIGHT = 220 // up to 8 items × ~28px
    const y = rect.bottom + MENU_HEIGHT > window.innerHeight ? rect.top - MENU_HEIGHT : rect.bottom
    setContextMenu({ layerId, x: rect.right, y })
  }

  const handleMenuAction = (action: string, layerId: string) => {
    setContextMenu(null)
    switch (action) {
      case 'copy': copyLayers([layerId]); break
      case 'cut': cutLayers([layerId]); break
      case 'paste': pasteLayers(); break
      case 'duplicate': duplicateLayer(layerId); break
      case 'delete': removeLayer(layerId); break
      case 'up': moveLayerUp(layerId); break
      case 'down': moveLayerDown(layerId); break
      case 'dissolve': dissolveGroup(layerId); break
    }
  }

  const handleCtrlSelect = (layerId: string) => {
    const state = useEditorStore.getState()
    if (state.selectedLayerIds.length === 0 && state.selection?.layerId && state.selection.layerId !== layerId) {
      setMultiSelection([state.selection.layerId, layerId])
    } else {
      toggleLayerSelection(layerId)
    }
  }

  // ── DnD helpers ──────────────────────────────────────────────────────────────

  const backgroundLayer = layers.find((l) => l.type === 'background')
  const contentLayers = layers.filter((l) => l.type !== 'background')
  const reversedContentLayers = [...contentLayers].reverse()
  const reversedContentIds = reversedContentLayers.map((l) => l.id)

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(event.active.id as string)
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const activeData = (active.data.current ?? {}) as Partial<{ container: string; groupId: string; isGroup: boolean }>
    const overData = (over.data.current ?? {}) as Partial<{ container: string; groupId: string }>

    const fromContainer = activeData.container ?? 'root'
    const toContainer = overData.container ?? 'root'
    const fromGroupId = fromContainer === 'group' ? (activeData as { groupId: string }).groupId : undefined
    const toGroupId = toContainer === 'group' ? (overData as { groupId: string }).groupId : undefined

    // Is the "over" target a group header (a root item of type group)?
    const overLayerIsGroup =
      toContainer === 'root' &&
      contentLayers.find((l) => l.id === (over.id as string))?.type === 'group'

    // ── 1. Root ↔ Root reorder (not onto a group header) ────────────────────
    if (fromContainer === 'root' && toContainer === 'root' && !overLayerIsGroup) {
      const revIds = reversedContentLayers.map((l) => l.id)
      const oldIdx = revIds.indexOf(active.id as string)
      const newIdx = revIds.indexOf(over.id as string)
      if (oldIdx < 0 || newIdx < 0) return
      const newRevIds = arrayMove(revIds, oldIdx, newIdx)
      reorderLayers([...(backgroundLayer ? [backgroundLayer.id] : []), ...[...newRevIds].reverse()])
      return
    }

    // ── 2. Root layer dropped onto a group header → add to group ────────────
    if (fromContainer === 'root' && overLayerIsGroup) {
      const activeLayer = contentLayers.find((l) => l.id === (active.id as string))
      if (!activeLayer || activeLayer.type === 'group') return  // no nested groups
      moveLayerIntoGroup(active.id as string, over.id as string, null)
      // Auto-expand the target group so user sees the result
      setCollapsedGroups((prev) => { const next = new Set(prev); next.delete(over.id as string); return next })
      return
    }

    // ── 3. Child ↔ Child reorder within the same group ──────────────────────
    if (fromContainer === 'group' && toContainer === 'group' && fromGroupId === toGroupId && fromGroupId) {
      const grp = contentLayers.find((l) => l.id === fromGroupId) as GroupLayer | undefined
      if (!grp) return
      // Panel shows reversed children; use reversed IDs for arrayMove, then re-reverse for store
      const revIds = [...grp.children].reverse().map((c) => c.id)
      const oldIdx = revIds.indexOf(active.id as string)
      const newIdx = revIds.indexOf(over.id as string)
      if (oldIdx < 0 || newIdx < 0) return
      reorderGroupChildren(fromGroupId, [...arrayMove(revIds, oldIdx, newIdx)].reverse())
      return
    }

    // ── 4. Root layer dropped onto a child → add to that group (append) ─────
    if (fromContainer === 'root' && toContainer === 'group' && toGroupId) {
      const activeLayer = contentLayers.find((l) => l.id === (active.id as string))
      if (!activeLayer || activeLayer.type === 'group') return  // no nested groups
      // Append at end; user can reorder within group afterwards
      moveLayerIntoGroup(active.id as string, toGroupId, null)
      setCollapsedGroups((prev) => { const next = new Set(prev); next.delete(toGroupId); return next })
      return
    }

    // ── 5. Child ejected to root (dropped on a root item) ───────────────────
    if (fromContainer === 'group' && fromGroupId && toContainer === 'root' && !overLayerIsGroup) {
      moveChildToTopLevel(fromGroupId, active.id as string, over.id as string)
      return
    }

    // ── 6. Child → different group header ───────────────────────────────────
    if (fromContainer === 'group' && fromGroupId && overLayerIsGroup && (over.id as string) !== fromGroupId) {
      moveChildBetweenGroups(fromGroupId, active.id as string, over.id as string, null)
      setCollapsedGroups((prev) => { const next = new Set(prev); next.delete(over.id as string); return next })
      return
    }

    // ── 7. Child → child in a different group ───────────────────────────────
    if (fromContainer === 'group' && fromGroupId && toContainer === 'group' && toGroupId && toGroupId !== fromGroupId) {
      moveChildBetweenGroups(fromGroupId, active.id as string, toGroupId, over.id as string)
      setCollapsedGroups((prev) => { const next = new Set(prev); next.delete(toGroupId); return next })
    }
  }

  // DragOverlay: find the label + layer type for the item being dragged
  const dragOverlayInfo: { label: string; type: Layer['type'] } | null = (() => {
    if (!activeDragId) return null
    // Check top-level
    const topLevel = contentLayers.find((l) => l.id === activeDragId)
    if (topLevel) return { label: topLevel.name, type: topLevel.type }
    // Check children
    for (const l of contentLayers) {
      if (l.type === 'group') {
        const child = (l as GroupLayer).children.find((c) => c.id === activeDragId)
        if (child) return { label: child.name, type: child.type }
      }
    }
    return null
  })()

  // ── Insert toolbar ───────────────────────────────────────────────────────────

  const panelBg = 'var(--color-panel)'
  const handleInsertToolClick = (key: string) => {
    if (key === 'phone') addPhone()
    else if (key === 'text') addText()
    else if (key === 'shape') addShape()
    else if (key === 'emoji') addEmoji()
    else if (key === 'chip') addChipGroup()
    else if (key === 'brand') addBrand()
    else if (key === 'image') imageInputRef.current?.click()
  }
  const insertTools: Array<{ key: string; icon: ReactNode; label: string }> = [
    { key: 'phone', icon: <SmartphoneIcon size={16} />, label: t.layers.tools.phone },
    { key: 'text', icon: <TypeIcon size={16} />, label: t.layers.tools.text },
    { key: 'shape', icon: <SquareIcon size={16} />, label: t.layers.tools.shape },
    { key: 'emoji', icon: <SmileIcon size={16} />, label: t.layers.tools.emoji },
    { key: 'chip', icon: <ChipIcon size={16} />, label: t.layers.tools.chip },
    { key: 'brand', icon: <TagIcon size={16} />, label: t.layers.tools.brand },
    { key: 'image', icon: <ImageIcon size={16} />, label: t.layers.tools.image },
  ]

  return (
    <aside
      className={`flex h-full w-[228px] max-w-[calc(100vw-2.5rem)] shrink-0 flex-col overflow-hidden lg:max-w-none min-[1440px]:w-[236px] ${STUDIO_ISLAND_CLS}`}
      style={{ background: panelBg }}
    >
      {/* Top header: Layers / Assets segmented tabs + collapse */}
      <div className="shrink-0 border-b border-border-subtle px-2.5 pb-2 pt-2.5">
        <div className="flex items-center gap-1.5">
          <div
            role="tablist"
            aria-label={`${t.layers.layers} / ${t.layers.assets}`}
            className="flex min-w-0 flex-1 rounded-xl bg-panel-subtle p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'layers'}
              onClick={() => setSidebarTab('layers')}
              className={`min-w-0 flex-1 whitespace-nowrap rounded-[10px] px-1.5 py-1 text-[11px] font-medium transition-colors ${
                sidebarTab === 'layers'
                  ? 'bg-pill-active-bg text-pill-active-fg shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t.layers.layers}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'assets'}
              onClick={() => setSidebarTab('assets')}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[10px] px-1.5 py-1 text-[11px] font-medium transition-colors ${
                sidebarTab === 'assets'
                  ? 'bg-pill-active-bg text-pill-active-fg shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <span>{t.layers.assets}</span>
              {assetCount > 0 && (
                <span className={`rounded-full px-1.5 text-[9px] tabular-nums ${
                  sidebarTab === 'assets' ? 'bg-pill-active-fg/15 text-pill-active-fg' : 'bg-panel text-muted'
                }`}>
                  {assetCount}
                </span>
              )}
            </button>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label={t.studio.collapseLayersAria}
              title={t.studio.collapseLayersAria}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-hover hover:text-ink"
            >
              <PanelLeftIcon size={14} />
            </button>
          )}
        </div>

        {/* Single-row compact borderless Insert icon rail */}
        <div
          role="toolbar"
          aria-label={t.layers.insert}
          className="mt-2 grid grid-cols-7 gap-0.5 rounded-xl bg-panel-subtle/70 p-0.5"
        >
          <span className="sr-only">{t.layers.insert}</span>
          {insertTools.map((tool) => (
            <button
              key={tool.key}
              type="button"
              onClick={() => handleInsertToolClick(tool.key)}
              aria-label={`${t.layers.addPrefix} ${tool.label}`}
              title={`${t.layers.addPrefix} ${tool.label}`}
              className="flex h-7 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-panel hover:text-ink hover:shadow-xs"
            >
              {tool.icon}
            </button>
          ))}
        </div>

        {selectedLayerIds.length > 0 && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-accent-soft px-2.5 py-1">
            <span className="min-w-0 truncate text-[10px] font-medium text-accent-text">{selectedLayerIds.length} {t.layers.selectedSuffix}</span>
            <button
              type="button"
              onClick={() => clearMultiSelection()}
              className="shrink-0 whitespace-nowrap text-[10px] font-medium text-accent-text transition-colors hover:underline"
            >
              {t.common.clear}
            </button>
          </div>
        )}
      </div>

      {/* Assets tab — always mounted so imageInputRef stays wired for Insert > Image */}
      <div className={sidebarTab === 'assets' ? 'flex-1 overflow-hidden' : 'hidden'}>
        <AssetsSection
          fullTab
          imageInputRef={imageInputRef}
          selectedLayer={selectedLayer}
          addImage={addImage}
          updateLayer={updateLayer}
        />
      </div>

      {/* Layer list — enjoys full vertical breathing room */}
      <div className={sidebarTab === 'layers' ? 'flex-1 overflow-y-auto py-1.5' : 'hidden'}>
        {layers.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-muted">{t.layers.noLayersYet}</p>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={reversedContentIds} strategy={verticalListSortingStrategy}>
            {reversedContentLayers.map((layer) =>
              layer.type === 'group' ? (
                <SortableGroup
                  key={layer.id}
                  layer={layer as GroupLayer}
                  isSelected={selection?.layerId === layer.id && !editingGroupId}
                  isMultiSelected={selectedLayerIds.includes(layer.id)}
                  isCollapsed={collapsedGroups.has(layer.id)}
                  isEditingThisGroup={editingGroupId === layer.id}
                  selectedChildId={editingGroupId === layer.id ? (selection?.layerId ?? null) : null}
                  onToggleCollapse={() => toggleGroupCollapse(layer.id)}
                  onSelect={select}
                  onCtrlSelect={handleCtrlSelect}
                  onContextMenu={handleContextMenu}
                  onVisibilityToggle={setLayerVisibility}
                  onLockToggle={setLayerLocked}
                  onMenuOpen={handleMenuOpen}
                  onSelectChild={(childId) => {
                    const store = useEditorStore.getState()
                    store.enterGroupEdit(layer.id)
                    store.selectChild(layer.id, childId)
                  }}
                  onRename={(name) => updateLayer(layer.id, { name })}
                  onRenameChild={(childId, name) => updateChildLayer(layer.id, childId, { name })}
                />
              ) : (
                <SortableLayer
                  key={layer.id}
                  layer={layer}
                  isSelected={selection?.layerId === layer.id}
                  isMultiSelected={selectedLayerIds.includes(layer.id)}
                  onSelect={select}
                  onCtrlSelect={handleCtrlSelect}
                  onContextMenu={handleContextMenu}
                  onVisibilityToggle={setLayerVisibility}
                  onLockToggle={setLayerLocked}
                  onMenuOpen={handleMenuOpen}
                  onRename={(name) => updateLayer(layer.id, { name })}
                />
              )
            )}
          </SortableContext>

          <DragOverlay dropAnimation={null}>
            {dragOverlayInfo && (
              <DragPreview label={dragOverlayInfo.label} type={dragOverlayInfo.type} />
            )}
          </DragOverlay>
        </DndContext>

        {/* Background — fixed, non-sortable */}
        {backgroundLayer && (
          <div
            className={`relative mx-1.5 my-0.5 flex items-center gap-1 rounded-xl px-2 py-1.5 transition-colors ${
              selection?.layerId === backgroundLayer.id
                ? 'bg-pill-active-bg text-pill-active-fg'
                : 'text-ink-secondary hover:bg-panel-hover hover:text-ink'
            }`}
            onClick={() => select(backgroundLayer.id)}
          >
            <div className="h-5 w-4 shrink-0" />
            <button
              type="button"
              aria-label={backgroundLayer.visible ? t.layers.hideBackground : t.layers.showBackground}
              onClick={(e) => { e.stopPropagation(); setLayerVisibility(backgroundLayer.id, !backgroundLayer.visible) }}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs transition-colors ${
                selection?.layerId === backgroundLayer.id
                  ? 'text-pill-active-fg hover:bg-pill-active-fg/12'
                  : (backgroundLayer.visible ? 'text-ink hover:bg-panel-hover' : 'text-muted opacity-75 hover:bg-panel-hover')
              }`}
            >{backgroundLayer.visible ? '◉' : '○'}</button>
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center ${
                selection?.layerId === backgroundLayer.id ? 'text-pill-active-fg/80' : 'text-muted'
              }`}
              aria-hidden="true"
            >
              <PaletteIcon size={13} />
            </span>
            <span
              className={`flex-1 truncate text-xs font-medium ${
                selection?.layerId === backgroundLayer.id ? 'text-pill-active-fg' : 'text-ink-secondary'
              }`}
            >
              {backgroundLayer.name}
            </span>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center ${
                selection?.layerId === backgroundLayer.id ? 'text-pill-active-fg/70' : 'text-muted'
              }`}
              title={t.layers.backgroundLockedTitle}
            >
              <LockIcon size={12} />
            </span>
          </div>
        )}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <LayerContextMenu
          contextMenu={contextMenu}
          layers={layers}
          clipboard={clipboard}
          onMenuAction={handleMenuAction}
        />
      )}
    </aside>
  )
}
