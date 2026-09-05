import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { VISITOR_READER_ID } from '@/data/mock'
import {
  availabilityOf,
  copiesOfWork,
  holdQueue,
  positionOf,
  relatedWorks,
  subjectById,
  waitingCount,
  workBySlug,
} from '@/data/query'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import Breadcrumb from '@/components/ui/Breadcrumb'
import EmptyState from '@/components/ui/EmptyState'
import WorkCover from '@/components/lb/WorkCover'
import WorkCard from '@/components/lb/WorkCard'
import AvailabilityPill from '@/components/lb/AvailabilityPill'
import CopyRow from '@/components/lb/CopyRow'
import HoldQueue from '@/components/lb/HoldQueue'

export default function WorkPage() {
  const { slug = '' } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const now = useNow()

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const subjects = useLibraryStore((s) => s.subjects)
  const rules = useLibraryStore((s) => s.rules)
  const createHold = useLibraryStore((s) => s.createHold)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const work = useMemo(() => workBySlug(works, slug), [works, slug])
  usePageTitle(work?.title)

  const info = useMemo(() => (work ? availabilityOf(copies, loans, work.id) : null), [work, copies, loans])
  const workCopies = useMemo(() => (work ? copiesOfWork(copies, work.id) : []), [work, copies])
  const workHolds = useMemo(() => (work ? holds.filter((h) => h.workId === work.id) : []), [work, holds])
  const related = useMemo(() => (work ? relatedWorks(works, work, 6) : []), [works, work])

  if (!work || !info) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon="book"
          title={t('work.notFound')}
          description={t('work.notFoundDesc')}
          action={
            <Link
              to="/acervo"
              className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('work.backToCatalog')}
            </Link>
          }
        />
      </div>
    )
  }

  const waiting = waitingCount(holds, work.id)
  const myPosition = positionOf(holds, work.id, VISITOR_READER_ID)
  const alreadyIn = workHolds.some(
    (h) => h.readerId === VISITOR_READER_ID && (h.status === 'fila' || h.status === 'disponivel')
  )
  const queue = holdQueue(holds, work.id)

  function reserve() {
    if (!work) return
    const hold = createHold(work.id, VISITOR_READER_ID, now)
    if (!hold) {
      notifyWarning(t('work.reserved'))
      return
    }
    notifySuccess(hold.status === 'disponivel' ? t('work.reserveReady') : t('work.reserveDone'))
  }

  const facts: { label: string; value: string }[] = [
    { label: t('work.isbn'), value: work.isbn },
    { label: t('work.publisher'), value: work.publisher },
    { label: t('work.year'), value: String(work.year) },
    { label: t('work.edition'), value: work.edition },
    { label: t('work.language'), value: work.language },
    { label: t('work.pages'), value: formatNumber(work.pages, lang) },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/' },
          { label: t('nav.catalog'), href: '/acervo' },
          { label: work.title },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-[300px_1fr]">
        {/* ---- Capa e ação ---- */}
        <div>
          <div className="surface-card rounded-2xl border p-4">
            <WorkCover work={work} size="lg" />

            <div className="mt-4">
              <AvailabilityPill info={info} detailed />
              <p className="mt-2 text-xs text-muted">{t('availability.derived')}</p>
            </div>

            {info.available > 0 ? (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-sm font-medium text-success-700 dark:bg-success-500/10 dark:text-success-500">
                <IconBase name="check-circle" size={16} />
                {t('work.available')}
              </p>
            ) : (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                <IconBase name="clock" size={16} />
                {t('work.unavailable')}
              </p>
            )}

            {waiting > 0 && (
              <p className="mt-2 text-xs text-muted">{t('work.waiting', { count: waiting })}</p>
            )}

            <button
              type="button"
              onClick={reserve}
              disabled={alreadyIn}
              className="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconBase name="bookmark" size={16} />
              {alreadyIn ? t('work.reserved') : t('work.reserve')}
            </button>

            {alreadyIn && myPosition > 0 && (
              <p className="mt-2 text-center text-xs text-brand-600 dark:text-brand-400">
                {t('shelf.position', { count: myPosition })}
              </p>
            )}

            <dl className="mt-5 space-y-2 border-t border-themed pt-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{t('work.replacementValue')}</dt>
                <dd className="font-medium text-heading">{formatCurrency(work.replacementValue, lang)}</dd>
              </div>
              <p className="text-xs text-muted">{t('work.replacementHint')}</p>
            </dl>
          </div>
        </div>

        {/* ---- Ficha ---- */}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-heading sm:text-title-sm">{work.title}</h1>
          <p className="mt-1 text-base text-muted">{work.subtitle}</p>
          <p className="mt-3 text-sm font-medium text-body">{work.authors.join(' · ')}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {work.subjectIds.map((id) => {
              const subject = subjectById(subjects, id)
              if (!subject) return null
              return (
                <Link
                  key={id}
                  to={`/acervo?assunto=${subject.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition hover:opacity-80"
                  style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
                >
                  <IconBase name={subject.icon} size={13} />
                  {subject.name}
                </Link>
              )
            })}
          </div>

          <section className="mt-8">
            <h2 className="text-base font-semibold text-heading">{t('work.synopsis')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-body">{work.synopsis}</p>
          </section>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-themed pt-6 sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-xs uppercase tracking-wide text-muted">{fact.label}</dt>
                <dd className="mt-1 text-sm font-medium text-heading">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {/* ---- Exemplares ---- */}
          <section className="mt-10">
            <h2 className="text-base font-semibold text-heading">{t('work.copies')}</h2>
            <p className="mt-1 text-sm text-muted">{t('work.copiesDesc')}</p>

            <div className="mt-4 space-y-2">
              {workCopies.map((copy) => (
                <CopyRow key={copy.id} copy={copy} loans={loans} />
              ))}
            </div>
          </section>

          {/* ---- Fila ---- */}
          {queue.length > 0 && (
            <section className="mt-10">
              <h2 className="text-base font-semibold text-heading">{t('holds.title')}</h2>
              <p className="mt-1 text-sm text-muted">{t('how.holdDesc', { days: rules.holdValidDays })}</p>
              <div className="surface-card mt-4 rounded-xl border px-4">
                <HoldQueue holds={workHolds} readers={readers} now={now} />
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ---- Relacionadas ---- */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-themed pt-10">
          <h2 className="mb-5 text-xl font-bold text-heading">{t('work.related')}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {related.map((item) => (
              <WorkCard key={item.id} work={item} copies={copies} loans={loans} subjects={subjects} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 text-xs text-muted">
        {t('work.acquiredAt')} {formatDate(work.addedAt, lang)}
      </p>
    </div>
  )
}
