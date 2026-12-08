/**
 * [INPUT]: depends on react (useRef, useState, useCallback, useEffect), react-dom createPortal, zustand useShallow, useAssetStore, fileToDataUrl, Layer type, STUDIO_TEXT_MUTED_CLS from @/components/ui/studioTokens, ExpandIcon/PlusIcon/XIcon from @/components/ui/StudioIcons, and useStudioLocale from @/i18n
 * [OUTPUT]: exports AssetsSection component supporting both collapsible subsection and fullTab sidebar tab views with single-line 2-column localized asset import controls, SVG expand/card action icons, AA contrast, empty hint, and responsive Escape-dismissible asset browser portal
 * [POS]: screenshot asset library tab/subsection inside src/components/panels/layers mounted by LayersPanel
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useRef, useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { RefObject } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAssetStore } from '@/store/assets'
import { fileToDataUrl } from '@/utils/files'
import type { AssetEntry } from '@/store/assets'
import type { Layer } from '@/types'
import { STUDIO_TEXT_MUTED_CLS } from '@/components/ui/studioTokens'
import { ExpandIcon, PlusIcon, XIcon } from '@/components/ui/StudioIcons'
import { useStudioLocale } from '@/i18n'

interface AssetsSectionProps {
  /** Forwarded ref so the parent's insert toolbar can trigger image import */
  imageInputRef: RefObject<HTMLInputElement | null>
  selectedLayer: Layer | null
  addImage: (filename: string, width: number, height: number) => void
  updateLayer: (layerId: string, patch: Partial<Layer>) => void
  /** Render full-height tab view without collapsible accordion wrapper. */
  fullTab?: boolean
}

// ─── Grouping helpers ────────────────────────────────────────────────────────

interface AssetGroup {
  /** Empty string = root (no folder) */
  folder: string
  /** Display label — e.g. "en", "en > iphone" for deeper nesting */
  label: string
  assets: AssetEntry[]
}

function groupAssets(entries: AssetEntry[]): AssetGroup[] {
  const rootAssets: AssetEntry[] = []
  const folderMap = new Map<string, AssetEntry[]>()

  for (const asset of entries) {
    const segments = asset.filename.split('/')
    if (segments.length === 1) {
      rootAssets.push(asset)
    } else {
      const folder = segments[0]
      if (!folderMap.has(folder)) folderMap.set(folder, [])
      folderMap.get(folder)!.push(asset)
    }
  }

  const groups: AssetGroup[] = []

  // Root group first (no header)
  if (rootAssets.length > 0) {
    groups.push({ folder: '', label: '', assets: rootAssets })
  }

  // Named folder groups, alphabetically sorted
  const sortedFolders = [...folderMap.keys()].sort((a, b) => a.localeCompare(b))
  for (const folder of sortedFolders) {
    groups.push({ folder, label: folder, assets: folderMap.get(folder)! })
  }

  return groups
}

/** Returns just the basename (last segment after the last `/`) */
function basename(filename: string): string {
  const idx = filename.lastIndexOf('/')
  return idx === -1 ? filename : filename.slice(idx + 1)
}

