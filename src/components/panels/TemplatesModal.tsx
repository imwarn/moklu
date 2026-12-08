/**
 * [INPUT]: depends on react, zustand useShallow, useTemplatesStore, toAbsolute, TemplateManifestEntry from @/store/templates, useEditorStore, importValidation, export, templateAppearance, ModalShell, FileUploadButton, useStudioLocale/formatMessage from @/i18n, and resolveLocalizedTemplateMeta/matchesTemplateSearch from @/i18n/locales/templatesLocale
 * [OUTPUT]: exports TemplatesModal gallery, WebP thumbnail preview cards, import/export, and appearance restyling dialog localized across EN/ZH/JA/KO
 * [POS]: template discovery and application modal inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState, useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTemplatesStore, toAbsolute, type TemplateManifestEntry } from '@/store/templates'
import { useEditorStore } from '@/store'
import { checkImportFileSize, parseBoundedImportJson, validateTemplateImport } from '@/utils/importValidation'
import { downloadDataUrl } from '@/utils/export'
import type { TemplateApplyMode, TemplateAppearanceParts } from '@/utils/templateAppearance'
import { ModalShell } from '@/components/ui/ModalShell'
import { FileUploadButton } from '@/components/ui/FileUploadButton'
import { formatMessage, useStudioLocale } from '@/i18n'
import {
  matchesTemplateSearch,
  resolveLocalizedTemplateMeta,
  type TemplateManifestI18nEntry,
} from '@/i18n/locales/templatesLocale'

interface TemplatesModalProps {
  open: boolean
  onClose: () => void
}

export function TemplatesModal({ open, onClose }: TemplatesModalProps) {
  const { uiLocale, t } = useStudioLocale()
  const tm = t.modals.templates
  const { manifest, loading, error, loadManifest, fetchTemplate } = useTemplatesStore()
  const { project, exportActiveAsTemplate, addTemplateSlideGroups, applyTemplateToActiveCanvas } =
    useEditorStore(useShallow((s) => ({
      project: s.project,
      exportActiveAsTemplate: s.exportActiveAsTemplate,
      addTemplateSlideGroups: s.addTemplateSlideGroups,
      applyTemplateToActiveCanvas: s.applyTemplateToActiveCanvas,
    })))

  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, true>>({})

  const categoryLabels = new Map<string, string>()
  for (const entry of manifest) {
    if (!entry.category) continue
    const { displayCategory } = resolveLocalizedTemplateMeta(
      entry as TemplateManifestEntry & TemplateManifestI18nEntry,
      uiLocale,
    )
    if (!categoryLabels.has(entry.category) || (displayCategory && displayCategory !== entry.category)) {
      categoryLabels.set(entry.category, displayCategory || entry.category)
    }
  }
  const categories = Array.from(categoryLabels.keys()).sort()
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase()
  const filteredManifest = manifest.filter(
    (entry) =>
      (categoryFilter === 'all' || entry.category === categoryFilter) &&
      matchesTemplateSearch(
        entry as TemplateManifestEntry & TemplateManifestI18nEntry,
        uiLocale,
        normalizedSearch,
      ),
  )
  const [applying, setApplying] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [galleryError, setGalleryError] = useState<string | null>(null)
  const [canvasApplyMode, setCanvasApplyMode] = useState<TemplateApplyMode>('layout')
  const [appearanceParts, setAppearanceParts] = useState<TemplateAppearanceParts>({
    background: true, frame: true, typography: true,
  })
  const selectedAppearancePartCount = Object.values(appearanceParts).filter(Boolean).length
  const setAppearancePart = (part: keyof TemplateAppearanceParts, checked: boolean) => {
    setAppearanceParts((previous) => ({ ...previous, [part]: checked }))
  }
  const [exportOpen, setExportOpen] = useState(false)

  const [exportName, setExportName] = useState('')
  const [exportDescription, setExportDescription] = useState('')
  const [exportCategory, setExportCategory] = useState('')

  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (open) loadManifest() }, [open, loadManifest])
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExportName(project.name)
    }
  }, [open, project.name])

  const handleGalleryApply = async (entry: typeof manifest[0], action: 'canvas' | 'append') => {
    setApplying(entry.slug)
    setGalleryError(null)
    try {
      const tpl = await fetchTemplate(entry)
      if (action === 'canvas') {
        const state = useEditorStore.getState()
        const active = state.project.slideGroups.find((g) => g.id === state.activeSlideGroupId)
        if (!active || active.numSlides !== 1) {
          throw new Error(tm.singleSlideOnlyError)
        }
        const hasExtra = active.layers.some((layer) => layer.type !== 'background' && layer.type !== 'phone')
        if (canvasApplyMode === 'layout' && hasExtra && !window.confirm(tm.replaceCanvasConfirm)) return
        applyTemplateToActiveCanvas(tpl, canvasApplyMode, appearanceParts)
      } else {
        addTemplateSlideGroups(tpl)
      }
      onClose()
    } catch (error) {
      setGalleryError(error instanceof Error ? error.message : tm.applyFailedError)
    } finally {
      setApplying(null)
    }
  }

  const handleExport = () => {
    if (!exportName.trim()) return
    const tpl = exportActiveAsTemplate({
      name: exportName.trim(),
      description: exportDescription.trim() || undefined,
      category: exportCategory.trim() || undefined,
    })
    const json = JSON.stringify(tpl, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const slug = exportName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
    downloadDataUrl(url, `${slug || 'template'}.template.json`)
    URL.revokeObjectURL(url)
    onClose()
  }

  const handleImportFile = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setImportError(null)
    try {
      checkImportFileSize(file.size)
      const tpl = validateTemplateImport(parseBoundedImportJson(await file.text()))
      addTemplateSlideGroups(tpl)
      onClose()
    } catch (error) {
      setImportError(error instanceof Error ? error.message : tm.importFailedError)
    }
  }

  /* ─── shared input style ─────────────────────────────────── */
  const inputStyle: React.CSSProperties = {
    display: 'block',
    marginTop: 5,
    width: '100%',
    boxSizing: 'border-box',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 6,
    color: 'var(--color-ink)',
    fontSize: 12,
    padding: '6px 10px',
    outline: 'none',
    fontFamily: 'inherit',
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      onEscape={() => exportOpen ? setExportOpen(false) : onClose()}
      maxWidth="max-w-[680px]"
      backdropClassName="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4"
      backdropStyle={{ background: 'rgba(9,9,11,0.52)' }}
      panelClassName="relative w-full max-h-[88dvh] flex flex-col overflow-hidden rounded-xl border shadow-[var(--shadow-popover)]"
      panelStyle={{ background: 'var(--color-panel)', borderColor: 'var(--color-border)' }}
      showCloseButton={false}
      header={<div className={`flex shrink-0 flex-wrap items-center gap-2 px-4 py-3 ${exportOpen ? '' : 'border-b border-border-subtle'}`}>
          {/* Title */}
          <span className="min-w-0 flex-1 text-sm font-semibold tracking-[-0.01em] text-ink">
            {tm.title}
          </span>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5">
            {/* Import */}
            <button
              onClick={() => importRef.current?.click()}
              title={tm.importTitle}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-panel-subtle/60 px-3 py-[5px] text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-ink"
            >
              <span className="text-[11px]">↑</span>
              {t.common.import}
            </button>

            {/* Export */}
            <button
              onClick={() => setExportOpen((v) => !v)}
              title={tm.exportTitle}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-[5px] text-xs font-medium transition-colors ${
                exportOpen
                  ? 'border-accent/45 bg-accent-soft text-accent-text'
                  : 'border-border bg-panel-subtle/60 text-muted hover:border-border-strong hover:text-ink'
              }`}
            >
              <span className="text-[11px]">⬇</span>
              {t.common.export}
            </button>

            {/* Divider */}
            <div className="mx-0.5 h-5 w-px bg-border-subtle" />

            {/* Close */}
            <button
              onClick={onClose}
              aria-label={tm.closeAria}
              className="cursor-pointer rounded border-none bg-transparent px-1 py-0.5 text-lg leading-none text-muted transition-colors hover:bg-panel-hover hover:text-ink"
            >
              ×
            </button>
          </div>
        </div>}
      footerClassName=""
      footer={<div className="shrink-0 break-words border-t border-border-subtle px-4 py-2.5 text-center text-[11px] text-muted">{tm.footerHintPrefix}<code className="rounded bg-panel-subtle px-1 py-px text-ink-secondary">public/templates/</code>{tm.footerHintSuffix}</div>}
    >

        {/* ── Export panel (inline collapsible) ──────────────── */}
        {exportOpen && (
          <div className="shrink-0 border-b border-accent/20 bg-accent-soft/50 px-5 py-4">
            {/* Description */}
            <p className="m-0 mb-3.5 text-xs leading-relaxed text-muted">
              {tm.exportIntroPrefix}
              <code className="rounded bg-panel-subtle px-1.5 py-px text-[11px] text-ink-secondary">
                .template.json
              </code>
              {tm.exportIntroSuffix}
            </p>

            {/* Form: Name + Category in one row */}
            <div className="mb-2.5 flex flex-col gap-2.5 sm:flex-row">
              <label className="flex-[2] text-[11px] font-medium text-muted">
                {tm.nameRequired}
                <input
                  value={exportName}
                  onChange={(e) => setExportName(e.target.value)}
                  placeholder={tm.namePlaceholder}
                  style={inputStyle}
                />
              </label>
              <label className="flex-1 text-[11px] font-medium text-muted">
                {tm.category}
                <input
                  value={exportCategory}
                  onChange={(e) => setExportCategory(e.target.value)}
                  placeholder={tm.categoryPlaceholder}
                  style={inputStyle}
                />
              </label>
            </div>

            {/* Description textarea */}
            <label className="mb-3 block text-[11px] font-medium text-muted">
              {tm.description}
              <textarea
                value={exportDescription}
                onChange={(e) => setExportDescription(e.target.value)}
                placeholder={tm.description}
                rows={2}
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                }}
              />
            </label>

            {/* Download button */}
            <div className="flex justify-end">
              <button
                onClick={handleExport}
                disabled={!exportName.trim()}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border-none bg-accent-strong px-4 py-2 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-strong/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>⬇</span>
                {tm.downloadTemplate}
              </button>
            </div>
          </div>
        )}

        {/* ── Gallery ────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Hidden file input for Import */}
          <FileUploadButton
            ref={importRef}
            accept=".json"
            className="hidden"
            onFiles={handleImportFile}
          >{tm.importTitle}</FileUploadButton>

          {/* Import error (shown inline in gallery area) */}
          {importError && (
            <div className="mb-3.5 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              <span>⚠</span>
              {importError}
              <button
                onClick={() => setImportError(null)}
                aria-label={t.common.close}
                className="ml-auto cursor-pointer border-none bg-transparent p-0 text-sm leading-none text-danger opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </div>
          )}

          {loading && (
            <p className="mt-8 text-center text-[13px] text-muted">
              {tm.loading}
            </p>
          )}
          {error && (
            <p className="mt-8 text-center text-[13px] text-danger">
              {tm.loadFailed}
            </p>
          )}

          {!loading && manifest.length === 0 && (
            <div className="px-5 py-12 text-center text-[13px] text-muted">
              <div className="mb-3 text-4xl">🗂</div>
              <p className="m-0 mb-1.5 font-medium text-ink-secondary">
                {tm.emptyTitle}
              </p>
              <p className="m-0 text-[11px]">
                <code className="rounded bg-panel-subtle px-1.5 py-px text-ink-secondary">
                  public/templates/
                </code>
              </p>
            </div>
          )}

          <fieldset className="mb-4 rounded-xl border border-border-subtle bg-panel-subtle/60 p-3">
            <legend className="px-1 text-xs font-semibold text-ink">{tm.applyModeLegend}</legend>
            <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-xs transition-colors ${canvasApplyMode === 'layout' ? 'border-accent bg-accent-soft' : 'border-border-subtle hover:border-border-strong'}`}>
                <input type="radio" name="template-apply-mode" checked={canvasApplyMode === 'layout'} onChange={() => setCanvasApplyMode('layout')} />
                <span><strong className="block text-ink">{tm.layoutModeTitle}</strong><span className="mt-1 block text-muted">{tm.layoutModeDesc}</span></span>
              </label>
              <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-xs transition-colors ${canvasApplyMode === 'appearance' ? 'border-accent bg-accent-soft' : 'border-border-subtle hover:border-border-strong'}`}>
                <input type="radio" name="template-apply-mode" checked={canvasApplyMode === 'appearance'} onChange={() => setCanvasApplyMode('appearance')} />
                <span><strong className="block text-ink">{tm.styleOnlyTitle}</strong><span className="mt-1 block text-muted">{tm.styleOnlyDesc}</span></span>
              </label>
            </div>
          </fieldset>
          {canvasApplyMode === 'appearance' && (
            <fieldset className="mb-4 rounded-xl border border-border-subtle bg-panel-subtle/60 p-3">
              <legend className="px-1 text-xs font-semibold text-ink">{tm.restyleLegend}</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {([
                  ['background', tm.restyleBg, tm.restyleBgDesc],
                  ['frame', tm.restyleFrame, tm.restyleFrameDesc],
                  ['typography', tm.restyleText, tm.restyleTextDesc],
                ] as const).map(([key, label, description]) => (
                  <label key={key} className="flex cursor-pointer items-start gap-2 rounded-lg border border-border-subtle p-2.5 text-xs text-ink">
                    <input type="checkbox" checked={appearanceParts[key]}
                      onChange={(event) => setAppearancePart(key, event.target.checked)} />
                    <span><strong className="block">{label}</strong><span className="mt-1 block text-[11px] leading-4 text-muted">{description}</span></span>
                  </label>
                ))}
              </div>
              {selectedAppearancePartCount === 0 && (
                <p role="alert" className="mt-2 text-xs text-warning">{tm.selectOneWarning}</p>
              )}
            </fieldset>
          )}
          {galleryError && (
            <p role="alert" className="mb-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">{galleryError}</p>
          )}
          {manifest.length > 0 && (
            <div className="mb-4 flex flex-col gap-3 sm:flex-row" role="search" aria-label={tm.searchLabel}>
              <label className="flex-1 text-xs text-muted">{tm.searchLabel}
                <input type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={tm.searchPlaceholder} className="mt-1 w-full rounded-lg border border-border bg-surface p-2 text-sm text-ink placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-accent" />
              </label>
              <label className="text-xs text-muted">{tm.category}
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface p-2 text-sm text-ink sm:min-w-40">
                  <option value="all">{tm.allCategories}</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {categoryLabels.get(category) ?? category}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {manifest.length > 0 && filteredManifest.length === 0 && (
            <p role="status" className="mb-4 rounded-lg border border-border-subtle p-4 text-sm text-muted">
              {tm.noMatches}
            </p>
          )}
          {filteredManifest.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(180px, 100%), 1fr))',
                gap: 12,
              }}
            >
              {filteredManifest.map((entry) => {
                const { displayName, displayDescription, displayCategory } = resolveLocalizedTemplateMeta(
                  entry as TemplateManifestEntry & TemplateManifestI18nEntry,
                  uiLocale,
                )
                const slideCountLabel = entry.slides != null
                  ? formatMessage(
                      entry.slides === 1 ? tm.slideCountOne : tm.slideCountOther,
                      { count: entry.slides },
                    )
                  : null
                const thumbKey = entry.thumbnail ? `${entry.slug}:${entry.thumbnail}` : ''
                const showThumbnail = Boolean(entry.thumbnail) && !brokenThumbs[thumbKey]

                return (
                  <div
                    key={entry.slug}
                    className="group overflow-hidden rounded-[10px] border border-border-subtle bg-panel-subtle/50 transition-colors hover:border-border-strong"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-video overflow-hidden bg-panel-subtle">
                      {showThumbnail && entry.thumbnail ? (
                        <>
                          <img
                            src={toAbsolute(entry.thumbnail)}
                            alt={displayName}
                            loading="lazy"
                            onError={() => {
                              setBrokenThumbs((prev) => (prev[thumbKey] ? prev : { ...prev, [thumbKey]: true }))
                            }}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                          {displayCategory && (
                            <span className="pointer-events-none absolute top-2 left-2 max-w-[68%] truncate rounded-full border border-white/15 bg-black/55 px-2 py-0.5 text-[9px] font-semibold tracking-[0.04em] text-white backdrop-blur-sm">
                              {displayCategory}
                            </span>
                          )}
                          {(slideCountLabel || entry.previewSize) && (
                            <span className="pointer-events-none absolute right-2 bottom-2 max-w-[85%] truncate rounded-md border border-white/15 bg-black/55 px-1.5 py-0.5 font-mono text-[9px] text-white/95 backdrop-blur-sm">
                              {[slideCountLabel, entry.previewSize].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-2.5 py-3">
                          {displayCategory && (
                            <div className="rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-accent-text">
                              {displayCategory}
                            </div>
                          )}
                          <div className="text-center text-[13px] font-bold leading-snug text-ink">
                            {displayName}
                          </div>
                          <div className="mt-1 flex flex-col items-center gap-0.5">
                            {slideCountLabel && (
                              <div className="text-[10px] text-muted">
                                {slideCountLabel}
                              </div>
                            )}
                            {entry.previewSize && (
                              <div className="font-mono text-[9px] text-muted">
                                {entry.previewSize}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Info + actions */}
                    <div className="px-2.5 pt-2.5 pb-2">
                      <div className="mb-0.5 text-[13px] font-semibold text-ink">
                        {displayName}
                      </div>
                      {displayDescription && (
                        <div className="mb-2 text-[11px] leading-snug text-muted">
                          {displayDescription}
                        </div>
                      )}
                      <div className="mt-2 flex flex-col gap-2">
                        <button
                          disabled={applying === entry.slug || (canvasApplyMode === 'appearance' && selectedAppearancePartCount === 0)}
                          onClick={() => { void handleGalleryApply(entry, 'canvas') }}
                          className="rounded-md bg-accent-strong px-3 py-2 text-xs font-semibold text-accent-fg hover:bg-accent-strong/90 disabled:opacity-50"
                          title={canvasApplyMode === 'appearance' ? tm.applyAppearanceTitle : tm.applyLayoutTitle}
                        >
                          {applying === entry.slug ? tm.applying : canvasApplyMode === 'appearance' ? tm.applyStyleKeepLayers : tm.useOnCurrentCanvas}
                        </button>
                        <button
                          disabled={applying === entry.slug}
                          onClick={() => { void handleGalleryApply(entry, 'append') }}
                          className="rounded-md border border-border px-3 py-2 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:bg-panel-hover hover:text-ink disabled:opacity-50"
                        >
                          {tm.addSlidesToProject}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

    </ModalShell>
  )
}
