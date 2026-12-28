/**
 * [INPUT]: depends on react, react-dom createPortal, StudioIcons from @/components/ui/StudioIcons, STUDIO_POPOVER_CLS from @/components/ui/studioTokens, clampMenuPosition/useContextMenuKeyboard from @/components/ui/contextMenu, ReplaceScreenshotState from ./useReplaceScreenshot, and useStudioLocale from @/i18n
 * [OUTPUT]: exports ToolbarMoreMenu and ToolbarMoreMenuProps keyboard-accessible portal menu consolidating secondary Studio actions (Projects, Templates, Brand Kit, Replace Screenshot, Canvas format bar toggle via showFormatsBar/onToggleFormatsBar, Settings, Help, GitHub, plus mobile Canvas Size/Undo/Redo/Localization)
 * [POS]: overflow & secondary-tools menu inside src/components/toolbar; mounted by floating Toolbar at all viewport widths
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  CanvasSizeIcon,
  GitHubIcon,
  HelpCircleIcon,
  LanguagesIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  ProjectsIcon,
  RedoIcon,
  ReplaceImageIcon,
  SettingsIcon,
  TemplatesIcon,
  UndoIcon,
} from '@/components/ui/StudioIcons'
import { STUDIO_POPOVER_CLS } from '@/components/ui/studioTokens'
import { clampMenuPosition, useContextMenuKeyboard, type MenuPosition } from '@/components/ui/contextMenu'
import { useStudioLocale } from '@/i18n'
import type { ReplaceScreenshotState } from './useReplaceScreenshot'

const MORE_ACTIONS_LABEL: Record<string, string> = {
  en: 'More actions',
  zh: '更多操作',
  ja: 'その他の操作',
  ko: '더 보기',
}

const MORE_MENU_WIDTH = 220
const MORE_MENU_ESTIMATED_HEIGHT = 296
const MORE_MENU_GAP = 8

const MENU_ITEM_CLS =
  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink focus-visible:bg-panel-hover focus-visible:text-ink focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40'

export interface ToolbarMoreMenuProps {
  mode: 'editor' | 'localization'
  canUndo: boolean
  canRedo: boolean
  replaceScreenshot: ReplaceScreenshotState
  onUndo: () => void
  onRedo: () => void
  onOpenCanvasSize: () => void
  onOpenProjects: () => void
  onOpenTemplates: () => void
  onOpenBrandKit: () => void
  onTriggerReplaceScreenshot: () => void
  onOpenSettings: () => void
  onToggleLocalization: () => void
  onOpenHelp: () => void
  showFormatsBar?: boolean
  onToggleFormatsBar?: () => void
  /** Optional initial open state for deterministic unit tests. */
  defaultOpen?: boolean
}

