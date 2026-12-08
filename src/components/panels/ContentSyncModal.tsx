/**
 * [INPUT]: depends on react useState/Fragment, zustand useShallow, ModalShell, useEditorStore, planContentSync, canvasFormats, resolveContentSyncSourceGroup, and useStudioLocale/formatMessage/splitMessageTemplate from @/i18n
 * [OUTPUT]: exports ContentSyncModal cross-family content sync dialog localized across EN/ZH/JA/KO
 * [POS]: content sync dialog launched from EditingContextBar inside src/components/panels
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { Fragment, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ModalShell } from '@/components/ui/ModalShell'
import { useEditorStore } from '@/store'
import { planContentSync } from '@/utils/contentSync'
import { FORMAT_FAMILY_LABELS, selectProjectFamilies, type FormatFamilyKey } from '@/utils/canvasFormats'
import { resolveContentSyncSourceGroup } from '@/store/slices/slideGroupSlice'
import { formatMessage, splitMessageTemplate, useStudioLocale } from '@/i18n'

interface ContentSyncModalProps { open: boolean; onClose: () => void }

export function ContentSyncModal({ open, onClose }: ContentSyncModalProps) {
  const { t } = useStudioLocale()
  const cs = t.modals.contentSync
  const familyLabel = (family: FormatFamilyKey) =>
    t.context.familyLabels[family] ?? FORMAT_FAMILY_LABELS[family]

  const store = useEditorStore(useShallow((state) => ({
    project: state.project,
    activeFamily: state.activeFamily,
    activeSlideGroupId: state.activeSlideGroupId,
    pullContentFromFamily: state.pullContentFromFamily,
  })))
  const candidates = selectProjectFamilies(store.project).filter((family) => family !== store.activeFamily)
  const [sourceFamily, setSourceFamily] = useState<typeof candidates[number] | undefined>(candidates[0])
  const selectedFamily = sourceFamily && candidates.includes(sourceFamily) ? sourceFamily : candidates[0]
  const activeGroup = store.project.slideGroups.find((group) => group.id === store.activeSlideGroupId)
  const sourceGroup = selectedFamily
    ? resolveContentSyncSourceGroup(store.project, store.activeFamily, store.activeSlideGroupId, selectedFamily)
    : undefined
  const plan = sourceGroup && activeGroup ? planContentSync(sourceGroup.layers, activeGroup.layers) : undefined
  const updates = plan?.entries.filter((entry) => entry.status === 'updated') ?? []

  if (candidates.length === 0) {
    return <ModalShell open={open} onClose={onClose} title={cs.title} maxWidth="max-w-md" bodyClassName="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5" footerClassName="flex flex-wrap justify-end border-t border-border-subtle px-4 py-3.5 sm:px-5 sm:py-4 shrink-0" footer={<button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-xs text-muted transition-colors hover:bg-panel-hover hover:text-ink">{t.common.close}</button>}>
      <p className="text-sm leading-6 text-ink-secondary">{cs.noOtherFamilies}</p>
    </ModalShell>
  }

  const handleConfirm = () => {
    if (!selectedFamily) return
    store.pullContentFromFamily(selectedFamily)
    onClose()
  }

  return <ModalShell open={open} onClose={onClose} title={cs.title} maxWidth="max-w-md" bodyClassName="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5" footerClassName="flex flex-wrap justify-end gap-2 border-t border-border-subtle px-4 py-3.5 sm:px-5 sm:py-4 shrink-0" footer={<><button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-xs text-muted transition-colors hover:bg-panel-hover hover:text-ink">{t.common.cancel}</button><button type="button" onClick={handleConfirm} disabled={!plan || plan.updatedCount === 0} className="rounded-lg bg-accent-strong px-3 py-2 text-xs font-medium text-accent-fg hover:bg-accent-strong/90 disabled:cursor-not-allowed disabled:opacity-50">{cs.confirm}</button></>}>
    {candidates.length === 1 && selectedFamily && (
      <p className="text-sm leading-6 text-ink-secondary">
        {splitMessageTemplate(cs.fromFamilyLead).map((part, idx) => (
          <Fragment key={idx}>
            {part.type === 'token' && part.key === 'family' ? (
              <span className="font-medium text-ink">{familyLabel(selectedFamily)}</span>
            ) : (
              part.type === 'text' ? part.value : ''
            )}
          </Fragment>
        ))}
      </p>
    )}
    {candidates.length > 1 && <label className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">{cs.sourceLabel}<select value={selectedFamily} onChange={(event) => setSourceFamily(event.target.value as typeof candidates[number])} className="mt-2 w-full rounded border border-border bg-surface px-2 py-1.5 text-xs font-normal normal-case tracking-normal text-ink focus:border-accent focus:outline-none">{candidates.map((family) => <option key={family} value={family}>{familyLabel(family)}</option>)}</select></label>}
    {sourceGroup && selectedFamily && (
      <p className="mt-4 text-sm leading-6 text-ink-secondary">
        {splitMessageTemplate(cs.pullFrom).map((part, idx) => (
          <Fragment key={idx}>
            {part.type === 'token' && part.key === 'target' ? (
              <span className="font-medium text-ink">{familyLabel(selectedFamily)} → “{sourceGroup.name}”</span>
            ) : (
              part.type === 'text' ? part.value : ''
            )}
          </Fragment>
        ))}
      </p>
    )}
    {!sourceGroup && <p className="mt-4 text-[11px] text-warning">{cs.noMatchingScreen}</p>}
    {updates.length > 0 && <div className="mt-4 max-h-52 overflow-y-auto rounded-lg border border-border-subtle bg-panel-subtle/60">{updates.map((entry) => <div key={entry.path.join('.')} className="flex items-center gap-2 border-b border-border-subtle px-3 py-2 text-xs last:border-b-0"><span className="min-w-0 flex-1 truncate text-ink">{entry.layerName}</span><span className="text-muted">←</span><span className="min-w-0 flex-1 truncate text-right text-ink-secondary">{entry.preview ?? entry.changedKeys.join(', ')}</span></div>)}</div>}
    {(plan?.skippedCount ?? 0) > 0 && (
      <p className="mt-3 text-[11px] text-muted">
        {formatMessage(plan!.skippedCount === 1 ? cs.skippedOne : cs.skippedOther, { count: plan!.skippedCount })}
      </p>
    )}
  </ModalShell>
}
