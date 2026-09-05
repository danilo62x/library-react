import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { VISITOR_READER_ID } from '@/data/mock'
import {
  canRenew,
  copyById,
  fineFor,
  holdDaysLeft,
  holdsOfReader,
  loansOfReader,
  positionOf,
  readerDebt,
  readerById,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import LoanRow from '@/components/lb/LoanRow'
import StatusPill from '@/components/lb/StatusPill'
import FineMemo from '@/components/lb/FineMemo'
import { lbImage } from '@/data/mock'

export default function MyShelfPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const now = useNow()
  usePageTitle(t('shelf.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const fines = useLibraryStore((s) => s.fines)
  const rules = useLibraryStore((s) => s.rules)
  const renew = useLibraryStore((s) => s.renew)
  const cancelHold = useLibraryStore((s) => s.cancelHold)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const me = readerById(readers, VISITOR_READER_ID)
  const term = me ? rules.term[me.profile] : rules.term.aluno

  const myLoans = useMemo(() => loansOfReader(loans, VISITOR_READER_ID), [loans])
  const active = myLoans.filter((l) => l.returnedAt === null)
  const history = myLoans.filter((l) => l.returnedAt !== null).slice(0, 8)

  const myHolds = useMemo(() => holdsOfReader(holds, VISITOR_READER_ID), [holds])
  const openHolds = myHolds.filter((h) => h.status === 'fila' || h.status === 'disponivel')

  const myFines = useMemo(
    () =>
      fines
        .filter((f) => f.status === 'aberta' && myLoans.some((l) => l.id === f.loanId))
        .map((fine) => ({
          fine,
          breakdown: fineFor(loans, copies, works, readers, rules, fine.loanId, now),
          loan: myLoans.find((l) => l.id === fine.loanId)!,
        })),
    [fines, myLoans, loans, copies, works, readers, rules, now]
  )

  const debt = readerDebt(loans, copies, works, readers, fines, rules, VISITOR_READER_ID, now)

  function handleRenew(loanId: number) {
    const result = renew(loanId, now)
    if (result.ok && result.dueAt) {
      notifySuccess(t('shelf.renewed', { date: formatDate(result.dueAt, lang) }))
      return
    }
    if (result.reason === 'fila') {
      notifyError(t('circulation.renewRefusedQueue', { count: result.waiting ?? 0 }))
    } else if (result.reason === 'limite') {
      notifyError(t('circulation.renewRefusedLimit', { used: result.used, max: result.max }))
    } else {
      notifyError(t('circulation.renewRefusedLate', { days: result.lateDays ?? 0 }))
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-heading sm:text-title-sm">{t('shelf.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('shelf.subtitle')}</p>

        {me && (
          <div className="surface-card mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-4">
            <StatusPill kind="profile" value={me.profile} />
            <p className="text-sm text-body">
              {t('shelf.profileRule', {
                profile: t(`profile.${me.profile}`),
                days: term.days,
                items: term.maxItems,
                renewals: term.maxRenewals,
              })}
            </p>
          </div>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          {/* ---- Empréstimos ativos ---- */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
              <IconBase name="book" size={18} className="text-brand-500" />
              {t('shelf.activeLoans')}
              <span className="text-sm font-normal text-muted">({active.length})</span>
            </h2>

            {active.length === 0 ? (
              <EmptyState
                icon="book"
                title={t('shelf.activeEmpty')}
                description={t('shelf.activeEmptyDesc')}
                action={
                  <Link
                    to="/acervo"
                    className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    {t('nav.catalog')}
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {active.map((loan) => {
                  const copy = copyById(copies, loan.copyId)
                  const work = copy ? workById(works, copy.workId) : undefined
                  if (!copy || !work) return null
                  const check = canRenew(loans, holds, copies, readers, rules, loan.id, now)

                  return (
                    <LoanRow
                      key={loan.id}
                      loan={loan}
                      copy={copy}
                      work={work}
                      now={now}
                      extra={
                        !check.ok && check.reason === 'fila' ? (
                          <p className="flex items-center gap-1.5 text-xs text-warning-600 dark:text-warning-500">
                            <IconBase name="alert-circle" size={13} />
                            {t('circulation.renewRefusedQueue', { count: check.waiting ?? 0 })}
                          </p>
                        ) : !check.ok && check.reason === 'limite' ? (
                          <p className="text-xs text-muted">
                            {t('circulation.renewRefusedLimit', { used: check.used, max: check.max })}
                          </p>
                        ) : loan.renewals > 0 ? (
                          <p className="text-xs text-muted">
                            {t('common.renewalsCount', { count: loan.renewals })}
                          </p>
                        ) : null
                      }
                      actions={
                        <button
                          type="button"
                          onClick={() => handleRenew(loan.id)}
                          disabled={!check.ok}
                          className="flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-800"
                        >
                          <IconBase name="undo" size={15} />
                          {t('shelf.renew')}
                        </button>
                      }
                    />
                  )
                })}
              </div>
            )}
          </section>

          {/* ---- Reservas ---- */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
              <IconBase name="bookmark" size={18} className="text-brand-500" />
              {t('shelf.myHolds')}
              <span className="text-sm font-normal text-muted">({openHolds.length})</span>
            </h2>

            {openHolds.length === 0 ? (
              <p className="surface-card rounded-xl border px-4 py-8 text-center text-sm text-muted">
                {t('shelf.holdsEmpty')}
              </p>
            ) : (
              <div className="space-y-3">
                {openHolds.map((hold) => {
                  const work = workById(works, hold.workId)
                  if (!work) return null
                  const position = positionOf(holds, hold.workId, VISITOR_READER_ID)
                  const left = holdDaysLeft(hold, now)

                  return (
                    <div key={hold.id} className="surface-card flex items-center gap-4 rounded-xl border p-4">
                      <img
                        src={lbImage(work.coverSeed, 80, 120)}
                        alt=""
                        width={40}
                        height={60}
                        loading="lazy"
                        className="h-15 w-10 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/obra/${work.slug}`}
                          className="truncate text-sm font-semibold text-heading hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {work.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted">
                          {hold.status === 'disponivel' && hold.expiresAt
                            ? `${t('shelf.readyUntil', { date: formatDate(hold.expiresAt, lang) })} · ${t('shelf.expiresIn', { count: left })}`
                            : t('shelf.position', { count: position })}
                        </p>
                      </div>
                      <StatusPill kind="hold" value={hold.status} size="sm" />
                      <button
                        type="button"
                        onClick={() => {
                          cancelHold(hold.id)
                          notifySuccess(t('shelf.cancelDone'))
                        }}
                        className="flex h-9 items-center rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {t('shelf.cancelHold')}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* ---- Histórico ---- */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
              <IconBase name="clock" size={18} className="text-brand-500" />
              {t('shelf.history')}
            </h2>

            {history.length === 0 ? (
              <p className="surface-card rounded-xl border px-4 py-8 text-center text-sm text-muted">
                {t('shelf.historyEmpty')}
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((loan) => {
                  const copy = copyById(copies, loan.copyId)
                  const work = copy ? workById(works, copy.workId) : undefined
                  if (!copy || !work) return null
                  return <LoanRow key={loan.id} loan={loan} copy={copy} work={work} now={now} />
                })}
              </div>
            )}
          </section>
        </div>

        {/* ---- Multas ---- */}
        <aside className="space-y-4">
          <div className="surface-card rounded-2xl border p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-heading">
              <IconBase name="banknote" size={18} className="text-error-500" />
              {t('shelf.openFines')}
            </h2>

            <div className="mt-3 flex items-baseline justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-900/50">
              <span className="text-sm text-muted">{t('shelf.debt')}</span>
              <span
                className={`text-xl font-bold tabular-nums ${debt > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'}`}
              >
                {formatCurrency(debt, lang)}
              </span>
            </div>

            {myFines.length === 0 ? (
              <p className="mt-4 text-center text-sm text-muted">{t('shelf.finesEmpty')}</p>
            ) : (
              <div className="mt-4 space-y-4">
                {myFines.map(({ fine, breakdown, loan }) => {
                  const copy = copyById(copies, loan.copyId)
                  const work = copy ? workById(works, copy.workId) : undefined
                  return (
                    <div key={fine.id} className="rounded-xl border border-themed p-4">
                      <p className="truncate text-sm font-semibold text-heading">{work?.title ?? '—'}</p>
                      <p className="mb-3 mt-0.5 text-xs text-muted">
                        {t('due.dueAt')} {formatDate(loan.dueAt, lang)}
                      </p>
                      <FineMemo breakdown={breakdown} growing={loan.returnedAt === null} compact />
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <Link
            to="/como-funciona"
            className="surface-card flex items-center gap-3 rounded-2xl border p-4 transition hover:shadow-theme-md"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <IconBase name="help" size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-heading">{t('how.title')}</p>
              <p className="truncate text-xs text-muted">{t('how.subtitle')}</p>
            </div>
          </Link>
        </aside>
      </div>
    </div>
  )
}
