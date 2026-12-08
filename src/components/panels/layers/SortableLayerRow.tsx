/**
 * [INPUT]: depends on @dnd-kit/sortable, @dnd-kit/utilities, Layer/GroupLayer types, InlineEditableLabel, STUDIO_CSS and STUDIO_TEXT_MUTED_CLS from @/components/ui/studioTokens, StudioIcons (LayerTypeIcon, GroupIcon, LockIcon, UnlockIcon), and ItemData from ./constants
 * [OUTPUT]: exports SortableLayer, SortableChild, SortableGroup, DragPreview, and prop interfaces (SortableLayerProps, SortableChildProps, SortableGroupProps) with dual-theme semantic contrast, SVG icons, keyboard focus-within, touch visibility, and ARIA state
 * [POS]: sortable layer tree row components inside src/components/panels/layers rendered by LayersPanel
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Layer, GroupLayer } from '@/types'
import { InlineEditableLabel } from '@/components/ui/InlineEditableLabel'
import { STUDIO_CSS, STUDIO_TEXT_MUTED_CLS } from '@/components/ui/studioTokens'
import { GroupIcon, LayerTypeIcon, LockIcon, UnlockIcon } from '@/components/ui/StudioIcons'
import type { ItemData } from './constants'

const ROW_ACTION_VISIBILITY_CLS =
  'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity'
const CHILD_ACTION_VISIBILITY_CLS =
  'opacity-0 group-hover/child:opacity-100 group-focus-within/child:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity'
const ACTION_FOCUS_CLS = 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent'

// ─── SortableLayer (regular top-level layers) ────────────────────────────────

export interface SortableLayerProps {
  layer: Layer
  isSelected: boolean
  isMultiSelected: boolean
  onSelect: (id: string) => void
  onCtrlSelect: (id: string) => void
  onContextMenu: (e: React.MouseEvent, id: string) => void
  onVisibilityToggle: (id: string, visible: boolean) => void
  onLockToggle: (id: string, locked: boolean) => void
  onMenuOpen: (e: React.MouseEvent, id: string) => void
  onRename: (name: string) => void
}

export function SortableLayer({
  layer, isSelected, isMultiSelected,
  onSelect, onCtrlSelect, onContextMenu, onVisibilityToggle, onLockToggle, onMenuOpen, onRename,
}: SortableLayerProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: layer.id,
    data: { container: 'root' } satisfies ItemData,
  })
  const showActions = isSelected || isMultiSelected
  const actionVisibilityCls = showActions ? 'opacity-100' : ROW_ACTION_VISIBILITY_CLS
  const lockVisibilityCls = showActions || layer.locked ? 'opacity-100' : ROW_ACTION_VISIBILITY_CLS

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      onContextMenu={(e) => onContextMenu(e, layer.id)}
      className={`group relative mx-1.5 my-0.5 flex items-center gap-1 rounded-xl px-2 py-1.5 transition-colors ${
        isSelected
          ? 'bg-pill-active-bg text-pill-active-fg'
          : isMultiSelected
            ? 'bg-accent-soft text-ink'
            : 'text-ink-secondary hover:bg-panel-hover hover:text-ink'
      }`}
      onClick={(e) => { if (e.ctrlKey || e.metaKey) onCtrlSelect(layer.id); else onSelect(layer.id) }}
    >
      <button
        type="button"
        {...attributes} {...listeners}
        aria-label={`Drag ${layer.name}`}
        style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
        className={`flex h-5 w-4 shrink-0 items-center justify-center rounded text-xs transition-colors ${
          isSelected ? 'text-pill-active-fg/80 hover:bg-pill-active-fg/12' : 'text-muted hover:bg-panel-hover'
        } ${actionVisibilityCls} ${ACTION_FOCUS_CLS}`}
        onClick={(e) => e.stopPropagation()}
      ><span aria-hidden="true">⠿</span></button>

      <button
        type="button"
        aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
        aria-pressed={layer.visible}
        onClick={(e) => { e.stopPropagation(); onVisibilityToggle(layer.id, !layer.visible) }}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs transition-colors ${
          isSelected
            ? (layer.visible ? 'text-pill-active-fg hover:bg-pill-active-fg/12' : 'text-pill-active-fg/75 hover:bg-pill-active-fg/12')
            : (layer.visible ? 'text-ink hover:bg-panel-hover' : 'text-muted hover:bg-panel-hover')
        } ${ACTION_FOCUS_CLS}`}
      ><span aria-hidden="true">{layer.visible ? '◉' : '○'}</span></button>

      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center ${isSelected ? 'text-pill-active-fg/80' : 'text-muted'}`}
        aria-hidden="true"
      >
        <LayerTypeIcon type={layer.type} size={13} />
      </span>

      <InlineEditableLabel
        value={layer.name}
        onCommit={onRename}
        className={`flex-1 truncate text-xs font-medium ${isSelected ? 'text-pill-active-fg' : 'text-ink-secondary'}`}
        style={{ cursor: 'text' }}
      />

      <button
        type="button"
        aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
        aria-pressed={layer.locked}
        onClick={(e) => { e.stopPropagation(); onLockToggle(layer.id, !layer.locked) }}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors ${
          isSelected
            ? 'text-pill-active-fg/80 hover:bg-pill-active-fg/12'
            : (layer.locked ? 'text-ink hover:bg-panel-hover' : 'text-muted hover:bg-panel-hover')
        } ${lockVisibilityCls} ${ACTION_FOCUS_CLS}`}
      >{layer.locked ? <LockIcon size={12} /> : <UnlockIcon size={12} />}</button>

      <button
        type="button"
        aria-label={`Open ${layer.name} layer menu`}
        aria-haspopup="menu"
        onClick={(e) => { e.stopPropagation(); onMenuOpen(e, layer.id) }}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs transition-colors ${
          isSelected
            ? 'text-pill-active-fg/80 hover:bg-pill-active-fg/12 hover:text-pill-active-fg'
            : `${STUDIO_TEXT_MUTED_CLS} hover:bg-panel-hover hover:text-ink`
        } ${actionVisibilityCls} ${ACTION_FOCUS_CLS}`}
      ><span aria-hidden="true">⋮</span></button>
    </div>
  )
}

// ─── SortableChild (layer inside a group) ────────────────────────────────────

export interface SortableChildProps {
  child: Layer
  groupId: string
  isSelected: boolean
  onSelect: () => void
  onRename: (name: string) => void
}

export function SortableChild({ child, groupId, isSelected, onSelect, onRename }: SortableChildProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: child.id,
    data: { container: 'group', groupId } satisfies ItemData,
  })
  const dragVisibilityCls = isSelected ? 'opacity-100' : CHILD_ACTION_VISIBILITY_CLS

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      className={`group/child relative flex items-center gap-1 rounded-lg py-1.5 pr-2 transition-colors ${
        isSelected
          ? 'bg-pill-active-bg text-pill-active-fg'
          : 'text-ink-secondary hover:bg-panel-hover hover:text-ink'
      }`}
      onClick={(e) => { e.stopPropagation(); onSelect() }}
    >
      {/* Horizontal connector tick */}
      <span className="absolute -left-[11px] top-1/2 h-px w-[11px] -translate-y-1/2 bg-border" />

      {/* Drag handle */}
      <button
        type="button"
        {...attributes} {...listeners}
        aria-label={`Drag ${child.name}`}
        style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
        className={`ml-0.5 flex h-4 w-3 shrink-0 items-center justify-center rounded text-[10px] ${
          isSelected ? 'text-pill-active-fg/80 hover:bg-pill-active-fg/12' : 'text-muted hover:bg-panel-hover'
        } ${dragVisibilityCls} ${ACTION_FOCUS_CLS}`}
        onClick={(e) => e.stopPropagation()}
      ><span aria-hidden="true">⠿</span></button>

      <span className={`flex h-4 w-4 shrink-0 items-center justify-center ${isSelected ? 'text-pill-active-fg/80' : 'text-muted'}`} aria-hidden="true">
        <LayerTypeIcon type={child.type} size={12} />
      </span>
      <InlineEditableLabel
        value={child.name}
        onCommit={onRename}
        className={`flex-1 truncate text-xs ${isSelected ? 'font-medium text-pill-active-fg' : 'text-ink-secondary'}`}
        style={{ cursor: 'text' }}
      />
    </div>
  )
}

