/**
 * [INPUT]: depends on useCallback and useRef from react; createPortal from react-dom; Layer type from @/types; ContextMenu from ./constants; contextMenu helpers and STUDIO_POPOVER_CLS from @/components/ui; useStudioLocale from @/i18n
 * [OUTPUT]: exports body-portaled LayerContextMenu component with dual-theme semantic contrast, WAI-ARIA menu roles, viewport clamping, and Escape/keyboard navigation
 * [POS]: floating right-click layer menu inside src/components/panels/layers
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Layer } from '@/types'
import { useClampedMenuPosition, useContextMenuKeyboard } from '@/components/ui/contextMenu'
import { STUDIO_POPOVER_CLS } from '@/components/ui/studioTokens'
import { useStudioLocale } from '@/i18n'
import type { ContextMenu } from './constants'

const ESTIMATED_MENU_WIDTH = 160
const ESTIMATED_ITEM_HEIGHT = 32

interface LayerContextMenuProps {
  contextMenu: ContextMenu
  layers: Layer[]
  clipboard: Layer[] | null
  onMenuAction: (action: string, layerId: string) => void
  onClose?: () => void
}

export function LayerContextMenu({
  contextMenu,
  layers,
  clipboard,
  onMenuAction,
  onClose,
}: LayerContextMenuProps) {
  const { t } = useStudioLocale()
  const menuRef = useRef<HTMLDivElement>(null)
  const ctxLayer = layers.find((l) => l.id === contextMenu.layerId)
  const menuItems = [
    { action: 'copy', label: t.layers.contextMenu.copy },
    { action: 'cut', label: t.layers.contextMenu.cut },
    ...(clipboard ? [{ action: 'paste', label: t.layers.contextMenu.paste }] : []),
    { action: 'duplicate', label: t.layers.contextMenu.duplicate },
    { action: 'up', label: t.layers.contextMenu.moveUp },
    { action: 'down', label: t.layers.contextMenu.moveDown },
    ...(ctxLayer?.type === 'group' ? [{ action: 'dissolve', label: t.layers.contextMenu.dissolveGroup }] : []),
    { action: 'delete', label: t.layers.contextMenu.delete },
  ]

  const dismiss = useCallback(() => {
    if (onClose) onClose()
    else onMenuAction('dismiss', contextMenu.layerId)
  }, [onClose, onMenuAction, contextMenu.layerId])

  const estimatedHeight = menuItems.length * ESTIMATED_ITEM_HEIGHT + 8
  const position = useClampedMenuPosition(
    menuRef,
    contextMenu.x,
    contextMenu.y,
    ESTIMATED_MENU_WIDTH,
    estimatedHeight,
  )

  useContextMenuKeyboard(menuRef, true, dismiss)

  const menu = (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      aria-label={ctxLayer ? `${ctxLayer.name} ${t.layers.layers}` : t.layers.layers}
      className={`fixed z-[80] p-1 focus:outline-none ${STUDIO_POPOVER_CLS}`}
      style={{
        left: position.left,
        top: position.top,
        minWidth: 148,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {menuItems.map(({ action, label }) => (
        <button
          key={action}
          type="button"
          role="menuitem"
          className={`w-full rounded-lg px-3 py-1.5 text-left text-xs transition-colors hover:bg-panel-hover focus-visible:bg-panel-hover focus-visible:outline-none ${
            action === 'delete' ? 'text-danger' : 'text-ink'
          }`}
          onClick={() => onMenuAction(action, contextMenu.layerId)}
        >
          {label}
        </button>
      ))}
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(menu, document.body) : menu
}
