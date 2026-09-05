import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Copy, FineBreakdown, Loan, Reader } from '@/data/types'
import {
  activeLoanOfCopy,
  activeLoans,
  activeLoansOfReader,
  canRenew,
  copyById,
  dueDateFor,
  fineFor,
  readerById,
  waitingCount,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import EmptyState from '@/components/ui/EmptyState'
import CirculationScanner from '@/components/lb/CirculationScanner'
import ReaderPicker from '@/components/lb/ReaderPicker'
import StatusPill from '@/components/lb/StatusPill'
import DueBadge from '@/components/lb/DueBadge'
import FineMemo from '@/components/lb/FineMemo'
import CopyRow from '@/components/lb/CopyRow'

/** Caixa de aviso reaproveitada pelas três abas. */
function Notice({
  tone,
  icon,
  title,
  children,
}: {
  tone: 'success' | 'error' | 'warning' | 'info'
  icon: string
  title: string
  children?: ReactNode
}) {
  const TONE = {
    success: 'border-success-200 bg-success-50 text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500',
    error: 'border-error-200 bg-error-50 text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-500',
    warning: 'border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-500',
    info: 'border-blue-light-200 bg-blue-light-50 text-blue-light-700 dark:border-blue-light-500/30 dark:bg-blue-light-500/10 dark:text-blue-light-500',
  }
  return (
    <div className={`rounded-xl border p-4 ${TONE[tone]}`}>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <IconBase name={icon} size={17} />
        {title}
      </p>
      {children && <div className="mt-2 text-sm">{children}</div>}
    </div>
  )
}

export default function CirculationPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  // Um "agora" por render, compartilhado por prazo, multa e fila.
  const now = useNow()
  usePageTitle(t('circulation.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const rules = useLibraryStore((s) => s.rules)
  const lend = useLibraryStore((s) => s.lend)
  const returnCopy = useLibraryStore((s) => s.returnCopy)
  const renew = useLibraryStore((s) => s.renew)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const [tab, setTab] = useState(0)

  // ---- Emprestar -------------------------------------------------------
  const [reader, setReader] = useState<Reader | null>(null)
  const [lendCopy, setLendCopy] = useState<Copy | null>(null)
  const [lendResult, setLendResult] = useState<{ ok: boolean; message: string; sunday?: boolean } | null>(null)

  const freeCopies = useMemo(() => {
    const busy = new Set(activeLoans(loans).map((l) => l.copyId))
    return copies.filter((c) => c.state === 'acervo' && !busy.has(c.id))
  }, [copies, loans])

  // Prévia da regra de prazo, antes de confirmar: é o que a tela mostra.
  const preview = reader ? dueDateFor(reader.profile, now, rules) : null
  const inHand = reader ? activeLoansOfReader(loans, reader.id).length : 0

  function confirmLend() {
    if (!reader || !lendCopy) return
    const result = lend(lendCopy.id, reader.id, now, 'Balcão')

    if (!result.ok) {
      const message =
        result.reason === 'limite-itens'
          ? t('circulation.lendRefusedLimit', { inHand: result.inHand, max: result.maxItems })
          : result.reason === 'suspenso'
            ? t('circulation.lendRefusedSuspended')
            : result.reason === 'exemplar-ocupado'
              ? t('circulation.lendRefusedBusy')
              : result.reason === 'reservado'
                ? t('circulation.lendRefusedHold', { name: result.holderName })
                : t('circulation.lendRefusedNoCopy')
      setLendResult({ ok: false, message })
      notifyError(message)
      return
    }

    const message = t('circulation.lendDone', { date: formatDate(result.applied!.dueAt, lang) })
    setLendResult({ ok: true, message, sunday: result.applied!.skippedSunday })
    notifySuccess(message)
    setLendCopy(null)
  }

  // ---- Devolver --------------------------------------------------------
  const [returnLoan, setReturnLoan] = useState<{ loan: Loan; copy: Copy } | null>(null)
  const [returnError, setReturnError] = useState('')
  const [returnDone, setReturnDone] = useState<{
    fine: FineBreakdown
    promotedName: string | null
    expired: number
    title: string
  } | null>(null)

  const outCopies = useMemo(() => {
    const busy = new Set(activeLoans(loans).map((l) => l.copyId))
    return copies.filter((c) => busy.has(c.id))
  }, [copies, loans])

  function pickReturn(copy: Copy) {
    setReturnDone(null)
    const loan = activeLoanOfCopy(loans, copy.id)
    if (!loan) {
      setReturnError(t('circulation.returnNoLoan', { tombo: copy.tombo }))
      setReturnLoan(null)
      return
    }
    setReturnError('')
    setReturnLoan({ loan, copy })
  }

  function confirmReturn() {
    if (!returnLoan) return
    const result = returnCopy(returnLoan.loan.id, now)
    if (!result.ok || !result.fine) return

    const work = workById(works, returnLoan.copy.workId)
    const promoted = result.promoted ? readerById(readers, result.promoted.readerId) : null

    setReturnDone({
      fine: result.fine,
      promotedName: promoted?.name ?? null,
      expired: result.expired?.length ?? 0,
      title: work?.title ?? '',
    })
    setReturnLoan(null)
    notifySuccess(t('circulation.returnDone'))
  }

  // ---- Renovar ---------------------------------------------------------
  const [renewLoanId, setRenewLoanId] = useState<number | null>(null)
  const [renewResult, setRenewResult] = useState<{ ok: boolean; message: string } | null>(null)

  const openLoans = useMemo(
    () =>
      activeLoans(loans)
        .slice()
        .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
        .slice(0, 40),
    [loans]
  )

  const renewCheck = renewLoanId
    ? canRenew(loans, holds, copies, readers, rules, renewLoanId, now)
    : null

  function confirmRenew() {
    if (!renewLoanId) return
    const result = renew(renewLoanId, now)
    if (result.ok && result.dueAt) {
      const message = t('circulation.renewDone', { date: formatDate(result.dueAt, lang) })
      setRenewResult({ ok: true, message })
      notifySuccess(message)
      return
    }
    const message =
      result.reason === 'fila'
        ? t('circulation.renewRefusedQueue', { count: result.waiting ?? 0 })
        : result.reason === 'limite'
          ? t('circulation.renewRefusedLimit', { used: result.used, max: result.max })
          : t('circulation.renewRefusedLate', { days: result.lateDays ?? 0 })
    setRenewResult({ ok: false, message })
    notifyError(message)
  }

  // ---- Abas ------------------------------------------------------------

  const lendTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-semibold text-heading">{t('circulation.pickReader')}</p>
          <ReaderPicker
            readers={readers}
            loans={loans}
            rules={rules}
            value={reader}
            onChange={(value) => {
              setReader(value)
              setLendResult(null)
            }}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-heading">{t('circulation.pickCopy')}</p>
          <CirculationScanner
            copies={copies}
            suggestFrom={freeCopies}
            onRead={(copy) => {
              setLendCopy(copy)
              setLendResult(null)
            }}
          />
        </div>

        {lendCopy && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-muted">{t('circulation.selectedCopy')}</p>
            <CopyRow copy={lendCopy} loans={loans} readers={readers} />
            <p className="mt-2 text-sm text-muted">{workById(works, lendCopy.workId)?.title}</p>
          </div>
        )}

        <button
          type="button"
          onClick={confirmLend}
          disabled={!reader || !lendCopy}
          className="focus-ring flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IconBase name="check" size={17} />
          {t('circulation.confirmLend')}
        </button>
      </div>

      <div className="space-y-4">
        {/* A regra de prazo aparece ANTES de confirmar: o balcão vê qual perfil
            mandou no vencimento, não só a data resultante. */}
        {reader && preview && (
          <div className="surface-card rounded-xl border p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-heading">
              <IconBase name="calendar" size={16} className="text-brand-500" />
              {t('circulation.ruleApplied')}
            </p>
            <p className="mt-2 text-sm text-body">
              {t('circulation.ruleAppliedDesc', {
                profile: t(`profile.${reader.profile}`),
                days: preview.days,
                date: formatDate(preview.dueAt, lang),
              })}
            </p>
            {preview.skippedSunday && (
              <p className="mt-2 flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700 dark:bg-warning-500/10 dark:text-warning-500">
                <IconBase name="info" size={14} className="mt-0.5" />
                {t('circulation.ruleSunday')}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-themed pt-3 text-sm">
              <StatusPill kind="profile" value={reader.profile} size="sm" />
              <span className="text-muted">
                {t('circulation.inHand', { items: inHand, max: preview.maxItems })}
              </span>
            </div>
          </div>
        )}

        {lendResult && (
          <Notice
            tone={lendResult.ok ? 'success' : 'error'}
            icon={lendResult.ok ? 'check-circle' : 'alert-circle'}
            title={lendResult.message}
          >
            {lendResult.ok && lendResult.sunday && <p>{t('circulation.ruleSunday')}</p>}
          </Notice>
        )}
      </div>
    </div>
  )

  const returnTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <p className="mb-1 text-sm font-semibold text-heading">{t('circulation.returnTitle')}</p>
          <p className="mb-3 text-sm text-muted">{t('circulation.returnDesc')}</p>
          <CirculationScanner copies={copies} suggestFrom={outCopies} onRead={pickReturn} />
        </div>

        {returnError && <Notice tone="error" icon="alert-circle" title={returnError} />}

        {returnLoan && (
          <div className="surface-card rounded-xl border p-5">
            {(() => {
              const work = workById(works, returnLoan.copy.workId)
              const holder = readerById(readers, returnLoan.loan.readerId)
              const preview = fineFor(loans, copies, works, readers, rules, returnLoan.loan.id, now)
              return (
                <>
                  <p className="text-sm font-semibold text-heading">{work?.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span className="font-mono">{returnLoan.copy.tombo}</span>
                    <span>·</span>
                    <span>{holder?.name}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <DueBadge loan={returnLoan.loan} now={now} size="sm" />
                    <span className="text-xs text-muted">
                      {t('due.dueAt')} {formatDate(returnLoan.loan.dueAt, lang)}
                    </span>
                  </div>

                  {preview.lateDays > 0 && (
                    <div className="mt-4">
                      <FineMemo breakdown={preview} growing compact />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={confirmReturn}
                    className="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    <IconBase name="undo" size={17} />
                    {t('circulation.returnConfirm')}
                  </button>
                </>
              )
            })()}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {returnDone && (
          <>
            <Notice tone="success" icon="check-circle" title={t('circulation.returnDone')}>
              <p>{returnDone.title}</p>
            </Notice>

            {returnDone.fine.lateDays > 0 ? (
              <div>
                <FineMemo breakdown={returnDone.fine} />
                <p className="mt-2 text-sm text-error-600 dark:text-error-500">
                  {t('circulation.returnFine', { amount: formatCurrency(returnDone.fine.amount, lang) })}
                </p>
              </div>
            ) : (
              <Notice tone="info" icon="check" title={t('circulation.returnNoFine')} />
            )}

            {/* A devolução move a fila: quem estava esperando é chamado, quem
                perdeu o prazo cede a vez. */}
            {returnDone.promotedName && (
              <Notice
                tone="success"
                icon="bookmark"
                title={t('circulation.returnPromoted', { name: returnDone.promotedName })}
              />
            )}
            {returnDone.expired > 0 && (
              <Notice
                tone="warning"
                icon="clock"
                title={t('circulation.returnExpired', { count: returnDone.expired })}
              />
            )}
          </>
        )}
      </div>
    </div>
  )

  const renewTab = (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <p className="mb-1 text-sm font-semibold text-heading">{t('circulation.renewTitle')}</p>
        <p className="mb-3 text-sm text-muted">{t('circulation.renewDesc')}</p>

        {openLoans.length === 0 ? (
          <EmptyState icon="book" title={t('circulation.noActiveLoans')} />
        ) : (
          <ul className="max-h-125 divide-y divide-themed overflow-y-auto rounded-xl border border-themed">
            {openLoans.map((loan) => {
              const copy = copyById(copies, loan.copyId)
              const work = copy ? workById(works, copy.workId) : undefined
              const holder = readerById(readers, loan.readerId)
              if (!copy || !work || !holder) return null
              const waiting = waitingCount(holds, work.id)
              const selected = renewLoanId === loan.id

              return (
                <li key={loan.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setRenewLoanId(loan.id)
                      setRenewResult(null)
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                      selected ? 'bg-brand-25 dark:bg-brand-500/10' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Avatar src={holder.avatar} name={holder.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-heading">{work.title}</p>
                      <p className="truncate text-xs text-muted">
                        {holder.name} · <span className="font-mono">{copy.tombo}</span>
                      </p>
                    </div>
                    {waiting > 0 && (
                      <span className="shrink-0 rounded-full bg-warning-50 px-2 py-0.5 text-[11px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
                        {t('work.waiting', { count: waiting })}
                      </span>
                    )}
                    <DueBadge loan={loan} now={now} size="sm" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="space-y-4">
        {renewCheck && renewLoanId && (
          <div className="surface-card rounded-xl border p-5">
            {(() => {
              const loan = loans.find((l) => l.id === renewLoanId)
              const copy = loan ? copyById(copies, loan.copyId) : undefined
              const work = copy ? workById(works, copy.workId) : undefined
              const holder = loan ? readerById(readers, loan.readerId) : undefined
              if (!loan || !work || !holder) return null

              return (
                <>
                  <p className="text-sm font-semibold text-heading">{work.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{t('circulation.loanOf', { name: holder.name })}</p>

                  <div className="mt-4">
                    {renewCheck.ok ? (
                      <Notice
                        tone="success"
                        icon="check-circle"
                        title={t('circulation.renewAllowed', { used: renewCheck.used, max: renewCheck.max })}
                      >
                        <p>
                          {t('due.dueAt')}: {formatDate(renewCheck.nextDueAt!, lang)}
                        </p>
                      </Notice>
                    ) : (
                      <Notice tone="error" icon="alert-circle" title={t('circulation.renewRefused')}>
                        <p>
                          {renewCheck.reason === 'fila'
                            ? t('circulation.renewRefusedQueue', { count: renewCheck.waiting ?? 0 })
                            : renewCheck.reason === 'limite'
                              ? t('circulation.renewRefusedLimit', {
                                  used: renewCheck.used,
                                  max: renewCheck.max,
                                })
                              : t('circulation.renewRefusedLate', { days: renewCheck.lateDays ?? 0 })}
                        </p>
                      </Notice>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={confirmRenew}
                    disabled={!renewCheck.ok}
                    className="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <IconBase name="undo" size={17} />
                    {t('circulation.renewConfirm')}
                  </button>
                </>
              )
            })()}
          </div>
        )}

        {renewResult && (
          <Notice
            tone={renewResult.ok ? 'success' : 'error'}
            icon={renewResult.ok ? 'check-circle' : 'alert-circle'}
            title={renewResult.message}
          />
        )}
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={t('circulation.title')}
        subtitle={t('circulation.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('circulation.title') }]}
      />

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={(index) => {
            setTab(index)
            setLendResult(null)
            setReturnError('')
            setRenewResult(null)
          }}
          tabs={[
            { label: t('circulation.tabLend'), icon: 'book-open', content: lendTab },
            { label: t('circulation.tabReturn'), icon: 'undo', content: returnTab },
            { label: t('circulation.tabRenew'), icon: 'refresh-cw', content: renewTab },
          ]}
        />
      </div>

      {/* A contagem sai da mesma derivação que a ficha pública usa. */}
      <p className="mt-4 text-xs text-muted">
        {t('common.availableCount', { count: freeCopies.length })} · {t('availability.derived')}
      </p>
    </div>
  )
}