// ─── Chevron icon ────────────────────────────────────────────────────────────

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 12 12"
      width="10"
      height="10"
      fill="none"
      className={`shrink-0 ${STUDIO_TEXT_MUTED_CLS} transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
      aria-hidden="true"
    >
      <path d="M4 2.5 L8 6 L4 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export function AssetsSection({ imageInputRef, selectedLayer, addImage, updateLayer, fullTab = false }: AssetsSectionProps) {
  const { t } = useStudioLocale()
  const { addAsset, removeAsset, loadFolder, loadFiles, assets } = useAssetStore(
    useShallow((s) => ({
      addAsset: s.addAsset,
      removeAsset: s.removeAsset,
      loadFolder: s.loadFolder,
      loadFiles: s.loadFiles,
      assets: s.assets,
    })),
  )

  const screenshotsInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const [assetsCollapsed, setAssetsCollapsed] = useState(false)
  const [assetsModalOpen, setAssetsModalOpen] = useState(false)

  useEffect(() => {
    if (!assetsModalOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setAssetsModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [assetsModalOpen])

  // Per-folder collapse state — tracks which folder keys are collapsed
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set())
  const [collapsedModalFolders, setCollapsedModalFolders] = useState<Set<string>>(new Set())

  const toggleFolder = useCallback((folder: string, modal = false) => {
    const setter = modal ? setCollapsedModalFolders : setCollapsedFolders
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(folder)) next.delete(folder)
      else next.add(folder)
      return next
    })
  }, [])

  const assetEntries = Object.values(assets).sort((a, b) => a.filename.localeCompare(b.filename))
  const assetCount = assetEntries.length
  const groups = groupAssets(assetEntries)

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    addAsset(file.name, dataUrl)
    const img = new Image()
    img.onload = () => addImage(file.name, img.width, img.height)
    img.src = dataUrl
    e.target.value = ''
  }

  const handleScreenshotFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((file) => file.type.startsWith('image/'))
    if (files.length > 0) await loadFiles(files)
    e.target.value = ''
  }

  const handleFolderFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((file) => file.type.startsWith('image/'))
    if (files.length > 0) {
      await loadFiles(files)
      alert(`Imported ${files.length} screenshot asset(s).`)
    }
    e.target.value = ''
  }

  const handleImportScreenshotFolder = async () => {
    try {
      const count = await loadFolder()
      alert(`Imported ${count} screenshot asset(s).`)
    } catch (e: unknown) {
      const err = e as { name?: string; message?: string }
      if (err?.name === 'AbortError') return
      // Fallback: use a directory input (webkitdirectory) for browsers without File System Access API
      folderInputRef.current?.click()
    }
  }

  const getImageSize = (dataUrl: string) =>
    new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve({ width: img.width, height: img.height })
      img.onerror = () => reject(new Error('Could not load asset image'))
      img.src = dataUrl
    })

  const addAssetToCanvas = async (filename: string, dataUrl: string) => {
    const { width, height } = await getImageSize(dataUrl)
    addImage(filename, width, height)
  }

  const handleUseAssetForSelection = async (filename: string, dataUrl: string) => {
    if (!selectedLayer) {
      await addAssetToCanvas(filename, dataUrl)
      return
    }

    if (selectedLayer.type === 'phone') {
      updateLayer(selectedLayer.id, { screenshotPath: filename, screenshotDataUrl: undefined } as Partial<Layer>)
      return
    }

    if (selectedLayer.type === 'image') {
      const { width, height } = await getImageSize(dataUrl)
      updateLayer(selectedLayer.id, { src: filename, width, height } as Partial<Layer>)
      return
    }

    await addAssetToCanvas(filename, dataUrl)
  }

  const getAssetPrimaryAction = () => (
    selectedLayer?.type === 'phone'
      ? t.layers.useAsPhoneScreenshot
      : selectedLayer?.type === 'image'
        ? t.layers.replaceSelectedImage
        : t.layers.addImageToCanvas
  )

  const handleAssetDragStart = (event: React.DragEvent, filename: string) => {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/x-pixeldeck-asset', filename)
    event.dataTransfer.setData('text/plain', filename)
  }

  const renderAssetCard = (asset: AssetEntry, large = false) => {
    const primaryAction = getAssetPrimaryAction()
    const displayName = basename(asset.filename)
    return (
      <div
        key={asset.filename}
        draggable
        onDragStart={(event) => handleAssetDragStart(event, asset.filename)}
        className="group overflow-hidden rounded-xl border border-border-subtle bg-panel-subtle/60 transition-colors hover:border-accent/45"
        title={`${asset.filename} — drag to canvas or click to use`}
      >
        <div className={`relative bg-black/25 ${large ? 'aspect-[9/16]' : 'aspect-[4/3]'}`}>
          <button
            type="button"
            draggable
            aria-label={`${primaryAction}: ${asset.filename}`}
            onDragStart={(event) => handleAssetDragStart(event, asset.filename)}
            onClick={() => { void handleUseAssetForSelection(asset.filename, asset.dataUrl) }}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            title={primaryAction}
          >
            <img
              src={asset.dataUrl}
              alt={asset.filename}
              draggable={false}
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pb-1 pt-5 text-left text-[9px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              {t.layers.dragToCanvas} · {primaryAction}
            </div>
          </button>
          <div className="absolute right-1 top-1 flex items-center gap-0.5">
            <button
              type="button"
              aria-label={`${t.layers.addImageToCanvas}: ${asset.filename}`}
              onClick={() => { void addAssetToCanvas(asset.filename, asset.dataUrl) }}
              className={`flex items-center justify-center rounded-md border border-border/75 bg-panel/90 text-accent-text shadow-xs backdrop-blur-xs transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${large ? 'h-6 w-6' : 'h-5 w-5'}`}
              title={t.layers.addImageToCanvas}
            >
              <PlusIcon size={large ? 12 : 10} />
            </button>
            <button
              type="button"
              aria-label={`${t.layers.removeAsset}: ${asset.filename}`}
              onClick={() => removeAsset(asset.filename)}
              className={`flex items-center justify-center rounded-md border border-border/75 bg-panel/90 ${STUDIO_TEXT_MUTED_CLS} shadow-xs backdrop-blur-xs transition-colors hover:border-danger hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/70 ${large ? 'h-6 w-6' : 'h-5 w-5'}`}
              title={t.layers.removeAsset}
            >
              <XIcon size={large ? 11 : 10} />
            </button>
          </div>
        </div>
        <div className={`px-2 ${large ? 'py-2' : 'py-1.5'}`}>
          <span className={`block truncate font-medium text-ink-secondary ${large ? 'text-xs' : 'text-[10px]'}`} title={displayName}>
            {displayName}
          </span>
        </div>
      </div>
    )
  }

  // ─── Grouped render ─────────────────────────────────────────────────────────

  const renderGroups = (large = false, modal = false) => {
    const collapsed = modal ? collapsedModalFolders : collapsedFolders
    const gap = large ? 'gap-3' : 'gap-2'

    return groups.map((group) => {
      if (group.folder === '') {
        // Root group: no header, just the grid
        return (
          <div key="__root__">
            <div className={`grid grid-cols-2 ${gap}`}>
              {group.assets.map((asset) => renderAssetCard(asset, large))}
            </div>
          </div>
        )
      }

      const isCollapsed = collapsed.has(group.folder)

      return (
        <div key={group.folder} className="mt-3 first:mt-0">
          {/* Folder header */}
          <button
            type="button"
            onClick={() => toggleFolder(group.folder, modal)}
            aria-expanded={!isCollapsed}
            aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} folder ${group.label}`}
            className="group/folder mb-1.5 flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-panel-hover"
          >
            <Chevron open={!isCollapsed} />
            {/* Folder icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 12 12"
              width="11"
              height="11"
              fill="currentColor"
              className="shrink-0 text-accent/80"
              aria-hidden="true"
            >
              <path d="M1 3a1 1 0 0 1 1-1h2.382a1 1 0 0 1 .894.553L5.618 3H10a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V3Z" />
            </svg>
            <span className={`flex-1 truncate font-medium text-ink ${large ? 'text-xs' : 'text-[10px]'}`}>
              {group.label}
            </span>
            <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-px text-[9px] tabular-nums text-accent-text">
              {group.assets.length}
            </span>
          </button>

          {/* Collapsible asset grid */}
          {!isCollapsed && (
            <div className={`grid grid-cols-2 ${gap} pl-0.5`}>
              {group.assets.map((asset) => renderAssetCard(asset, large))}
            </div>
          )}
        </div>
      )
    })
  }

  return (
    <>
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />

      <div className={fullTab ? 'flex h-full flex-col p-2.5' : 'mt-3 rounded-xl border border-border-subtle bg-panel-subtle/50 p-2'}>
        {!fullTab && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={assetsCollapsed ? t.layers.showAssets : t.layers.minimizeAssets}
              aria-expanded={!assetsCollapsed}
              onClick={() => setAssetsCollapsed((value) => !value)}
              className={`flex min-w-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${STUDIO_TEXT_MUTED_CLS} hover:text-ink`}
              title={assetsCollapsed ? t.layers.showAssets : t.layers.minimizeAssets}
            >
              <Chevron open={!assetsCollapsed} />
              <span className="truncate">{t.layers.assets}</span>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <span className="rounded-full bg-panel-subtle px-1.5 py-px text-[10px] font-medium tabular-nums text-muted">{assetCount}</span>
              <button
                type="button"
                aria-label={t.layers.openAssetBrowser}
                onClick={() => setAssetsModalOpen(true)}
                disabled={assetEntries.length === 0}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-border-subtle bg-panel-subtle/70 text-muted transition-colors hover:border-border hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                title={t.layers.openAssetBrowser}
              >
                <ExpandIcon size={12} />
              </button>
            </div>
          </div>
        )}
        {(fullTab || !assetsCollapsed) && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-label={t.layers.importFiles}
                onClick={() => screenshotsInputRef.current?.click()}
                className="flex h-8 min-w-0 items-center justify-center whitespace-nowrap rounded-xl border border-border-subtle bg-panel-subtle px-1.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border hover:bg-panel-hover hover:text-ink"
                title={t.layers.importFilesTitle}
              >
                {t.layers.importFiles}
              </button>
              <button
                type="button"
                aria-label={t.layers.importFolder}
                onClick={handleImportScreenshotFolder}
                className="flex h-8 min-w-0 items-center justify-center whitespace-nowrap rounded-xl border border-border-subtle bg-panel-subtle px-1.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border hover:bg-panel-hover hover:text-ink"
                title={t.layers.importFolderTitle}
              >
                {t.layers.importFolder}
              </button>
            </div>
            {fullTab && (
              <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className={`truncate text-[10px] font-semibold uppercase tracking-[0.14em] ${STUDIO_TEXT_MUTED_CLS}`}>
                    {t.layers.assetBrowserTitle}
                  </span>
                  <span className="shrink-0 rounded-full bg-panel-subtle px-1.5 py-px text-[10px] font-medium tabular-nums text-muted">
                    {assetCount}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={t.layers.openAssetBrowser}
                  onClick={() => setAssetsModalOpen(true)}
                  disabled={assetEntries.length === 0}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-panel-subtle/70 text-muted transition-colors hover:border-border hover:bg-panel-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                  title={t.layers.openAssetBrowser}
                >
                  <ExpandIcon size={12} />
                </button>
              </div>
            )}
            <input ref={screenshotsInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshotFiles} />
            {/* Fallback folder picker for browsers without File System Access API */}
            <input ref={folderInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFolderFiles} {...{ webkitdirectory: '' }} />

            {assetEntries.length > 0 ? (
              <div className={fullTab ? 'mt-2 flex-1 overflow-y-auto pr-0.5' : 'mt-2.5 max-h-44 overflow-y-auto pr-1'}>
                {renderGroups(false, false)}
              </div>
            ) : (
              <p className={`mt-2.5 rounded-xl border border-dashed border-border px-3 py-6 text-center text-[11px] leading-5 ${STUDIO_TEXT_MUTED_CLS}`}>
                {t.layers.emptyAssetsHint}
              </p>
            )}
          </>
        )}
      </div>

      {assetsModalOpen && createPortal(
        <div className="pointer-events-none fixed inset-0 z-[85]">
          <div
            aria-hidden="true"
            onClick={() => setAssetsModalOpen(false)}
            className="pointer-events-auto fixed inset-0 bg-black/30 backdrop-blur-[1px] lg:hidden"
          />
          <div
            role="dialog"
            aria-label={t.layers.assetBrowserTitle}
            className="pointer-events-auto absolute inset-x-3 bottom-20 top-[68px] flex flex-col overflow-hidden rounded-2xl border border-border bg-panel-elevated/95 shadow-[var(--shadow-popover)] backdrop-blur-xl sm:left-3 sm:right-auto sm:w-[360px] lg:left-[260px]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-4 py-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">{t.layers.assetBrowserTitle}</div>
                <div className="mt-1 text-xs leading-5 text-muted">{t.layers.assetBrowserHint}</div>
              </div>
              <button
                type="button"
                aria-label={t.layers.closeAssetBrowser}
                onClick={() => setAssetsModalOpen(false)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-panel-subtle text-ink-secondary transition-colors hover:bg-panel-hover hover:text-ink"
              >
                <XIcon size={13} />
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              {renderGroups(true, true)}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
