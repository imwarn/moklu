/**
 * [INPUT]: depends on react, konva, zustand useShallow, Toolbar, LayersPanel, PreviewModal, ExportModal, PropertiesPanel, SlideNavigator, StageCanvas, computeFitViewport from @/components/canvas/stage/useStageViewport, EditingContext, AppLoadingScreen, ConfirmDialog, ChunkErrorBoundary, StudioIcons, STUDIO_ISLAND_CLS, useThumbnails, useImageCacheWarmer, useEditorStore/useUndoRedo, ensureProjectsBootstrapped/useProjectsStore, resolveGroupView/selectProjectFamilies, getEffectivePano/getPanoTotalWidth from @/utils/panoGeometry, registerStage, getScopedEditingIndicator, studioShortcuts, applyDocumentTheme/useThemeStore from @/theme/themeStore, buildLocalizedPath/LocaleCode from @/seo, and StudioLocaleProvider/getStudioDictionary from @/i18n
 * [OUTPUT]: exports StudioPage component implementing the canvas-first floating-island Konva editor with dual light/dark theme sync, GPU-composited collapsible left sidebar & selection-driven right inspector transitions, unified bottom dock, stacked on-demand editing context/group-edit/mobile nav chrome, localization view, and keyboard shortcuts
 * [POS]: lazy-loaded full Studio editor page mounted by src/App.tsx on /studio and /<locale>/studio routes
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useRef, useEffect, useState, useCallback, lazy, Suspense } from 'react'
import type Konva from 'konva'
import { useShallow } from 'zustand/react/shallow'
import { Toolbar } from '@/components/toolbar/Toolbar'
import { LayersPanel } from '@/components/panels/LayersPanel'
import { PreviewModal } from '@/components/panels/PreviewModal'
import { ExportModal } from '@/components/panels/ExportModal'
import { PropertiesPanel } from '@/components/panels/PropertiesPanel'
import { SlideNavigator } from '@/components/panels/SlideNavigator'
import { StageCanvas } from '@/components/canvas/StageCanvas'
import { computeFitViewport } from '@/components/canvas/stage/useStageViewport'
import { EditingContextAlert, EditingContextBar } from '@/components/canvas/EditingContext'
import { AppLoadingScreen } from '@/components/AppLoadingScreen'
import { useThumbnails } from '@/hooks/useThumbnails'
import { useImageCacheWarmer } from '@/hooks/useImageCacheWarmer'
import { useEditorStore, useUndoRedo } from '@/store'
import { resolveGroupView, selectProjectFamilies } from '@/utils/canvasFormats'
import { getEffectivePano, getPanoTotalWidth } from '@/utils/panoGeometry'
import { registerStage } from '@/utils/stageRegistry'
import { getScopedEditingIndicator } from '@/utils/scopedEditingIndicator'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ChunkErrorBoundary } from '@/components/common/ChunkErrorBoundary'
import { PanelLeftIcon } from '@/components/ui/StudioIcons'
import { STUDIO_ISLAND_CLS } from '@/components/ui/studioTokens'
import { ensureProjectsBootstrapped, useProjectsStore } from '@/store/projects'
import { applyDocumentTheme, useThemeStore } from '@/theme/themeStore'
import { buildLocalizedPath, type LocaleCode } from '@/seo'
import { StudioLocaleProvider, getStudioDictionary } from '@/i18n'
import {
  resolveDeletableLayerIds,
  resolveNudgeTarget,
  resolveStudioShortcut,
} from './studioShortcuts'

// Lazy-load the localization view — it's a separate mode and not needed on initial load.
const LocalizationView = lazy(() =>
  import('@/pages/LocalizationView').then((m) => ({ default: m.LocalizationView })),
)

const INITIAL_SPLASH_MIN_MS = 450

export interface StudioPageProps {
  locale?: LocaleCode
  onNavigate?: (path: string) => void
}

export function StudioPage({ locale = 'en', onNavigate }: StudioPageProps) {
  const stageRef = useRef<Konva.Stage>(null)
  const fitHandlerRef = useRef<(() => void) | null>(null)
  const expandLayersBtnRef = useRef<HTMLButtonElement>(null)
  const mobileLayersBtnRef = useRef<HTMLButtonElement>(null)
  const mobilePropsBtnRef = useRef<HTMLButtonElement>(null)
  const conflictNotice = useProjectsStore((s) => s.conflictNotice)
  const homeHref = buildLocalizedPath(locale, '')
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)
  const syncSystemTheme = useThemeStore((s) => s.syncSystemTheme)

  // Studio follows the shared light/dark theme while keeping viewport overflow locked.
  useEffect(() => {
    applyDocumentTheme(resolvedTheme, 'studio')
    document.documentElement.dataset.surface = 'studio'
    return () => {
      if (document.documentElement.dataset.surface === 'studio') {
        delete document.documentElement.dataset.surface
      }
    }
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => syncSystemTheme(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [syncSystemTheme])

  // Register the stage in the singleton registry so PropertiesPanel and other
  // non-canvas components can access it for bounding-box queries (alignment).
  useEffect(() => {
    registerStage(stageRef.current)
    return () => registerStage(null)
  })

  const {
    project,
    activeSlideGroupId,
    activeCanvasFormat,
    activeLocale,
    selection,
    selectedLayerIds,
    select,
    deselect,
    clearMultiSelection,
    setActiveSlideGroup,
    exitGroupEdit,
    editingGroupId,
  } = useEditorStore(useShallow((s) => ({
    project: s.project,
    activeSlideGroupId: s.activeSlideGroupId,
    activeCanvasFormat: s.activeCanvasFormat,
    activeLocale: s.activeLocale,
    selection: s.selection,
    selectedLayerIds: s.selectedLayerIds,
    select: s.select,
    deselect: s.deselect,
    clearMultiSelection: s.clearMultiSelection,
    setActiveSlideGroup: s.setActiveSlideGroup,
    exitGroupEdit: s.exitGroupEdit,
    editingGroupId: s.editingGroupId,
  })))

  const hasSelection = Boolean(selection?.layerId || selectedLayerIds.length > 0)
  const scopedEditingIndicator = getScopedEditingIndicator(project, activeLocale, activeCanvasFormat)
  const { undo, redo } = useUndoRedo()
  const [view, setView] = useState<'editor' | 'localization'>('editor')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [layersCollapsed, setLayersCollapsed] = useState(false)
  const [formatBarForced, setFormatBarForced] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'layers' | 'properties' | null>(null)
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 1023px)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(max-width: 1023px)')
    const onChange = (event: MediaQueryListEvent) => setIsCompactViewport(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const isDesktop = !isCompactViewport
  const isLeftVisible = isDesktop ? !layersCollapsed : mobilePanel === 'layers'
  const isRightVisible = isDesktop ? hasSelection : mobilePanel === 'properties'

  const hasMultipleFamilies = selectProjectFamilies(project).length >= 2
  const hasMultipleLocales = (project.settings.locales ?? [project.settings.defaultLocale]).length > 1
  const hasScopedAlert = scopedEditingIndicator.isFormatScoped || scopedEditingIndicator.isLocaleScoped
  const hasFloatingContextBar =
    formatBarForced ||
    hasMultipleFamilies ||
    hasMultipleLocales ||
    hasScopedAlert
  const stageTopInset =
    (isCompactViewport ? 38 : 0) +
    (hasFloatingContextBar ? 118 : 76) +
    (hasScopedAlert ? 38 : 0) +
    (editingGroupId ? 40 : 0)
  // Locale the preview opens in + the view to return to when it closes.
  const [previewLocale, setPreviewLocale] = useState<string | undefined>(undefined)
  const [previewReturnTo, setPreviewReturnTo] = useState<'localization' | null>(null)
  const [hasCompletedInitialLoad, setHasCompletedInitialLoad] = useState(false)
  const [hasMetMinimumSplashTime, setHasMetMinimumSplashTime] = useState(false)
  const [projectsReady, setProjectsReady] = useState(() => useProjectsStore.getState().initialized)

  useEffect(() => {
    if (projectsReady) return
    let active = true
    void ensureProjectsBootstrapped().finally(() => {
      if (active) setProjectsReady(true)
    })
    return () => {
      active = false
    }
  }, [projectsReady])

  const {
    thumbnails,
    staleGroupIds,
    previewThumbs,
    isCapturingPreview,
    previewProgress,
    captureNow,
    captureAllHighRes,
    cancelPreviewCapture,
    offscreenThumbnailElement,
  } = useThumbnails(stageRef, hasCompletedInitialLoad)
  useImageCacheWarmer(hasCompletedInitialLoad)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setHasMetMinimumSplashTime(true), INITIAL_SPLASH_MIN_MS)
    return () => window.clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setHasCompletedInitialLoad(true), 3000)
    return () => window.clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    if (hasCompletedInitialLoad) return
    if (!hasMetMinimumSplashTime || !projectsReady) return

    // Only the visible group gates first paint; background thumbnails precache at idle.
    if (project.slideGroups.length > 0) {
      if (!activeSlideGroupId || !thumbnails[activeSlideGroupId]) return
    }

    const timeoutId = window.setTimeout(() => setHasCompletedInitialLoad(true), 0)
    return () => window.clearTimeout(timeoutId)
  }, [hasCompletedInitialLoad, hasMetMinimumSplashTime, projectsReady, project.slideGroups.length, activeSlideGroupId, thumbnails])

  useEffect(() => {
    if (project.slideGroups.length === 0) return
    const groupExists = project.slideGroups.some((g) => g.id === activeSlideGroupId)
    if (!activeSlideGroupId || !groupExists) {
      setActiveSlideGroup(project.slideGroups[0].id)
    }
  }, [project.slideGroups, activeSlideGroupId, setActiveSlideGroup])

  const handleFitViewport = useCallback(() => {
    if (fitHandlerRef.current) {
      fitHandlerRef.current()
      return
    }
    const state = useEditorStore.getState()
    const rawGrp = state.project.slideGroups.find((g) => g.id === state.activeSlideGroupId)
    if (rawGrp) {
      const grp = resolveGroupView(rawGrp, state.project.settings, state.activeLocale, state.activeCanvasFormat)
      const { gapPx, compensate } = getEffectivePano(state.project.settings.pano, state.panoRenderOverride)
      const totalW = getPanoTotalWidth(grp, compensate ? gapPx : 0)
      const fit = computeFitViewport(totalW, grp.slideHeight, window.innerWidth, window.innerHeight, 80, {
        top: stageTopInset,
        bottom: 76,
        left: 44,
        right: 44,
      })
      state.setZoom(fit.zoom)
      state.setViewportPosition(fit.viewportX, fit.viewportY)
    }
  }, [stageTopInset])

  const handleEditBackground = useCallback(() => {
    const state = useEditorStore.getState()
    const activeGroup = state.project.slideGroups.find((g) => g.id === state.activeSlideGroupId)
    const bgLayer = activeGroup?.layers.find((layer) => layer.type === 'background')
    if (!bgLayer) return
    clearMultiSelection()
    if (state.editingGroupId) exitGroupEdit()
    select(bgLayer.id)
    setMobilePanel('properties')
  }, [clearMultiSelection, exitGroupEdit, select])

  const handleCloseProperties = useCallback(() => {
    const wasMobileProperties = mobilePanel === 'properties'
    useEditorStore.getState().stopTextEdit()
    clearMultiSelection()
    if (editingGroupId) exitGroupEdit()
    deselect()
    setMobilePanel(null)
    if (wasMobileProperties) {
      window.requestAnimationFrame(() => {
        mobilePropsBtnRef.current?.focus({ preventScroll: true })
      })
    }
  }, [clearMultiSelection, deselect, editingGroupId, exitGroupEdit, mobilePanel])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (view !== 'editor') return

      // Don't fire when user is typing in an input or rich text editor
      const active = document.activeElement as HTMLElement | null
      if (
        active &&
        (active.closest('[role="dialog"], [aria-modal="true"]') ||
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        if (
          e.key === 'Backspace' &&
          active.tagName !== 'INPUT' &&
          active.tagName !== 'TEXTAREA' &&
          !active.isContentEditable
        ) {
          e.preventDefault()
        }
        return
      }

      const state = useEditorStore.getState()
      const command = resolveStudioShortcut(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
        },
        {
          view,
          hasOpenMobilePanel: mobilePanel !== null,
          editingGroupId,
          hasSelection: Boolean(state.selection?.layerId || state.selectedLayerIds.length > 0),
        },
      )

      if (!command) return
      e.preventDefault()

      switch (command.type) {
        case 'close-mobile-panel':
          setMobilePanel(null)
          return
        case 'exit-group-edit':
          exitGroupEdit()
          return
        case 'group':
          if (state.selectedLayerIds.length >= 2) state.createGroup(state.selectedLayerIds)
          return
        case 'ungroup':
          // Only dissolve when a top-level group is selected (not when inside group edit mode)
          if (state.selection?.layerId && !state.editingGroupId) {
            state.dissolveGroup(state.selection.layerId)
          }
          return
        case 'undo':
          undo()
          return
        case 'redo':
          redo()
          return
        case 'copy':
          state.copyLayers()
          return
        case 'cut':
          state.cutLayers()
          return
        case 'paste':
          state.pasteLayers()
          return
        case 'copy-style':
          if (state.selection?.layerId) state.copyLayerStyle(state.selection.layerId)
          return
        case 'paste-style':
          if (state.selection?.layerId) state.pasteLayerStyle(state.selection.layerId)
          return
        case 'duplicate':
          if (state.selection?.layerId) state.duplicateLayer(state.selection.layerId)
          return
        case 'zoom-fit':
          handleFitViewport()
          return
        case 'zoom-reset':
          state.setZoom(1)
          return
        case 'nudge': {
          const rawGroup = state.project.slideGroups.find((group) => group.id === state.activeSlideGroupId)
          if (!rawGroup) return
          const grp = resolveGroupView(rawGroup, state.project.settings, state.activeLocale, state.activeCanvasFormat)
          const target = resolveNudgeTarget(grp.layers, state.selection?.layerId, state.editingGroupId)
          if (!target) return
          const nextPos = { x: target.layer.x + command.dx, y: target.layer.y + command.dy } as Parameters<typeof state.updateLayer>[1]
          if (target.kind === 'child') {
            state.updateChildLayer(target.groupId, target.layer.id, nextPos)
          } else {
            state.updateLayer(target.layer.id, nextPos)
          }
          return
        }
        case 'delete': {
          const rawGroup = state.project.slideGroups.find((group) => group.id === state.activeSlideGroupId)
          if (!rawGroup) return
          const grp = resolveGroupView(rawGroup, state.project.settings, state.activeLocale, state.activeCanvasFormat)
          const deletableIds = resolveDeletableLayerIds(
            grp.layers,
            state.selectedLayerIds,
            state.selection?.layerId,
            state.editingGroupId,
          )
          deletableIds.forEach((id) => state.removeLayer(id))
          return
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [undo, redo, exitGroupEdit, editingGroupId, view, mobilePanel, handleFitViewport])

  // Returning from localization starts the editor on the default locale.
  const handleSetMode = (mode: 'editor' | 'localization') => {
    if (mode === 'editor') {
      const s = useEditorStore.getState()
      s.setActiveLocale(s.project.settings.defaultLocale ?? 'en')
    } else {
      setMobilePanel(null)
    }
    setView(mode)
  }

  // Preview from the Localization view: the Konva stage only exists in editor
  // view, so switch to it underneath the fullscreen modal and return on close.
  const handlePreviewLocale = (previewLoc: string) => {
    setPreviewLocale(previewLoc)
    setPreviewReturnTo('localization')
    setView('editor')
    setPreviewOpen(true)
  }

  const handleClosePreview = () => {
    setPreviewOpen(false)
    if (previewReturnTo === 'localization') setView('localization')
    setPreviewReturnTo(null)
    setPreviewLocale(undefined)
  }

  const t = getStudioDictionary(locale)

  return (
    <StudioLocaleProvider
      locale={locale}
      onChangeLocale={(next) => onNavigate?.(buildLocalizedPath(next, 'studio'))}
    >
      <div className="relative h-[100dvh] w-full overflow-hidden bg-surface text-ink">
        <ConfirmDialog
          open={conflictNotice !== null}
          title={t.studio.conflictTitle}
          message={t.studio.conflictMessage}
          confirmLabel={t.studio.conflictConfirm}
          onConfirm={() => { void useProjectsStore.getState().saveConflictedProjectAsCopy() }}
          onCancel={() => useProjectsStore.setState({ conflictNotice: null })}
        />

        {/* Layer 0: Full-viewport interactive Konva canvas — always mounted so ResizeObserver stays alive */}
        <div
          className="absolute inset-0 z-0 overflow-hidden"
          aria-hidden={view === 'localization' || undefined}
          inert={view === 'localization' ? true : undefined}
          style={view === 'localization' ? { visibility: 'hidden', pointerEvents: 'none' } : undefined}
        >
          <main className="relative h-full w-full overflow-hidden">
            <StageCanvas stageRef={stageRef} fitHandlerRef={fitHandlerRef} topInset={stageTopInset} showGroupBanner={false} />
            {(scopedEditingIndicator.isFormatScoped || scopedEditingIndicator.isLocaleScoped) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[1]"
              >
                <div style={{ position: 'absolute', top: 0, right: 0, left: 0, height: 2, background: scopedEditingIndicator.horizontalFrameBackground }} />
                <div style={{ position: 'absolute', right: 0, bottom: 0, left: 0, height: 2, background: scopedEditingIndicator.horizontalFrameBackground }} />
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 2, background: scopedEditingIndicator.leftFrameBackground }} />
                <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 2, background: scopedEditingIndicator.rightFrameBackground }} />
              </div>
            )}
          </main>
        </div>

        {/* Layer 30: Floating Top Bar Island */}
        <div className="pointer-events-none fixed inset-x-3 top-3 z-30 flex justify-center">
          <div className="pointer-events-auto w-full">
            <Toolbar
              mode={view}
              onSetMode={handleSetMode}
              homeHref={homeHref}
              onNavigateHome={onNavigate ? () => onNavigate(homeHref) : undefined}
              onOpenExport={() => setExportOpen(true)}
              showFormatsBar={hasFloatingContextBar}
              onToggleFormatsBar={() => setFormatBarForced((v) => !v)}
            />
          </div>
        </div>

        {/* Editor floating chrome — hidden during Localization mode */}
        {view === 'editor' && (
          <>
            {/* Mobile panel toggle pills (< lg) — stay above drawer backdrop (z-35) & drawers (z-40) for 1-tap switching */}
            <nav
              aria-label={t.studio.editorPanelsAria}
              className="fixed left-3 top-[68px] z-[45] flex items-center gap-1.5 lg:hidden"
            >
              <button
                ref={mobileLayersBtnRef}
                type="button"
                aria-label={t.studio.toggleLayersAria}
                aria-expanded={mobilePanel === 'layers'}
                aria-pressed={mobilePanel === 'layers'}
                onClick={() => setMobilePanel((panel) => (panel === 'layers' ? null : 'layers'))}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium shadow-[var(--shadow-island)] backdrop-blur-md transition-colors ${
                  mobilePanel === 'layers'
                    ? 'border-pill-active-bg bg-pill-active-bg text-pill-active-fg'
                    : 'border-border-subtle bg-panel/95 text-ink hover:bg-panel'
                }`}
              >
                {t.studio.layersButton}
              </button>
              <button
                ref={mobilePropsBtnRef}
                type="button"
                aria-label={t.studio.togglePropertiesAria}
                aria-expanded={mobilePanel === 'properties'}
                aria-pressed={mobilePanel === 'properties'}
                onClick={() => setMobilePanel((panel) => (panel === 'properties' ? null : 'properties'))}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium shadow-[var(--shadow-island)] backdrop-blur-md transition-colors ${
                  mobilePanel === 'properties'
                    ? 'border-pill-active-bg bg-pill-active-bg text-pill-active-fg'
                    : 'border-border-subtle bg-panel/95 text-ink hover:bg-panel'
                }`}
              >
                {t.studio.propertiesButton}
              </button>
            </nav>

            {/* Top floating chrome stack: Format/Locale pill, scoped alert, and group-edit exit pill (below mobile <nav> on < lg) */}
            <div className="pointer-events-none fixed inset-x-3 top-[106px] z-20 flex flex-col items-center gap-1.5 lg:top-[68px]">
              <EditingContextBar autoHideWhenSingle forceVisible={formatBarForced} />
              <EditingContextAlert />
              {editingGroupId && (
                <div
                  data-testid="editing-group-banner"
                  className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-accent-strong px-3.5 py-1.5 text-xs font-semibold text-accent-fg shadow-[0_4px_20px_color-mix(in_srgb,var(--color-accent-strong)_40%,transparent)]"
                >
                  <span>{t.slides.editingGroup}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); exitGroupEdit() }}
                    className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-accent-fg transition-colors hover:bg-white/30"
                  >
                    {t.common.exit}
                  </button>
                </div>
              )}
            </div>

            {/* Mobile drawer backdrop — sits above Toolbar (z-30) and SlideNavigator (z-25), below active mobile drawer (z-40) and mobile <nav> (z-45) */}
            <div
              data-testid="mobile-panel-backdrop"
              aria-hidden="true"
              onClick={() => setMobilePanel(null)}
              className={`fixed inset-0 z-[35] bg-black/35 backdrop-blur-[1px] transition-[opacity,visibility] motion-reduce:transition-none lg:hidden ${
                mobilePanel !== null
                  ? 'visible opacity-100 duration-[180ms] ease-out'
                  : 'invisible pointer-events-none opacity-0 duration-[140ms] ease-in'
              }`}
            />

            {/* Left Floating Sidebar Island — collapsible on desktop, drawer on mobile */}
            <button
              ref={expandLayersBtnRef}
              type="button"
              data-testid="expand-layers-btn"
              aria-hidden={!layersCollapsed || undefined}
              inert={!layersCollapsed ? true : undefined}
              tabIndex={layersCollapsed ? 0 : -1}
              onClick={(e) => {
                e.currentTarget.blur()
                setLayersCollapsed(false)
              }}
              aria-label={t.studio.expandLayersAria}
              title={t.studio.expandLayersAria}
              className={`fixed left-3 top-[68px] z-20 hidden h-9 items-center gap-1.5 px-3 text-xs font-medium text-ink will-change-[transform,opacity] motion-reduce:transition-none hover:bg-panel lg:inline-flex ${STUDIO_ISLAND_CLS} ${
                layersCollapsed
                  ? 'visible translate-x-0 scale-100 opacity-100 transition-[transform,translate,scale,opacity,background-color] duration-[180ms] ease-[var(--ease-studio-enter)]'
                  : 'invisible pointer-events-none -translate-x-2 scale-[0.96] opacity-0 transition-[transform,translate,scale,opacity,visibility,background-color] duration-[120ms] ease-[var(--ease-studio-exit)]'
              }`}
            >
              <PanelLeftIcon size={14} className="text-muted" />
              <span>{t.layers.layers}</span>
            </button>

            <aside
              aria-label={t.studio.layersSidebarAria}
              aria-hidden={!isLeftVisible ? true : undefined}
              inert={!isLeftVisible ? true : undefined}
              className={`fixed bottom-3 left-3 top-[106px] max-w-[calc(100vw-1.5rem)] transition-[transform,translate,scale,opacity,visibility] will-change-[transform,opacity] motion-reduce:transition-none lg:top-[68px] lg:max-w-none ${
                mobilePanel === 'layers' ? 'z-[40] lg:z-20' : 'z-20'
              } ${
                isLeftVisible
                  ? 'visible translate-x-0 scale-100 opacity-100 duration-[220ms] ease-[var(--ease-studio-enter)]'
                  : 'invisible pointer-events-none -translate-x-4 scale-[0.985] opacity-0 duration-[150ms] ease-[var(--ease-studio-exit)]'
              }`}
            >
              <LayersPanel
                onCollapse={() => {
                  const wasMobile = mobilePanel === 'layers'
                  if (wasMobile) {
                    setMobilePanel(null)
                    window.requestAnimationFrame(() => {
                      mobileLayersBtnRef.current?.focus({ preventScroll: true })
                    })
                  } else {
                    setLayersCollapsed(true)
                    window.requestAnimationFrame(() => {
                      expandLayersBtnRef.current?.focus({ preventScroll: true })
                    })
                  }
                }}
              />
            </aside>

            {/* Right Floating Properties Inspector — auto-slides in when a layer is selected */}
            <aside
              aria-label={t.studio.propertiesSidebarAria}
              aria-hidden={!isRightVisible ? true : undefined}
              inert={!isRightVisible ? true : undefined}
              className={`fixed bottom-3 right-3 top-[106px] max-w-[calc(100vw-1.5rem)] transition-[transform,translate,scale,opacity,visibility] will-change-[transform,opacity] motion-reduce:transition-none lg:top-[68px] lg:max-w-none ${
                mobilePanel === 'properties' ? 'z-[40] lg:z-20' : 'z-20'
              } ${
                isRightVisible
                  ? 'visible translate-x-0 scale-100 opacity-100 duration-[220ms] ease-[var(--ease-studio-enter)]'
                  : 'invisible pointer-events-none translate-x-4 scale-[0.985] opacity-0 duration-[150ms] ease-[var(--ease-studio-exit)]'
              }`}
            >
              <PropertiesPanel onClose={handleCloseProperties} />
            </aside>

            {/* Unified Bottom Centered Floating Dock */}
            <div className="pointer-events-none fixed inset-x-3 bottom-3 z-25 flex justify-center">
              <div className="pointer-events-auto max-w-full">
                <SlideNavigator
                  thumbnails={thumbnails}
                  staleGroupIds={staleGroupIds}
                  stageRef={stageRef}
                  onCaptureThumbnail={(groupId) => { void captureNow(groupId) }}
                  onOpenPreview={() => setPreviewOpen(true)}
                  onFit={handleFitViewport}
                  onEditBackground={handleEditBackground}
                />
              </div>
            </div>
          </>
        )}

        {/* Localization view — covers editor below the floating top bar */}
        {view === 'localization' && (
          <div className="fixed inset-0 z-25 overflow-hidden bg-surface pt-[68px]">
            <ChunkErrorBoundary
              locale={locale}
              variant="inline"
              onReset={() => handleSetMode('editor')}
            >
              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-live="polite"
                    aria-busy="true"
                    className="flex h-full w-full flex-col gap-4 bg-surface p-6 text-muted"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-4">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent"
                        />
                        <span className="text-sm font-medium text-ink">{t.toolbar.localization}</span>
                      </div>
                      <div aria-hidden="true" className="h-7 w-40 animate-pulse rounded-md bg-panel-subtle" />
                    </div>
                    <div aria-hidden="true" className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-3">
                      <div className="animate-pulse rounded-xl border border-border bg-panel" />
                      <div className="animate-pulse rounded-xl border border-border bg-panel md:col-span-2" />
                    </div>
                  </div>
                }
              >
                <LocalizationView
                  embedded
                  thumbnails={thumbnails}
                  onBack={() => handleSetMode('editor')}
                  onPreview={handlePreviewLocale}
                />
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        )}

        <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} stageRef={stageRef} />

        <PreviewModal
          open={previewOpen}
          onClose={handleClosePreview}
          thumbnails={thumbnails}
          previewThumbs={previewThumbs}
          isCapturingPreview={isCapturingPreview}
          previewProgress={previewProgress}
          captureAllHighRes={captureAllHighRes}
          cancelCapture={cancelPreviewCapture}
          initialLocale={previewLocale}
        />
        <AppLoadingScreen visible={!hasCompletedInitialLoad} />
        {offscreenThumbnailElement}
      </div>
    </StudioLocaleProvider>
  )
}