// ─── SortableGroup ────────────────────────────────────────────────────────────

export interface SortableGroupProps {
  layer: GroupLayer
  isSelected: boolean
  isMultiSelected: boolean
  isCollapsed: boolean
  isEditingThisGroup: boolean
  selectedChildId: string | null
  onToggleCollapse: () => void
  onSelect: (id: string) => void
  onCtrlSelect: (id: string) => void
  onContextMenu: (e: React.MouseEvent, id: string) => void
  onVisibilityToggle: (id: string, visible: boolean) => void
  onLockToggle: (id: string, locked: boolean) => void
  onMenuOpen: (e: React.MouseEvent, id: string) => void
  onSelectChild: (childId: string) => void
  onRename: (name: string) => void
  onRenameChild: (childId: string, name: string) => void
}

export function SortableGroup({
  layer, isSelected, isMultiSelected, isCollapsed,
  isEditingThisGroup, selectedChildId,
  onToggleCollapse, onSelect, onCtrlSelect, onContextMenu,
  onVisibilityToggle, onLockToggle, onMenuOpen, onSelectChild,
  onRename, onRenameChild,
}: SortableGroupProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: layer.id,
    data: { container: 'root', isGroup: true } satisfies ItemData,
  })
  const showActions = isSelected || isMultiSelected
  const actionVisibilityCls = showActions ? 'opacity-100' : ROW_ACTION_VISIBILITY_CLS
  const lockVisibilityCls = showActions || layer.locked ? 'opacity-100' : ROW_ACTION_VISIBILITY_CLS

  const reversedChildren = [...layer.children].reverse()
  const reversedChildIds = reversedChildren.map((c) => c.id)

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      onContextMenu={(e) => onContextMenu(e, layer.id)}
      className={`relative mx-1.5 my-0.5 rounded-xl transition-colors ${
        isSelected
          ? 'bg-accent-soft'
          : isMultiSelected
            ? 'bg-accent-soft/70'
            : 'bg-panel-subtle/50 hover:bg-panel-subtle'
      }`}
    >
      {/* Group header */}
      <div
        className="group flex items-center gap-1 px-2 py-1.5"
        onClick={(e) => { if (e.ctrlKey || e.metaKey) onCtrlSelect(layer.id); else onSelect(layer.id) }}
      >
        <button
          type="button"
          {...attributes} {...listeners}
          aria-label={`Drag ${layer.name}`}
          style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
          className={`flex h-5 w-4 shrink-0 items-center justify-center rounded text-xs text-accent-text hover:bg-panel-hover ${actionVisibilityCls} ${ACTION_FOCUS_CLS}`}
          onClick={(e) => e.stopPropagation()}
        ><span aria-hidden="true">⠿</span></button>

        <button
          type="button"
          aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
          aria-pressed={layer.visible}
          onClick={(e) => { e.stopPropagation(); onVisibilityToggle(layer.id, !layer.visible) }}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs hover:bg-panel-hover ${
            layer.visible ? 'text-ink' : 'text-muted'
          } ${ACTION_FOCUS_CLS}`}
        ><span aria-hidden="true">{layer.visible ? '◉' : '○'}</span></button>

        <button
          type="button"
          aria-label={isCollapsed ? `Expand ${layer.name}` : `Collapse ${layer.name}`}
          aria-expanded={!isCollapsed}
          onClick={(e) => { e.stopPropagation(); onToggleCollapse() }}
          title={isCollapsed ? 'Expand group' : 'Collapse group'}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] text-accent-text hover:bg-panel-hover ${ACTION_FOCUS_CLS}`}
          style={{ transition: 'transform 0.15s', transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}
        ><span aria-hidden="true">▼</span></button>

        <span className="flex h-4 w-4 shrink-0 items-center justify-center text-accent-text" aria-hidden="true">
          <GroupIcon size={13} />
        </span>

        <InlineEditableLabel
          value={layer.name}
          onCommit={onRename}
          className={`flex-1 truncate text-xs font-semibold ${isSelected ? 'text-ink' : 'text-accent-text'}`}
          style={{ cursor: 'text' }}
        />

        <span className="shrink-0 rounded-full bg-panel px-1.5 py-0.5 text-[10px] leading-none text-muted">
          {layer.children.length}
        </span>

        <button
          type="button"
          aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
          aria-pressed={layer.locked}
          onClick={(e) => { e.stopPropagation(); onLockToggle(layer.id, !layer.locked) }}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-panel-hover ${
            layer.locked ? 'text-ink' : 'text-muted'
          } ${lockVisibilityCls} ${ACTION_FOCUS_CLS}`}
        >{layer.locked ? <LockIcon size={12} /> : <UnlockIcon size={12} />}</button>

        <button
          type="button"
          aria-label={`Open ${layer.name} layer menu`}
          aria-haspopup="menu"
          onClick={(e) => { e.stopPropagation(); onMenuOpen(e, layer.id) }}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs hover:bg-panel-hover ${actionVisibilityCls} ${ACTION_FOCUS_CLS} ${STUDIO_TEXT_MUTED_CLS} hover:text-ink`}
        ><span aria-hidden="true">⋮</span></button>
      </div>

      {/* Children — nested SortableContext for intra-group reordering */}
      {!isCollapsed && (
        <div className="relative ml-7 mr-2 pb-2 pl-4">
          <div className="absolute bottom-2 left-[3px] top-1 w-px bg-border" />
          <SortableContext items={reversedChildIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-0.5">
              {reversedChildren.map((child) => (
                <SortableChild
                  key={child.id}
                  child={child}
                  groupId={layer.id}
                  isSelected={isEditingThisGroup && selectedChildId === child.id}
                  onSelect={() => onSelectChild(child.id)}
                  onRename={(name) => onRenameChild(child.id, name)}
                />
              ))}
            </div>
          </SortableContext>
        </div>
      )}
    </div>
  )
}

// ─── Drag preview (shown in DragOverlay) ─────────────────────────────────────

export function DragPreview({ label, type }: { label: string; type: Layer['type'] }) {
  return (
    <div
      className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs shadow-[var(--shadow-popover)]"
      style={{
        background: STUDIO_CSS.panelElevated,
        borderColor: 'color-mix(in srgb, var(--color-accent) 45%, transparent)',
        color: STUDIO_CSS.textPrimary,
        pointerEvents: 'none',
        minWidth: 120,
      }}
    >
      <span className="flex items-center" style={{ color: 'var(--color-accent)' }} aria-hidden="true">
        <LayerTypeIcon type={type} size={13} />
      </span>
      <span className="truncate font-medium">{label}</span>
    </div>
  )
}
