import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Copy, CopyState } from '@/data/types'
import {
  availabilityOf,
  copiesOfWork,
  loansOfWork,
  loanStatus,
  readerById,
  subjectById,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import EmptyState from '@/components/ui/EmptyState'
import WorkCover from '@/components/lb/WorkCover'
import AvailabilityPill from '@/components/lb/AvailabilityPill'
import CopyRow from '@/components/lb/CopyRow'
import StatusPill from '@/components/lb/StatusPill'

const STATES: CopyState[] = ['acervo', 'manutencao', 'extraviado']

export default function WorkAdminPage() {
  const { id = '' } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const now = useNow()

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const readers = useLibraryStore((s) => s.readers)
  const subjects = useLibraryStore((s) => s.subjects)
  const saveCopy = useLibraryStore((s) => s.saveCopy)
  const removeCopy = useLibraryStore((s) => s.removeCopy)
  const setCopyState = useLibraryStore((s) => s.setCopyState)

  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const work = useMemo(() => workById(works, Number(id)), [works, id])
  usePageTitle(work?.title)

  const [tab, setTab] = useState(0)
  const [writeOff, setWriteOff] = useState<Copy | null>(null)
  const [nextState, setNextState] = useState<CopyState>('manutencao')
  const [note, setNote] = useState('')

  if (!work) {
    return (
      <div>
        <PageHeader title={t('workAdmin.notFound')} />
        <EmptyState
          icon="book"
          title={t('workAdmin.notFound')}
          action={
            <Link
              to="/app/acervo"
              className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('collection.title')}
            </Link>
          }
        />
      </div>
    )
  }

  const info = availabilityOf(copies, loans, work.id)
  const workCopies = copiesOfWork(copies, work.id)
  const history = loansOfWork(loans, copies, work.id)

  function addCopy() {
    if (!work) return
    const created = saveCopy({ workId: work.id, shelf: workCopies[0]?.shelf ?? '', state: 'acervo' })
    notifySuccess(`${t('workAdmin.copySaved')} — ${created.tombo}`)
  }

  function confirmWriteOff() {
    if (!writeOff) return
    setCopyState(writeOff.id, nextState, nextState === 'acervo' ? '' : note)
    setWriteOff(null)
    setNote('')
    notifySuccess(t('workAdmin.stateChanged'))
  }

  // ---- Aba Ficha -------------------------------------------------------
  const recordTab = (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <div>
        <WorkCover work={work} size="md" />
        <div className="mt-3">
          <AvailabilityPill info={info} detailed />
        </div>
        <p className="mt-2 text-xs text-muted">{t('availability.derived')}</p>
        <Link
          to={`/obra/${work.slug}`}
          className="mt-4 flex h-10 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <IconBase name="external-link" size={15} />
          {t('appNav.viewSite')}
        </Link>
      </div>

      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-heading">{work.title}</h2>
        <p className="text-sm text-muted">{work.subtitle}</p>
        <p className="mt-2 text-sm font-medium text-body">{work.authors.join(' · ')}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {work.subjectIds.map((sid) => {
            const subject = subjectById(subjects, sid)
            if (!subject) return null
            return (
              <span
                key={sid}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
              >
                <IconBase name={subject.icon} size={13} />
                {subject.name}
              </span>
            )
          })}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-themed pt-5 sm:grid-cols-3">
          {[
            { label: t('work.isbn'), value: work.isbn },
            { label: t('work.publisher'), value: work.publisher },
            { label: t('work.year'), value: String(work.year) },
            { label: t('work.edition'), value: work.edition },
            { label: t('work.language'), value: work.language },
            { label: t('work.pages'), value: formatNumber(work.pages, lang) },
            { label: t('work.replacementValue'), value: formatCurrency(work.replacementValue, lang) },
            { label: t('work.acquiredAt'), value: formatDate(work.addedAt, lang) },
            { label: t('common.copy'), value: formatNumber(info.total, lang) },
          ].map((fact) => (
            <div key={fact.label}>
              <dt className="text-xs uppercase tracking-wide text-muted">{fact.label}</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 border-t border-themed pt-5">
          <p className="text-xs uppercase tracking-wide text-muted">{t('work.synopsis')}</p>
          <p className="mt-2 text-sm leading-relaxed text-body">{work.synopsis}</p>
        </div>
      </div>
    </div>
  )

  // ---- Aba Exemplares --------------------------------------------------
  const copiesTab = (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{t('work.copiesDesc')}</p>
        </div>
        <button
          type="button"
          onClick={addCopy}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="plus" size={16} />
          {t('workAdmin.addCopy')}
        </button>
      </div>

      <div className="space-y-2">
        {workCopies.map((copy) => (
          <CopyRow
            key={copy.id}
            copy={copy}
            loans={loans}
            readers={readers}
            actions={
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setWriteOff(copy)
                    setNextState(copy.state === 'acervo' ? 'manutencao' : 'acervo')
                    setNote(copy.note ?? '')
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                  title={t('workAdmin.writeOff')}
                >
                  <IconBase name="wrench" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeCopy(copy.id)
                    notifySuccess(t('workAdmin.copyRemoved'))
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                  title={t('common.remove')}
                >
                  <IconBase name="trash" size={16} />
                </button>
              </div>
            }
          />
        ))}
      </div>
    </div>
  )

  // ---- Aba Histórico ---------------------------------------------------
  const historyTab =
    history.length === 0 ? (
      <EmptyState icon="clock" title={t('workAdmin.historyEmpty')} />
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-3 pr-4 font-medium">{t('common.copy')}</th>
              <th className="py-3 pr-4 font-medium">{t('workAdmin.colReader')}</th>
              <th className="py-3 pr-4 font-medium">{t('workAdmin.colLent')}</th>
              <th className="py-3 pr-4 font-medium">{t('workAdmin.colDue')}</th>
              <th className="py-3 pr-4 font-medium">{t('workAdmin.colReturned')}</th>
              <th className="py-3 pr-4 font-medium">{t('common.status')}</th>
              <th className="py-3 font-medium">{t('workAdmin.colBy')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-themed">
            {history.slice(0, 30).map((loan) => {
              const copy = copies.find((c) => c.id === loan.copyId)
              const reader = readerById(readers, loan.readerId)
              return (
                <tr key={loan.id}>
                  <td className="py-3 pr-4 font-mono text-xs text-body">{copy?.tombo ?? '—'}</td>
                  <td className="py-3 pr-4 text-body">{reader?.name ?? '—'}</td>
                  <td className="py-3 pr-4 text-body">{formatDate(loan.lentAt, lang)}</td>
                  <td className="py-3 pr-4 text-body">{formatDate(loan.dueAt, lang)}</td>
                  <td className="py-3 pr-4 text-body">
                    {loan.returnedAt ? formatDate(loan.returnedAt, lang) : '—'}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusPill kind="loan" value={loanStatus(loan, now)} size="sm" />
                  </td>
                  <td className="py-3 text-xs text-muted">{loan.lentBy}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )

  return (
    <div>
      <PageHeader
        title={work.title}
        subtitle={work.authors.join(', ')}
        crumbs={[
          { label: t('appNav.dashboard'), href: '/app' },
          { label: t('collection.title'), href: '/app/acervo' },
          { label: work.title },
        ]}
      />

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('workAdmin.tabRecord'), icon: 'file-text', content: recordTab },
            { label: `${t('workAdmin.tabCopies')} (${workCopies.length})`, icon: 'layers', content: copiesTab },
            { label: t('workAdmin.tabHistory'), icon: 'clock', content: historyTab },
          ]}
        />
      </div>

      <ModalBase
        open={writeOff !== null}
        onClose={() => setWriteOff(null)}
        title={t('workAdmin.writeOffTitle')}
        subtitle={writeOff ? t('workAdmin.writeOffDesc', { tombo: writeOff.tombo }) : ''}
      >
        <div className="space-y-4 p-5">
          <div className="space-y-2">
            {STATES.map((state) => (
              <label
                key={state}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                  nextState === state ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10' : 'border-themed'
                }`}
              >
                <input
                  type="radio"
                  name="state"
                  checked={nextState === state}
                  onChange={() => setNextState(state)}
                  className="h-4 w-4 accent-brand-500"
                />
                <StatusPill kind="copy" value={state} size="sm" />
              </label>
            ))}
          </div>

          {nextState !== 'acervo' && (
            <div className="space-y-1.5">
              <label htmlFor="note" className="block text-sm font-medium text-heading">
                {t('workAdmin.noteLabel')}
              </label>
              <textarea
                id="note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-themed pt-4">
            <button
              type="button"
              onClick={() => setWriteOff(null)}
              className="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={confirmWriteOff}
              className="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.confirm')}
            </button>
          </div>
        </div>
      </ModalBase>
    </div>
  )
}
