/**
 * [INPUT]: depends on react, konva, zustand useShallow, @dnd-kit/core, @dnd-kit/sortable, useEditorStore, canvasFormats, panoGeometry, backdropPresets, BackdropSwitcher from @/components/canvas/stage/StageOverlays, StudioIcons, contextMenu and studioTokens from @/components/ui, and useStudioLocale from @/i18n
 * [OUTPUT]: exports SlideNavigator unified floating bottom dock combining numbered slide pills, expandable drag-to-reorder thumbnail filmstrip, slide layout & background popover, preview trigger, 3-tone canvas backdrop switcher, fit, and zoom controls
 * [POS]: centered floating bottom dock of StudioPage inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment, useState, useEffect, useRef, useCallback } from 'react'
import type Konva from 'konva'
import { useShallow } from 'zustand/react/shallow'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEditorStore } from '@/store'
import { fillToCss } from '@/utils/gradients'
import { BASE_CANVAS_FORMAT, getFormatCanvasDims, getProjectBaseFormat, selectFormatViewGroups } from '@/utils/canvasFormats'
import { MAX_PANO_COMPENSATION_PX } from '@/utils/panoGeometry'
import type { BackgroundLayer, SlideGroup } from '@/types'
import type { ThumbnailMap } from '@/hooks/useThumbnails'
import { useCanvasBackdrop } from '@/components/canvas/stage/backdropPresets'
import { BackdropSwitcher } from '@/components/canvas/stage/StageOverlays'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  FitViewIcon,
  LayoutGridIcon,
  PaletteIcon,
  SlidersHorizontalIcon,
  SmartphoneIcon,
} from '@/components/ui/StudioIcons'
import { useClampedMenuPosition, useContextMenuKeyboard } from '@/components/ui/contextMenu'
import {
  STUDIO_ISLAND_CLS,
  STUDIO_POPOVER_CLS,
  STUDIO_TEXT_MUTED_CLS,
  STUDIO_TEXT_SUBTLE_CLS,
} from '@/components/ui/studioTokens'
import { useStudioLocale } from '@/i18n'

interface ContextMenu {
  groupId: string
  x: number
  y: number
}

const SLIDE_MENU_ESTIMATED_WIDTH = 152
const SLIDE_MENU_ESTIMATED_HEIGHT = 112

function SlideContextMenu({
  contextMenu,
  canDelete,
  onAction,
  onClose,
}: {
  contextMenu: ContextMenu
  canDelete: boolean
  onAction: (action: string, groupId: string) => void
  onClose: () => void
}) {
  const { t } = useStudioLocale()
  const menuRef = useRef<HTMLDivElement>(null)
  const position = useClampedMenuPosition(
    menuRef,
    contextMenu.x,
    contextMenu.y,
    SLIDE_MENU_ESTIMATED_WIDTH,
    SLIDE_MENU_ESTIMATED_HEIGHT,
    { flipY: true },
  )

  useContextMenuKeyboard(menuRef, true, onClose)

  return (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={t.slides.title}
      className={`fixed z-50 p-1 focus:outline-none ${STUDIO_POPOVER_CLS}`}
      style={{
        left: position.left,
        top: position.top,
        minWidth: 144,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {[
        { action: 'rename', label: t.common.rename },
        { action: 'duplicate', label: t.common.duplicate },
      ].map(({ action, label }) => (
        <button
          key={action}
          type="button"
          role="menuitem"
          className="w-full rounded-lg px-3 py-1.5 text-left text-xs text-ink transition-colors hover:bg-panel-hover focus-visible:bg-panel-hover focus-visible:outline-none"
          onClick={() => onAction(action, contextMenu.groupId)}
        >
          {label}
        </button>
      ))}
      <div role="separator" className="my-1 border-t border-border-subtle" />
      <button
        type="button"
        role="menuitem"
        disabled={!canDelete}
        className="w-full rounded-lg px-3 py-1.5 text-left text-xs text-danger transition-colors hover:bg-panel-hover focus-visible:bg-panel-hover focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() => onAction('delete', contextMenu.groupId)}
      >
        {t.common.delete}
      </button>
    </div>
  )
}

interface SlideNavigatorProps {
  thumbnails: ThumbnailMap
  staleGroupIds: Set<string>
  stageRef: React.RefObject<Konva.Stage | null>
  onCaptureThumbnail: (groupId: string) => void
  onOpenPreview: () => void
  onFit?: () => void
  onEditBackground?: () => void
}

type FlatSlide = {
  group: SlideGroup
  slideIdx: number
  globalNum: number
  bgCss: string
}

interface SortableGroupItemProps {
  group: SlideGroup
  groupSlides: FlatSlide[]
  isActive: boolean
  isFirst: boolean
  renamingId: string | null
  renameValue: string
  renameInputRef: React.RefObject<HTMLInputElement | null>
  thumbnails: ThumbnailMap
  staleGroupIds: Set<string>
  captureThumbnail: (groupId: string) => void
  THUMB_H: number
  handleContextMenu: (e: React.MouseEvent, groupId: string) => void
  startRename: (groupId: string, currentName: string) => void
  setActiveSlideGroup: (id: string) => void
  commitRename: () => void
  setRenamingId: (id: string | null) => void
  setRenameValue: (v: string) => void
}

function SortableGroupItem({
  group,
  groupSlides,
  isActive,
  isFirst,
  renamingId,
  renameValue,
  renameInputRef,
  thumbnails,
  staleGroupIds,
  captureThumbnail,
  THUMB_H,
  handleContextMenu,
  startRename,
  setActiveSlideGroup,
  commitRename,
  setRenamingId,
  setRenameValue,
}: SortableGroupItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: group.id })
  const thumbW = Math.min(54, Math.round((group.slideWidth / group.slideHeight) * THUMB_H))
  const slideGap = 6
  const stripWidth = (thumbW * groupSlides.length) + (slideGap * Math.max(0, groupSlides.length - 1))

  const wrapperStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  }

  return (
    <div ref={setNodeRef} style={wrapperStyle} {...attributes} {...listeners}>
      {!isFirst && <div className="h-8 w-px shrink-0 bg-border-subtle" />}

      <div
        style={{ display: 'flex', flexDirection: 'column', gap: 3, width: stripWidth, flexShrink: 0 }}
        onContextMenu={(e) => handleContextMenu(e, group.id)}
        onDoubleClick={() => startRename(group.id, group.name)}
      >
        {renamingId === group.id ? (
          <input
            ref={renameInputRef}
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.stopPropagation(); commitRename() }
              if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setRenamingId(null); setRenameValue('') }
            }}
            onClick={(e) => e.stopPropagation()}
            style={{ width: Math.max(stripWidth, 56), height: 16, fontSize: 10, boxSizing: 'border-box' }}
            className="rounded border border-accent bg-panel-subtle px-1 text-ink focus:outline-none"
          />
        ) : (
          <span
            className={`block h-3.5 w-full cursor-default truncate text-[10px] leading-[14px] ${
              isActive ? 'font-semibold text-ink' : 'text-muted'
            }`}
            title={group.name}
          >
            {group.name}
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: slideGap }}>
          {groupSlides.map(({ slideIdx, globalNum: num, bgCss }) => {
            const thumb = thumbnails[group.id]?.[slideIdx]

            return (
              <Fragment key={`${group.id}-${slideIdx}`}>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'center' }}
                  className="group relative shrink-0"
                >
                  <div
                    style={{
                      width: thumbW,
                      height: THUMB_H,
                      background: bgCss,
                      cursor: isDragging ? 'grabbing' : 'grab',
                    }}
                    className={`relative shrink-0 overflow-hidden rounded-md border transition-all ${
                      isActive
                        ? 'border-pill-active-bg ring-2 ring-pill-active-bg/20'
                        : 'border-border hover:border-border-strong'
                    }`}
                    onClick={() => {
                      setActiveSlideGroup(group.id)
                      if (!thumb || staleGroupIds.has(group.id)) captureThumbnail(group.id)
                    }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Slide ${num}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-panel/75 p-1 text-muted shadow-xs">
                          <SmartphoneIcon size={12} />
                        </span>
                      </div>
                    )}
                  </div>

                  <span className={`text-[9px] leading-none tabular-nums ${isActive ? 'font-semibold text-ink' : 'text-muted'}`}>
                    {String(num).padStart(2, '0')}
                  </span>
                </div>
              </Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function SlideNavigator({
  thumbnails,
  staleGroupIds,
  onCaptureThumbnail,
  onOpenPreview,
  onFit,
  onEditBackground,
}: SlideNavigatorProps) {
  const { t } = useStudioLocale()
  const [backdropTone, setBackdropTone] = useCanvasBackdrop()
  const {
    project,
    activeSlideGroupId,
    zoom,
    setZoom,
    setActiveSlideGroup,
    setActiveCanvasFormat,
    addSlideGroup,
    removeSlideGroup,
    duplicateSlideGroup,
    updateSlideGroup,
    reorderSlideGroups,
    activeCanvasFormat,
    activeFamily,
    panoSettings,
    updatePanoSettings,
  } = useEditorStore(useShallow((s) => ({
    project: s.project,
    activeSlideGroupId: s.activeSlideGroupId,
    zoom: s.zoom,
    setZoom: s.setZoom,
    setActiveSlideGroup: s.setActiveSlideGroup,
    setActiveCanvasFormat: s.setActiveCanvasFormat,
    addSlideGroup: s.addSlideGroup,
    removeSlideGroup: s.removeSlideGroup,
    duplicateSlideGroup: s.duplicateSlideGroup,
    updateSlideGroup: s.updateSlideGroup,
    reorderSlideGroups: s.reorderSlideGroups,
    activeCanvasFormat: s.activeCanvasFormat,
    activeFamily: s.activeFamily,
    panoSettings: s.project.settings.pano ?? { gapPx: 24, compensate: false },
    updatePanoSettings: s.updatePanoSettings,
  })))

  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null)
  const [filmstripOpen, setFilmstripOpen] = useState(false)
  const [layoutOpen, setLayoutOpen] = useState(false)
  const [zoomInput, setZoomInput] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameInputRef = useRef<HTMLInputElement>(null)
  const dockRef = useRef<HTMLElement>(null)

  const baseFormat = getProjectBaseFormat(project)
  const viewProject = {
    ...project,
    slideGroups: project.slideGroups.map((group) => ({
      ...group,
      ...getFormatCanvasDims(group, activeCanvasFormat, baseFormat, project.settings.customFormats),
    })),
  }
  const visibleGroups = selectFormatViewGroups(viewProject, activeCanvasFormat, activeFamily)
  const activeGroup = viewProject.slideGroups.find((g) => g.id === activeSlideGroupId)
  const activeIndex = visibleGroups.findIndex((g) => g.id === activeSlideGroupId)
  const hasPano = project.slideGroups.some((g) => g.numSlides > 1)

  // Close context menu / popovers on outside click or Escape
  useEffect(() => {
    if (!contextMenu && !filmstripOpen && !layoutOpen) return
    const handlePointerDown = (e: MouseEvent) => {
      if (contextMenu) setContextMenu(null)
      if ((filmstripOpen || layoutOpen) && !dockRef.current?.contains(e.target as Node)) {
        setFilmstripOpen(false)
        setLayoutOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const active = document.activeElement as HTMLElement | null
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) return
      e.preventDefault()
      e.stopPropagation()
      setContextMenu(null)
      setFilmstripOpen(false)
      setLayoutOpen(false)
    }
    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [contextMenu, filmstripOpen, layoutOpen])

  useEffect(() => {
    if (renamingId) setTimeout(() => renameInputRef.current?.focus(), 30)
  }, [renamingId])

  const startRename = (groupId: string, currentName: string) => {
    setContextMenu(null)
    setFilmstripOpen(true)
    setRenamingId(groupId)
    setRenameValue(currentName)
  }

  const commitRename = () => {
    if (renamingId && renameValue.trim()) updateSlideGroup(renamingId, { name: renameValue.trim() })
    setRenamingId(null)
    setRenameValue('')
  }

  const closeContextMenu = useCallback(() => setContextMenu(null), [])

  const handleContextMenu = (e: React.MouseEvent, groupId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ groupId, x: e.clientX, y: e.clientY })
  }

  const selectSlideGroup = (id: string) => {
    const group = project.slideGroups.find((candidate) => candidate.id === id)
    if (group && !visibleGroups.some((visibleGroup) => visibleGroup.id === group.id)) setActiveCanvasFormat(BASE_CANVAS_FORMAT)
    setActiveSlideGroup(id)
  }

  const stepSlide = (delta: -1 | 1) => {
    if (visibleGroups.length <= 1) return
    const current = activeIndex >= 0 ? activeIndex : 0
    const nextIdx = (current + delta + visibleGroups.length) % visibleGroups.length
    selectSlideGroup(visibleGroups[nextIdx].id)
  }

  const handleMenuAction = (action: string, groupId: string) => {
    setContextMenu(null)
    switch (action) {
      case 'rename': {
        const group = project.slideGroups.find((g) => g.id === groupId)
        if (group) startRename(groupId, group.name)
        break
      }
      case 'duplicate': duplicateSlideGroup(groupId); break
      case 'delete':
        if (project.slideGroups.length > 1) removeSlideGroup(groupId)
        break
    }
  }

  // Flat slide list for the expandable thumbnail filmstrip
  const flatSlides: FlatSlide[] = []
  let globalNum = 0
  for (const group of visibleGroups) {
    const bgLayer = group.layers.find((l) => l.type === 'background') as BackgroundLayer | undefined
    const bgFill = bgLayer?.fill ?? group.background?.fill
    const bgCss = bgFill ? fillToCss(bgFill) : 'var(--color-panel-subtle)'
    for (let i = 0; i < group.numSlides; i++) {
      globalNum++
      flatSlides.push({ group, slideIdx: i, globalNum, bgCss })
    }
  }

  const THUMB_H = 52
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = visibleGroups.map((g) => g.id)
    const oldIndex = ids.indexOf(active.id as string)
    const newIndex = ids.indexOf(over.id as string)
    const reorderedVisibleIds = arrayMove(ids, oldIndex, newIndex)
    let nextVisibleIndex = 0
    reorderSlideGroups(project.slideGroups.map((group) => (
      visibleGroups.some((visibleGroup) => visibleGroup.id === group.id) ? reorderedVisibleIds[nextVisibleIndex++] : group.id
    )))
  }

  return (
    <footer
      ref={dockRef}
      aria-label={t.slides.title}
      className="relative flex flex-col items-center"
    >
      <span className="sr-only">{t.slides.title}</span>

      {/* Anchored Expandable Filmstrip Drawer (drag-to-reorder thumbnails) */}
      {filmstripOpen && (
        <div
          data-testid="slide-filmstrip-drawer"
          className={`mb-2.5 flex max-w-[min(88vw,780px)] items-center gap-3 overflow-x-auto px-3.5 py-3 ${STUDIO_ISLAND_CLS}`}
        >
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={visibleGroups.map((g) => g.id)} strategy={horizontalListSortingStrategy}>
              {visibleGroups.map((group, groupIdx) => {
                const groupSlides = flatSlides.filter((fs) => fs.group.id === group.id)
                return (
                  <SortableGroupItem
                    key={group.id}
                    group={group}
                    groupSlides={groupSlides}
                    isActive={group.id === activeSlideGroupId}
                    isFirst={groupIdx === 0}
                    renamingId={renamingId}
                    renameValue={renameValue}
                    renameInputRef={renameInputRef}
                    thumbnails={thumbnails}
                    staleGroupIds={staleGroupIds}
                    captureThumbnail={onCaptureThumbnail}
                    THUMB_H={THUMB_H}
                    handleContextMenu={handleContextMenu}
                    startRename={startRename}
                    setActiveSlideGroup={selectSlideGroup}
                    commitRename={commitRename}
                    setRenamingId={setRenamingId}
                    setRenameValue={setRenameValue}
                  />
                )
              })}
            </SortableContext>
          </DndContext>
          <button
            type="button"
            onClick={addSlideGroup}
            aria-label={t.slides.addSlideGroup}
            title={t.slides.addSlideGroup}
            className="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted transition-colors hover:border-border-strong hover:bg-panel-hover hover:text-ink"
          >
            <span aria-hidden="true">＋</span>
          </button>
        </div>
      )}

      {/* Anchored Slide Layout & Background Popover (Single/Pano/Strip + Compensate/Gap + Background) */}
      {layoutOpen && (
        <div
          data-testid="slide-layout-popover"
          className={`mb-2.5 w-72 p-3 ${STUDIO_POPOVER_CLS}`}
        >
          {activeGroup && (
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                {t.slides.title}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-panel-subtle p-0.5">
                {([
                  { value: 1, label: t.slides.single },
                  { value: 2, label: t.slides.pano },
                  { value: 3, label: t.slides.strip },
                ]).map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={activeGroup.numSlides === value}
                    onClick={() => updateSlideGroup(activeGroup.id, { numSlides: value })}
                    className={`rounded-[10px] px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      activeGroup.numSlides === value
                        ? 'bg-pill-active-bg text-pill-active-fg shadow-xs'
                        : `${STUDIO_TEXT_MUTED_CLS} hover:text-ink`
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label
            className={`mt-3 flex items-center gap-1.5 text-[11px] ${hasPano ? STUDIO_TEXT_MUTED_CLS : STUDIO_TEXT_SUBTLE_CLS}`}
          >
            <input
              type="checkbox"
              checked={hasPano && panoSettings.compensate}
              disabled={!hasPano}
              onChange={(e) => updatePanoSettings({ compensate: e.target.checked })}
              className="h-3.5 w-3.5 accent-accent disabled:cursor-not-allowed disabled:opacity-40"
              title={t.slides.compensateTitle}
            />
            <span>{t.slides.compensate}</span>
            <span className="ml-auto">{t.slides.gap}</span>
            <input
              type="number"
              min={0}
              max={MAX_PANO_COMPENSATION_PX}
              value={panoSettings.gapPx}
              disabled={!hasPano}
              onChange={(e) => updatePanoSettings({ gapPx: parseInt(e.target.value, 10) || 0 })}
              className="w-12 rounded-lg border border-border bg-panel-subtle px-1.5 py-0.5 text-right text-ink focus:outline-none disabled:cursor-not-allowed disabled:opacity-40"
              title={t.slides.gapTitle}
            />
            <span>px</span>
          </label>

          <div className="mt-2.5 flex items-center justify-between border-t border-border-subtle pt-2.5 sm:hidden">
            <span className="text-[11px] text-muted">{t.slides.backdropLabel}</span>
            <BackdropSwitcher value={backdropTone} onChange={setBackdropTone} testIdPrefix="mobile-canvas-backdrop" variant="inline" />
          </div>
          {onEditBackground && (
            <>
              <div className="my-2.5 h-px bg-border-subtle" />
              <button
                type="button"
                onClick={() => { setLayoutOpen(false); onEditBackground() }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
              >
                <PaletteIcon size={14} className="text-muted" />
                <span>{t.properties.background}</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Main 46px Unified Floating Bottom Capsule */}
      <div
        className={`flex h-[46px] max-w-full items-center gap-1 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1.5 sm:px-2.5 ${STUDIO_ISLAND_CLS}`}
        style={{ background: 'var(--color-panel)' }}
      >
        {/* Previous / Numbered Slide Pills / Next / Add */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            disabled={visibleGroups.length <= 1}
            onClick={() => stepSlide(-1)}
            aria-label={t.common.previous}
            className="flex h-7 w-7 items-center justify-center rounded-xl text-muted transition-colors hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeftIcon size={14} />
          </button>

          <div className="flex items-center gap-0.5">
            {visibleGroups.map((group, idx) => {
              const isActive = group.id === activeSlideGroupId
              return (
                <button
                  key={group.id}
                  type="button"
                  aria-pressed={isActive}
                  title={`${group.name}${group.numSlides > 1 ? ` (${group.numSlides}×)` : ''}`}
                  onClick={() => selectSlideGroup(group.id)}
                  onContextMenu={(e) => handleContextMenu(e, group.id)}
                  className={`flex h-7 min-w-7 items-center justify-center rounded-xl px-2 text-xs font-medium tabular-nums transition-colors ${
                    isActive
                      ? 'bg-pill-active-bg text-pill-active-fg shadow-xs'
                      : 'text-muted hover:bg-panel-hover hover:text-ink'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            disabled={visibleGroups.length <= 1}
            onClick={() => stepSlide(1)}
            aria-label={t.common.next}
            className="flex h-7 w-7 items-center justify-center rounded-xl text-muted transition-colors hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRightIcon size={14} />
          </button>

          <button
            type="button"
            onClick={addSlideGroup}
            aria-label={t.slides.addSlideGroup}
            title={t.slides.addSlideGroup}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-sm text-muted transition-colors hover:bg-panel-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          >
            <span aria-hidden="true">＋</span>
          </button>
        </div>

        <div className="h-4 w-px shrink-0 bg-border-subtle" />

        {/* Filmstrip toggle + Slide layout & background popover + Preview */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              setLayoutOpen(false)
              setFilmstripOpen((open) => !open)
            }}
            aria-label={t.studio.filmstripToggleAria}
            aria-expanded={filmstripOpen}
            aria-pressed={filmstripOpen}
            title={t.studio.filmstripToggleAria}
            className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
              filmstripOpen
                ? 'bg-pill-active-bg text-pill-active-fg'
                : 'text-muted hover:bg-panel-hover hover:text-ink'
            }`}
          >
            <LayoutGridIcon size={14} />
          </button>

          <button
            type="button"
            onClick={() => {
              setFilmstripOpen(false)
              setLayoutOpen((open) => !open)
            }}
            aria-label={t.studio.slideLayoutAria}
            aria-expanded={layoutOpen}
            aria-pressed={layoutOpen}
            title={t.studio.slideLayoutAria}
            className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
              layoutOpen
                ? 'bg-pill-active-bg text-pill-active-fg'
                : 'text-muted hover:bg-panel-hover hover:text-ink'
            }`}
          >
            <SlidersHorizontalIcon size={14} />
          </button>

          <button
            type="button"
            onClick={onOpenPreview}
            title={t.slides.previewSlides}
            className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
          >
            <EyeIcon size={13} className="text-muted" />
            <span className="max-[1279px]:hidden">{t.slides.previewSlides}</span>
          </button>
        </div>

        <div className="hidden h-4 w-px shrink-0 bg-border-subtle sm:block" />

        {/* 3-tone Canvas Backdrop Switcher */}
        <div className="hidden shrink-0 items-center sm:flex">
          <BackdropSwitcher
            value={backdropTone}
            onChange={setBackdropTone}
            testIdPrefix="canvas-backdrop"
            variant="inline"
          />
        </div>

        <div className="h-4 w-px shrink-0 bg-border-subtle" />

        {/* Fit + Zoom Controls */}
        <div className="flex shrink-0 items-center gap-0.5">
          {onFit && (
            <button
              type="button"
              onClick={onFit}
              aria-label={t.slides.fitTitle}
              title={t.slides.fitTitle}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
            >
              <FitViewIcon size={13} className="text-muted" />
              <span className="max-[1279px]:hidden">{t.slides.fit}</span>
            </button>
          )}

          <button
            type="button"
            aria-label={t.slides.zoomOut}
            onClick={() => setZoom(Math.max(0.05, zoom - 0.05))}
            title={t.slides.zoomOut}
            className="flex h-7 w-6 items-center justify-center rounded-lg text-sm text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
          >
            <span aria-hidden="true">−</span>
          </button>

          <div className="flex items-center">
            <input
              type="text"
              aria-label={t.slides.zoomLevelTitle}
              value={zoomInput ?? `${Math.round(zoom * 100)}`}
              onChange={(e) => setZoomInput(e.target.value)}
              onFocus={(e) => {
                setZoomInput(`${Math.round(zoom * 100)}`)
                e.target.select()
              }}
              onBlur={() => {
                const parsed = parseInt(zoomInput ?? '', 10)
                if (!isNaN(parsed) && parsed > 0) setZoom(Math.max(0.05, Math.min(4, parsed / 100)))
                setZoomInput(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') {
                  setZoomInput(null)
                  ;(e.target as HTMLInputElement).blur()
                }
                e.stopPropagation()
              }}
              title={t.slides.zoomLevelTitle}
              className="w-8 bg-transparent text-center text-xs font-medium tabular-nums text-ink focus:outline-none"
            />
            <span className="-ml-0.5 text-[11px] text-muted" aria-hidden="true">%</span>
          </div>

          <button
            type="button"
            aria-label={t.slides.zoomIn}
            onClick={() => setZoom(Math.min(4, zoom + 0.05))}
            title={t.slides.zoomIn}
            className="flex h-7 w-6 items-center justify-center rounded-lg text-sm text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
          >
            <span aria-hidden="true">＋</span>
          </button>
        </div>
      </div>

      {/* Context menu */}
      {contextMenu && (
        <SlideContextMenu
          contextMenu={contextMenu}
          canDelete={project.slideGroups.length > 1}
          onAction={handleMenuAction}
          onClose={closeContextMenu}
        />
      )}
    </footer>
  )
}