export function ToolbarMoreMenu({
  mode,
  canUndo,
  canRedo,
  replaceScreenshot,
  onUndo,
  onRedo,
  onOpenCanvasSize,
  onOpenProjects,
  onOpenTemplates,
  onOpenBrandKit,
  onTriggerReplaceScreenshot,
  onOpenSettings,
  onToggleLocalization,
  onOpenHelp,
  showFormatsBar = false,
  onToggleFormatsBar,
  defaultOpen = false,
}: ToolbarMoreMenuProps) {
  const { uiLocale, t } = useStudioLocale()
  const [open, setOpen] = useState(defaultOpen)
  const [menuPos, setMenuPos] = useState<MenuPosition>({ left: 8, top: 62 })
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  )
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const moreLabel = MORE_ACTIONS_LABEL[uiLocale] ?? MORE_ACTIONS_LABEL.en

  const closeAndFocusTrigger = useCallback(() => {
    setOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
  }, [])

  useContextMenuKeyboard(menuRef, open, closeAndFocusTrigger)

  const updatePosition = useCallback(() => {
    const button = buttonRef.current
    if (!button || typeof window === 'undefined') return
    const vw = window.innerWidth
    setViewportWidth(vw)
    const rect = button.getBoundingClientRect()
    const measured = menuRef.current?.getBoundingClientRect()
    const width = measured && measured.width > 0 ? measured.width : MORE_MENU_WIDTH
    const height = measured && measured.height > 0 ? measured.height : MORE_MENU_ESTIMATED_HEIGHT
    setMenuPos(
      clampMenuPosition(
        rect.right - width,
        rect.bottom + MORE_MENU_GAP,
        width,
        height,
        vw,
        window.innerHeight,
      ),
    )
  }, [])

  useEffect(() => {
    if (!open) return
    const rafId = window.requestAnimationFrame(updatePosition)
    const handlePointerDown = (event: globalThis.MouseEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.cancelAnimationFrame(rafId)
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, updatePosition])

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev
      if (next) updatePosition()
      return next
    })
  }

  const runMenuAction = (action: () => void) => {
    // Move focus back to the mounted trigger button before unmounting the menu
    // portal so any dialog opened by `action` captures a live element to restore
    // focus to on Escape, and non-dialog actions never drop focus to document.body.
    buttonRef.current?.focus({ preventScroll: true })
    setOpen(false)
    action()
  }

  const menuPortal = open ? (
    <div
      ref={menuRef}
      role="menu"
      aria-label={moreLabel}
      data-testid="toolbar-more-menu"
      tabIndex={-1}
      className={`fixed z-[70] w-56 overflow-hidden p-1.5 ${STUDIO_POPOVER_CLS}`}
      style={{
        left: menuPos.left,
        top: menuPos.top,
      }}
    >
      {viewportWidth < 640 && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => runMenuAction(onOpenCanvasSize)}
            className={MENU_ITEM_CLS}
          >
            <CanvasSizeIcon size={14} className="text-muted" />
            <span>{t.toolbar.canvasSize}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={!canUndo}
            onClick={() => runMenuAction(onUndo)}
            className={MENU_ITEM_CLS}
          >
            <UndoIcon size={14} className="text-muted" />
            <span>{t.toolbar.undoTitle}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={!canRedo}
            onClick={() => runMenuAction(onRedo)}
            className={MENU_ITEM_CLS}
          >
            <RedoIcon size={14} className="text-muted" />
            <span>{t.toolbar.redoTitle}</span>
          </button>
          <div role="separator" className="my-1 h-px bg-border-subtle" />
        </>
      )}

      {viewportWidth < 768 && (
        <button
          type="button"
          role="menuitem"
          onClick={() => runMenuAction(onToggleLocalization)}
          className={MENU_ITEM_CLS}
        >
          <LanguagesIcon size={14} className="text-muted" />
          <span>{mode === 'localization' ? t.toolbar.backToDesign : t.toolbar.localization}</span>
        </button>
      )}

      <button
        type="button"
        role="menuitem"
        aria-label={t.toolbar.projects}
        onClick={() => runMenuAction(onOpenProjects)}
        className={MENU_ITEM_CLS}
      >
        <ProjectsIcon size={14} className="text-muted" />
        <span>{t.toolbar.projects}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        aria-label={t.toolbar.templates}
        onClick={() => runMenuAction(onOpenTemplates)}
        className={MENU_ITEM_CLS}
      >
        <TemplatesIcon size={14} className="text-muted" />
        <span>{t.toolbar.templates}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        aria-label={t.toolbar.brandKit}
        onClick={() => runMenuAction(onOpenBrandKit)}
        className={MENU_ITEM_CLS}
      >
        <PaletteIcon size={14} className="text-muted" />
        <span>{t.toolbar.brandKit}</span>
      </button>

      {onToggleFormatsBar && (
        <button
          type="button"
          role="menuitem"
          aria-label={t.context.canvasFormatAria}
          onClick={() => runMenuAction(onToggleFormatsBar)}
          className={MENU_ITEM_CLS}
        >
          <CanvasSizeIcon size={14} className="text-muted" />
          <span className="flex-1">{t.context.canvasFormatAria}</span>
          {showFormatsBar && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
        </button>
      )}

      <button
        type="button"
        role="menuitem"
        disabled={replaceScreenshot.disabled}
        title={replaceScreenshot.title}
        onClick={() => runMenuAction(onTriggerReplaceScreenshot)}
        className={MENU_ITEM_CLS}
      >
        <ReplaceImageIcon size={14} className="text-muted" />
        <span>{replaceScreenshot.label}</span>
      </button>

      <div role="separator" className="my-1 h-px bg-border-subtle" />

      <button
        type="button"
        role="menuitem"
        aria-label={t.toolbar.settings}
        onClick={() => runMenuAction(onOpenSettings)}
        className={MENU_ITEM_CLS}
      >
        <SettingsIcon size={14} className="text-muted" />
        <span>{t.toolbar.settings}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        aria-label={t.toolbar.help}
        onClick={() => runMenuAction(onOpenHelp)}
        className={MENU_ITEM_CLS}
      >
        <HelpCircleIcon size={14} className="text-muted" />
        <span>{t.toolbar.help}</span>
      </button>

      <a
        href="https://github.com/imwarn/moklu"
        target="_blank"
        rel="noopener noreferrer"
        role="menuitem"
        aria-label={t.toolbar.githubTitle}
        onClick={() => setOpen(false)}
        className={MENU_ITEM_CLS}
      >
        <GitHubIcon size={14} className="text-muted" />
        <span>GitHub</span>
      </a>
    </div>
  ) : null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-testid="toolbar-more-btn"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={moreLabel}
        title={moreLabel}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
          open
            ? 'bg-pill-active-bg text-pill-active-fg'
            : 'text-muted hover:bg-panel-hover hover:text-ink'
        }`}
      >
        <MoreHorizontalIcon size={15} />
      </button>

      {menuPortal && (typeof document !== 'undefined' ? createPortal(menuPortal, document.body) : menuPortal)}
    </>
  )
}
