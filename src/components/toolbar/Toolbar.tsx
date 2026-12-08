/**
 * [INPUT]: depends on react, zustand useShallow, useEditorStore/useUndoRedo from @/store, useProjectsStore from @/store/projects, useThemeStore from @/theme/themeStore, clearStoredCanvasBackdrop from @/components/canvas/stage/backdropPresets, Logo, ProjectBackupBadge, ToolbarMoreMenu, useReplaceScreenshot, StudioIcons, STUDIO_ISLAND_CLS/STUDIO_POPOVER_CLS, useContextMenuKeyboard, lightweight modals, lazy HelpModal wrapped in ChunkErrorBoundary, stageRegistry, export helpers, buildLocalizedPath from @/seo, and STUDIO_UI_LOCALES/useStudioLocale from @/i18n
 * [OUTPUT]: exports Toolbar floating-island component with streamlined borderless actions, theme switcher synced to canvas backdrop, Quick Design, Canvas Size, undo/redo, quick PNG + primary Export CTA, localization toggle, Studio UI language switcher, and always-available ToolbarMoreMenu
 * [POS]: floating top chrome bar of StudioPage inside src/components/toolbar
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState, useRef, useEffect, useCallback, lazy, Suspense, type MouseEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useEditorStore, useUndoRedo } from '@/store'
import { notifyProjectConflict, useProjectsStore } from '@/store/projects'
import { ProjectConflictError } from '@/store/storage/types'
import { useThemeStore } from '@/theme/themeStore'
import { clearStoredCanvasBackdrop } from '@/components/canvas/stage/backdropPresets'
import { Logo } from '@/components/toolbar/Logo'
import { QuickDesignModal } from '@/components/panels/QuickDesignModal'
import { CanvasSizeModal } from '@/components/panels/CanvasSizeModal'
import { ProjectsModal } from '@/components/panels/ProjectsModal'
import { TemplatesModal } from '@/components/panels/TemplatesModal'
import { SettingsModal } from '@/components/panels/SettingsModal'
import { ChunkErrorBoundary } from '@/components/common/ChunkErrorBoundary'
import { useReplaceScreenshot } from '@/components/toolbar/useReplaceScreenshot'
import { ProjectBackupBadge } from '@/components/toolbar/ProjectBackupBadge'
import { ToolbarMoreMenu } from '@/components/toolbar/ToolbarMoreMenu'
import {
  ArrowLeftIcon,
  CanvasSizeIcon,
  DownloadIcon,
  GlobeIcon,
  GroupIcon,
  LanguagesIcon,
  LoaderIcon,
  MoonIcon,
  RedoIcon,
  SparklesIcon,
  SunIcon,
  UndoIcon,
} from '@/components/ui/StudioIcons'
import { STUDIO_ISLAND_CLS, STUDIO_POPOVER_CLS } from '@/components/ui/studioTokens'
import { useContextMenuKeyboard } from '@/components/ui/contextMenu'
import { getStage } from '@/utils/stageRegistry'
import { exportSlide, downloadDataUrl } from '@/utils/export'
import { runExclusiveCapture, waitForStageSettled } from '@/utils/stageCapture'
import { buildLocalizedPath } from '@/seo'
import { STUDIO_UI_LOCALES, useStudioLocale } from '@/i18n'

// Keep heavyweight markdown-backed HelpModal lazy and strictly mounted only when open.
const HelpModal = lazy(() =>
  import('@/components/panels/HelpModal').then((m) => ({ default: m.HelpModal })),
)

interface ToolbarProps {
  mode: 'editor' | 'localization'
  onSetMode: (mode: 'editor' | 'localization') => void
  homeHref?: string
  onNavigateHome?: () => void
  onOpenExport?: () => void
  showFormatsBar?: boolean
  onToggleFormatsBar?: () => void
}

export function Toolbar({
  mode,
  onSetMode,
  homeHref = '/',
  onNavigateHome,
  onOpenExport,
  showFormatsBar,
  onToggleFormatsBar,
}: ToolbarProps) {
  const { uiLocale, t, onChangeLocale } = useStudioLocale()
  const {
    project,
    activeSlideGroupId,
    selectedLayerIds,
    createGroup,
  } = useEditorStore(useShallow((s) => ({
    project: s.project,
    activeSlideGroupId: s.activeSlideGroupId,
    selectedLayerIds: s.selectedLayerIds,
    createGroup: s.createGroup,
  })))

  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)

  const handleToggleTheme = useCallback(() => {
    toggleTheme()
    clearStoredCanvasBackdrop()
  }, [toggleTheme])

  const { undo, redo, canUndo, canRedo } = useUndoRedo()
  const replaceScreenshot = useReplaceScreenshot()
  const replaceInputRef = useRef<HTMLInputElement>(null)
  const triggerReplaceScreenshot = useCallback(() => {
    replaceInputRef.current?.click()
  }, [])

  // Projects store — for save indicator + rename
  const { projects, renameProject } = useProjectsStore(
    useShallow((s) => ({
      projects: s.projects,
      renameProject: s.renameProject,
    })),
  )
  const activeProjectMeta = projects.find((p) => p.id === project.id)

  // Inline project name editing
  const [editingName, setEditingName] = useState(false)
  const [tempName, setTempName] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const nameButtonRef = useRef<HTMLButtonElement>(null)

  const displayProjectName =
    !project.name || project.name === 'Untitled Project'
      ? t.common.untitledProject
      : project.name

  function startEditingName() {
    setTempName(project.name)
    setEditingName(true)
  }

  function restoreNameButtonFocus() {
    window.requestAnimationFrame(() => {
      nameButtonRef.current?.focus({ preventScroll: true })
    })
  }

  function commitName(restoreFocus = false) {
    const trimmed = tempName.trim()
    if (trimmed && trimmed !== project.name) {
      renameProject(project.id, trimmed).catch((err) => {
        if (err instanceof ProjectConflictError) notifyProjectConflict(err.projectId)
        else console.error('[Moklu] Failed to rename project', err)
      })
    }
    setEditingName(false)
    if (restoreFocus) restoreNameButtonFocus()
  }

  function cancelName() {
    setEditingName(false)
    restoreNameButtonFocus()
  }

  useEffect(() => {
    if (editingName) nameInputRef.current?.select()
  }, [editingName])

  const [projectsOpen, setProjectsOpen] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [canvasSizeOpen, setCanvasSizeOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<'ai' | 'brand' | 'pano'>('ai')
  const [helpOpen, setHelpOpen] = useState(false)
  const [isQuickExporting, setIsQuickExporting] = useState(false)
  const [quickExportError, setQuickExportError] = useState<string | null>(null)
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const langMenuRef = useRef<HTMLDivElement>(null)
  const langTriggerRef = useRef<HTMLButtonElement>(null)
  const langPopoverRef = useRef<HTMLDivElement>(null)

  const closeLangMenu = useCallback(() => {
    setLangMenuOpen(false)
    langTriggerRef.current?.focus({ preventScroll: true })
  }, [])

  useContextMenuKeyboard(langPopoverRef, langMenuOpen, closeLangMenu)

  useEffect(() => {
    if (!langMenuOpen) return
    const handlePointerDown = (event: globalThis.MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [langMenuOpen])

  const activeLocaleOption =
    STUDIO_UI_LOCALES.find((item) => item.code === uiLocale) ?? STUDIO_UI_LOCALES[0]
  const activeSlideGroup = project.slideGroups.find((g) => g.id === activeSlideGroupId)

  const exportQuickPng = async () => {
    if (isQuickExporting) return
    const stage = getStage()
    if (!stage || !activeSlideGroup) return
    try {
      setIsQuickExporting(true)
      setQuickExportError(null)
      await runExclusiveCapture(async () => {
        await waitForStageSettled(stage, { timeoutMs: 1800 })
        const png = await exportSlide(stage, 0, activeSlideGroup)
        downloadDataUrl(png, 'moklu.png')
      })
    } catch (error) {
      setQuickExportError(error instanceof Error ? error.message : String(error))
    } finally {
      setIsQuickExporting(false)
    }
  }

  // Saved indicator — flashes "Saved" briefly after updatedAt changes
  const [saveLabel, setSaveLabel] = useState<'saved' | 'saving' | null>(null)
  const saveLabelTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!activeProjectMeta) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveLabel('saved')
    if (saveLabelTimer.current) clearTimeout(saveLabelTimer.current)
    saveLabelTimer.current = setTimeout(() => setSaveLabel(null), 2000)
    return () => {
      if (saveLabelTimer.current) clearTimeout(saveLabelTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProjectMeta?.updatedAt])

  const ghostBtnCls =
    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink'

  return (
    <header
      className={`flex h-12 w-full shrink-0 items-center justify-between gap-2 px-2.5 sm:px-3 ${STUDIO_ISLAND_CLS}`}
    >
      {/* Always-mounted file input shared with More menu Replace Screenshot item */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label={t.toolbar.replaceScreenshotInputAria}
        onChange={(e) => {
          void replaceScreenshot.onUpload(e.target.files?.[0])
          e.currentTarget.value = ''
        }}
      />

      {/* Lightweight Studio modals are bundled inside lazy StudioPage; HelpModal stays gated & resilient */}
      <QuickDesignModal open={quickOpen} onClose={() => setQuickOpen(false)} />
      <CanvasSizeModal open={canvasSizeOpen} onClose={() => setCanvasSizeOpen(false)} />
      <ProjectsModal open={projectsOpen} onClose={() => setProjectsOpen(false)} />
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <SettingsModal
        key={settingsOpen ? `open-${settingsTab}` : 'closed'}
        open={settingsOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsOpen(false)}
      />
      {helpOpen && (
        <ChunkErrorBoundary
          locale={uiLocale}
          variant="inline"
          onReset={() => setHelpOpen(false)}
        >
          <Suspense fallback={null}>
            <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
          </Suspense>
        </ChunkErrorBoundary>
      )}

      {/* Left section — navigation, identity, project name, undo/redo (never overflow-x-auto) */}
      <div
        data-testid="toolbar-left"
        className="flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5"
      >
        <a
          href={homeHref}
          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
            if (
              onNavigateHome &&
              e.button === 0 &&
              !e.metaKey &&
              !e.ctrlKey &&
              !e.shiftKey &&
              !e.altKey
            ) {
              e.preventDefault()
              onNavigateHome()
            }
          }}
          title={t.toolbar.backToToolsTitle}
          aria-label={t.toolbar.backToToolsTitle}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-panel-hover hover:text-ink"
        >
          <ArrowLeftIcon size={14} />
          <span className="max-[1279px]:hidden">{t.toolbar.tools}</span>
        </a>

        <div className="h-4 w-px shrink-0 bg-border-subtle" />

        <Logo compactOnMobile />

        {editingName ? (
          <input
            ref={nameInputRef}
            aria-label={t.toolbar.renameProjectTitle}
            value={tempName}
            onChange={(e) => setTempName(e.target.value)}
            onBlur={() => commitName(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commitName(true) }
              if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelName() }
            }}
            className="w-28 min-w-0 shrink rounded-lg border border-accent/60 bg-panel-subtle px-2 py-1 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent sm:w-40 sm:shrink-0"
          />
        ) : (
          <button
            ref={nameButtonRef}
            type="button"
            onClick={startEditingName}
            title={t.toolbar.renameProjectTitle}
            className="hidden min-w-0 max-w-[clamp(80px,12vw,180px)] shrink cursor-text truncate whitespace-nowrap rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink min-[820px]:inline-block"
          >
            {displayProjectName}
          </button>
        )}

        <div className="hidden h-4 w-px shrink-0 bg-border-subtle min-[640px]:block" />

        {/* Undo / Redo */}
        <div className="hidden shrink-0 items-center gap-0.5 min-[640px]:flex">
          <button
            type="button"
            onClick={() => undo()}
            disabled={!canUndo}
            title={t.toolbar.undoTitle}
            aria-label={t.toolbar.undoTitle}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <UndoIcon size={14} />
          </button>
          <button
            type="button"
            onClick={() => redo()}
            disabled={!canRedo}
            title={t.toolbar.redoTitle}
            aria-label={t.toolbar.redoTitle}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RedoIcon size={14} />
          </button>
        </div>

        {/* Core creation shortcuts */}
        <div className="hidden h-4 w-px shrink-0 bg-border-subtle min-[640px]:block" />

        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          title={t.toolbar.quickDesignTitle}
          aria-label={t.toolbar.quickDesignAria}
          className="inline-flex min-w-0 shrink items-center gap-1.5 whitespace-nowrap rounded-xl bg-panel-subtle px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-panel-hover min-[640px]:shrink-0"
        >
          <SparklesIcon size={13} className="shrink-0 text-accent" />
          <span className="truncate">{t.toolbar.quickDesign}</span>
        </button>

        <button
          type="button"
          onClick={() => setCanvasSizeOpen(true)}
          title={t.toolbar.canvasSizeTitle}
          className={`hidden min-[640px]:inline-flex ${ghostBtnCls}`}
        >
          <CanvasSizeIcon size={13} className="text-muted" />
          <span>{t.toolbar.canvasSize}</span>
          {activeSlideGroup && (
            <span className="hidden font-mono text-[11px] tabular-nums text-muted min-[1180px]:inline">
              {activeSlideGroup.slideWidth}×{activeSlideGroup.slideHeight}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSetMode(mode === 'localization' ? 'editor' : 'localization')}
          title={t.toolbar.localizationTitle}
          aria-label={mode === 'localization' ? t.toolbar.backToDesign : t.toolbar.localization}
          aria-pressed={mode === 'localization'}
          className={`hidden items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors min-[768px]:inline-flex ${
            mode === 'localization'
              ? 'bg-pill-active-bg text-pill-active-fg'
              : 'text-ink-secondary hover:bg-panel-hover hover:text-ink'
          }`}
        >
          <LanguagesIcon size={13} />
          <span className="max-[1023px]:hidden">
            {mode === 'localization' ? t.toolbar.backToDesign : t.toolbar.localization}
          </span>
        </button>

        {selectedLayerIds.length >= 2 && (
          <button
            type="button"
            onClick={() => createGroup(selectedLayerIds)}
            title={t.toolbar.groupLayersTitle}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-accent-text transition-colors hover:bg-accent/20"
          >
            <GroupIcon size={13} />
            <span>{t.toolbar.groupLayers} ({selectedLayerIds.length})</span>
          </button>
        )}

        {quickExportError && (
          <div
            role="alert"
            title={quickExportError}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 px-2 py-0.5 text-xs text-danger"
          >
            <span className="max-w-32 truncate">{t.toolbar.exportError}</span>
            <button
              type="button"
              onClick={() => setQuickExportError(null)}
              aria-label={t.common.close}
              title={t.common.close}
              className="rounded px-0.5 transition-colors hover:bg-danger/20"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        )}

        {saveLabel && (
          <span
            role="status"
            aria-live="polite"
            className="hidden shrink-0 whitespace-nowrap text-[11px] text-success min-[1360px]:inline"
          >
            {saveLabel === 'saving' ? t.toolbar.saving : t.toolbar.saved}
          </span>
        )}

        <ProjectBackupBadge />
      </div>

      {/* Right section — Theme, Language, Quick PNG, Primary Export CTA, More menu */}
      <div data-testid="toolbar-right" className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        {/* Theme toggle (Light / Dark) — syncs canvas dot-grid backdrop automatically */}
        <button
          type="button"
          data-testid="toolbar-theme-btn"
          onClick={handleToggleTheme}
          aria-label={t.toolbar.themeToggleAria}
          title={resolvedTheme === 'dark' ? t.common.light : t.common.dark}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-panel-hover hover:text-ink"
        >
          {resolvedTheme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
        </button>

        {/* Compact Studio UI Language Switcher */}
        <div ref={langMenuRef} className="relative">
          <button
            ref={langTriggerRef}
            type="button"
            data-testid="toolbar-lang-btn"
            onClick={() => setLangMenuOpen((open) => !open)}
            aria-expanded={langMenuOpen}
            aria-haspopup="menu"
            aria-label={t.toolbar.uiLanguageAria}
            title={t.toolbar.uiLanguageTitle}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
          >
            <GlobeIcon size={13} className="text-muted" />
            <span className="max-[419px]:hidden">{activeLocaleOption.shortLabel}</span>
          </button>
          {langMenuOpen && (
            <div
              ref={langPopoverRef}
              role="menu"
              aria-label={t.toolbar.uiLanguageAria}
              tabIndex={-1}
              className={`absolute right-0 top-full z-[70] mt-2 w-36 overflow-hidden p-1 ${STUDIO_POPOVER_CLS}`}
            >
              {STUDIO_UI_LOCALES.map((item) => {
                const href = buildLocalizedPath(item.code, 'studio')
                const active = item.code === uiLocale
                return (
                  <a
                    key={item.code}
                    href={href}
                    hrefLang={item.code}
                    role="menuitem"
                    aria-current={active ? 'true' : undefined}
                    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                      setLangMenuOpen(false)
                      if (
                        onChangeLocale &&
                        event.button === 0 &&
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.shiftKey &&
                        !event.altKey
                      ) {
                        event.preventDefault()
                        onChangeLocale(item.code)
                      }
                    }}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                      active
                        ? 'bg-pill-active-bg font-medium text-pill-active-fg'
                        : 'text-ink-secondary hover:bg-panel-hover hover:text-ink'
                    }`}
                  >
                    <span>{item.nativeName}</span>
                    <span className="text-[10px] uppercase opacity-60">{item.code}</span>
                  </a>
                )
              })}
            </div>
          )}
        </div>

        {/* Quick 1-click active-canvas PNG download */}
        <button
          type="button"
          disabled={isQuickExporting}
          aria-busy={isQuickExporting}
          onClick={() => { void exportQuickPng() }}
          title={t.toolbar.quickPngTitle}
          aria-label={t.toolbar.quickPngTitle}
          className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isQuickExporting ? <LoaderIcon size={13} /> : <DownloadIcon size={13} />}
          <span className="max-[479px]:hidden">PNG</span>
        </button>

        {/* Primary CTA: Export (Signal Orange accent) */}
        {onOpenExport && (
          <button
            type="button"
            data-testid="toolbar-export-btn"
            onClick={onOpenExport}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-accent-strong px-2.5 text-xs font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent sm:px-3.5"
          >
            <span>{t.slides.export}</span>
          </button>
        )}

        {/* Secondary actions overflow menu (always visible) */}
        <ToolbarMoreMenu
          mode={mode}
          canUndo={canUndo}
          canRedo={canRedo}
          replaceScreenshot={replaceScreenshot}
          onUndo={() => undo()}
          onRedo={() => redo()}
          onOpenCanvasSize={() => setCanvasSizeOpen(true)}
          onOpenProjects={() => setProjectsOpen(true)}
          onOpenTemplates={() => setTemplatesOpen(true)}
          onOpenBrandKit={() => {
            setSettingsTab('brand')
            setSettingsOpen(true)
          }}
          onTriggerReplaceScreenshot={triggerReplaceScreenshot}
          onOpenSettings={() => {
            setSettingsTab('ai')
            setSettingsOpen(true)
          }}
          onToggleLocalization={() => onSetMode(mode === 'localization' ? 'editor' : 'localization')}
          onOpenHelp={() => setHelpOpen(true)}
          showFormatsBar={showFormatsBar}
          onToggleFormatsBar={onToggleFormatsBar}
        />
      </div>
    </header>
  )
}
