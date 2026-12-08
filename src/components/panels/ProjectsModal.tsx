/**
 * [INPUT]: depends on react, useProjectsStore, useEditorStore, ConfirmDialog, ModalShell, InlineEditableLabel, FileUploadButton, ProjectConflictError, checkImportFileSize, markProjectBackedUp from @/components/toolbar/projectBackupStorage, and useStudioLocale/formatMessage/formatRelativeTime from @/i18n
 * [OUTPUT]: exports ProjectsModal local project manager dialog localized across EN/ZH/JA/KO with .moklu/.json backup export & import and Intl.RelativeTimeFormat timestamps
 * [POS]: project switcher/backup dialog launched from Studio Toolbar inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useState, useEffect, useRef } from 'react'
import { notifyProjectConflict, useProjectsStore } from '@/store/projects'
import { useEditorStore } from '@/store'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ModalShell } from '@/components/ui/ModalShell'
import { InlineEditableLabel } from '@/components/ui/InlineEditableLabel'
import { FileUploadButton } from '@/components/ui/FileUploadButton'
import { markProjectBackedUp } from '@/components/toolbar/projectBackupStorage'
import { ProjectConflictError } from '@/store/storage/types'
import { checkImportFileSize } from '@/utils/importValidation'
import { formatMessage, formatRelativeTime, useStudioLocale } from '@/i18n'


interface ProjectsModalProps {
  open: boolean
  onClose: () => void
}

export function ProjectsModal({ open, onClose }: ProjectsModalProps) {
  const { uiLocale, t } = useStudioLocale()
  const pm = t.modals.projects
  const { projects, createProject, openProject, deleteProject, renameProject } =
    useProjectsStore()
  const activeProjectId = useEditorStore((s) => s.project.id)

  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [creatingNew, setCreatingNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newNameError, setNewNameError] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [creatingBusy, setCreatingBusy] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const newNameInputRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  // Focus new name input when creating
  useEffect(() => {
    if (creatingNew) newNameInputRef.current?.focus()
  }, [creatingNew])

  const startRename = (id: string) => {
    setRenamingId(id)
  }

  const handleOpen = async (id: string) => {
    if (id === activeProjectId) {
      onClose()
      return
    }
    setOpeningId(id)
    try {
      await openProject(id)
      onClose()
    } catch (err) {
      if (err instanceof ProjectConflictError) notifyProjectConflict(err.projectId)
      else console.error('[Moklu] Failed to open project', err)
    } finally {
      setOpeningId(null)
    }
  }

  const handleNew = () => {
    setCreatingNew(true)
    setNewName('')
    setNewNameError('')
  }

  const handleCreateConfirm = async () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      setNewNameError(pm.nameRequired)
      return
    }
    setCreatingBusy(true)
    try {
      await createProject(trimmed)
      setCreatingNew(false)
      onClose()
    } catch (err) {
      if (err instanceof ProjectConflictError) {
        notifyProjectConflict(err.projectId)
        setNewNameError(pm.conflictCreateError)
      } else {
        setNewNameError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setCreatingBusy(false)
    }
  }

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setDeleteId(id)
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    setDeletingBusy(true)
    try {
      await deleteProject(deleteId)
      if (deleteId === activeProjectId) onClose()
      setDeleteId(null)
    } catch (err) {
      if (err instanceof ProjectConflictError) notifyProjectConflict(err.projectId)
      else console.error('[Moklu] Failed to delete project', err)
    } finally {
      setDeletingBusy(false)
    }
  }

  const handleExportProject = async (id: string, name: string) => {
    try {
      const json = await useProjectsStore.getState().exportProjectBundle(id)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const slug = name.replace(/[^a-z0-9_-]/gi, '-').toLowerCase() || 'project'
      const a = document.createElement('a')
      a.href = url
      a.download = `${slug}.moklu`
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      markProjectBackedUp(id)
    } catch (err) {
      console.error('[Moklu] Failed to export project', err)
      alert(pm.exportFailedAlert)
    }
  }

  const handleImport = () => importInputRef.current?.click()

  const handleImportFile = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      checkImportFileSize(file.size)
      const json = await file.text()
      const { missing } = await useProjectsStore.getState().importProjectFromJson(json)
      onClose()
      if (missing.length > 0) {
        alert(formatMessage(pm.importMissingImagesAlert, { count: missing.length }))
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : pm.importOpenFailedAlert)
    }
  }

  // Sort: active first, then by most recently updated
  const sorted = [...projects].sort((a, b) => {
    if (a.id === activeProjectId) return -1
    if (b.id === activeProjectId) return 1
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  })

  return (
    <>
      <ConfirmDialog
        open={deleteId !== null}
        title={`${pm.deleteTitle}: "${projects.find((p) => p.id === deleteId)?.name ?? ''}"`}
        message={pm.deleteConfirmMsg}
        confirmLabel={pm.deleteConfirmBtn}
        danger
        busy={deletingBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ModalShell
        open={open}
        onClose={onClose}
        onEscape={() => {
          if (deleteId) return
          if (creatingNew) setCreatingNew(false)
          else onClose()
        }}
        maxWidth="max-w-lg"
        backdropClassName="fixed inset-0 z-[200] flex items-center justify-center backdrop-blur-sm"
        panelStyle={{ background: 'var(--color-panel)', borderColor: 'var(--color-border)', maxHeight: '85dvh', boxShadow: 'var(--shadow-popover)' }}
        showCloseButton={false}
        header={<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 pt-3.5 pb-3">
            <h2 className="m-0 text-[15px] font-semibold text-ink">
              {pm.title}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={handleImport}
                className="cursor-pointer whitespace-nowrap rounded-md border border-border bg-transparent px-3 py-[5px] text-xs text-muted transition-colors hover:border-border-strong hover:text-ink"
              >
                {t.common.import}
              </button>
              <button
                onClick={handleNew}
                className="cursor-pointer rounded-md border-none bg-accent-strong px-3.5 py-[5px] text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-strong/90"
              >
                {pm.newProject}
              </button>
              <FileUploadButton
                ref={importInputRef}
                accept=".moklu,.json,application/json"
                onFiles={handleImportFile}
                className="hidden"
              >{t.common.import}</FileUploadButton>
              <button
                onClick={onClose}
                className="cursor-pointer rounded border-none bg-transparent px-1 py-0.5 text-lg leading-none text-muted transition-colors hover:bg-panel-hover hover:text-ink"
              >
                ×
              </button>
            </div>
          </div>}
        footerClassName=""
        footer={<div className="border-t border-border-subtle px-5 py-2.5 text-center text-[11px] text-muted">{pm.footerHint}</div>}
      >

          {/* New project form */}
          {creatingNew && (
            <div className="border-b border-border-subtle bg-panel-subtle/60 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={newNameInputRef}
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    if (newNameError) setNewNameError('')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateConfirm()
                    if (e.key === 'Escape') setCreatingNew(false)
                    e.stopPropagation()
                  }}
                  placeholder={pm.namePlaceholder}
                  className={`min-w-0 flex-[1_1_160px] rounded-md border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none placeholder:text-muted/70 focus:border-accent ${newNameError ? 'border-danger' : 'border-border'}`}
                />
                <button
                  onClick={handleCreateConfirm}
                  disabled={!newName.trim() || creatingBusy}
                  className="shrink-0 cursor-pointer rounded-md border-none bg-accent-strong px-3.5 py-1.5 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-strong/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {creatingBusy ? pm.creating : pm.create}
                </button>
                <button
                  onClick={() => setCreatingNew(false)}
                  className="shrink-0 cursor-pointer rounded-md border border-border bg-transparent px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-ink"
                >
                  {t.common.cancel}
                </button>
              </div>
              {newNameError && (
                <div className="mt-1.5 text-[11px] text-danger">
                  {newNameError}
                </div>
              )}
            </div>
          )}

          {/* Project list */}
          <div className="flex-1 overflow-y-auto p-2">
            {sorted.length === 0 && (
              <p className="py-6 text-center text-[13px] text-muted">
                {pm.noProjects}
              </p>
            )}

            {sorted.map((p) => {
              const isActive = p.id === activeProjectId
              const isRenaming = renamingId === p.id

              return (
                <div
                  key={p.id}
                  onClick={() => !isRenaming && !openingId && void handleOpen(p.id)}
                  className={`mb-1 flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${
                    isActive
                      ? 'border-accent/45 bg-accent-soft'
                      : 'border-transparent bg-transparent hover:bg-panel-hover'
                  }`}
                >
                  {/* Icon */}
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg ${
                      isActive ? 'bg-accent/20' : 'bg-panel-subtle'
                    }`}
                  >
                    📸
                  </div>

                  {/* Name + meta */}
                  <div className="min-w-0 flex-1">
                    <InlineEditableLabel
                        value={p.name}
                        editing={isRenaming}
                        onEditingChange={(editing) => {
                          setRenamingId(editing ? p.id : null)
                        }}
                        onCommit={(name) => {
                          renameProject(p.id, name).catch((err) => {
                            if (err instanceof ProjectConflictError) notifyProjectConflict(err.projectId)
                            else console.error('[Moklu] Rename failed', err)
                          })
                        }}
                        inputStyle={{
                          background: 'var(--color-surface)',
                          border: '1px solid color-mix(in srgb, var(--color-accent) 60%, transparent)',
                          borderRadius: 4,
                          color: 'var(--color-ink)',
                          fontSize: 13,
                          fontWeight: 500,
                          padding: '2px 6px',
                          width: '100%',
                          outline: 'none',
                        }}
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: isActive ? 'var(--color-accent-text)' : 'var(--color-ink)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        className="block"
                      >
                        {isActive && (
                          <span
                            className="ml-2 rounded bg-accent/20 px-1.5 py-px text-[10px] font-semibold text-accent-text"
                          >
                            {pm.current}
                          </span>
                        )}
                      </InlineEditableLabel>
                    <div className="mt-0.5 text-[11px] text-muted">
                      {formatRelativeTime(p.updatedAt, uiLocale, pm.justNow)}
                    </div>
                  </div>

                  {/* Actions */}
                  <div
                    className="flex shrink-0 gap-1 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      title={pm.exportJsonTitle}
                      onClick={(e) => { e.stopPropagation(); void handleExportProject(p.id, p.name) }}
                      className="cursor-pointer rounded border-none bg-transparent p-1 text-sm text-muted transition-colors hover:text-ink"
                    >
                      {t.common.export}
                    </button>
                    <button
                      title={pm.renameTitle}
                      onClick={(e) => {
                        e.stopPropagation()
                        startRename(p.id)
                      }}
                      className="cursor-pointer rounded border-none bg-transparent p-1 text-sm text-muted transition-colors hover:text-ink"
                    >
                      ✎
                    </button>
                    <button
                      title={pm.deleteTitle}
                      onClick={(e) => handleDelete(e, p.id)}
                      className="cursor-pointer rounded border-none bg-transparent p-1 text-sm text-muted transition-colors hover:text-danger"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

      </ModalShell>
    </>
  )
}
