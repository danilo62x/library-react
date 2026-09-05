import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { HoldStatus } from '@/data/types'
import { availabilityOf, holdExpired, refreshAllHolds, workById } from '@/data/query'
import PageHeader from '@/components/app/PageHeader'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import HoldQueue from '@/components/lb/HoldQueue'
import AvailabilityPill from '@/components/lb/AvailabilityPill'

const STATUSES: HoldStatus[] = ['fila', 'disponivel', 'retirada', 'expirada', 'cancelada']

export default function HoldsPage() {
  const { t } = useTranslation()
  const now = useNow()
  usePageTitle(t('holds.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const rules = useLibraryStore((s) => s.rules)
  const pickUpHold = useLibraryStore((s) => s.pickUpHold)
  const cancelHold = useLibraryStore((s) => s.cancelHold)
  const refreshHolds = useLibraryStore((s) => s.refreshHolds)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notify = useUiStore((s) => s.notify)

  const [term, setTerm] = useState('')
  const [status, setStatus] = useState('')

  const ready = holds.filter((h) => h.status === 'disponivel')
  const expiredNow = ready.filter((h) => holdExpired(h, now)).length

  // Uma fila por obra: agrupar aqui deixa a posição visível como o que ela é,
  // um índice na ordem de chegada, e não um número gravado na reserva.
  const groups = useMemo(() => {
    const byWork = new Map<number, typeof holds>()
    for (const hold of holds) {
      if (status && hold.status !== status) continue
      const work = workById(works, hold.workId)
      if (!work) continue
      if (term.trim() && !work.title.toLowerCase().includes(term.trim().toLowerCase())) continue
      byWork.set(hold.workId, [...(byWork.get(hold.workId) ?? []), hold])
    }

    return Array.from(byWork.entries())
      .map(([workId, list]) => ({ work: workById(works, workId)!, holds: list }))
      .sort((a, b) => {
        const openA = a.holds.filter((h) => h.status === 'fila' || h.status === 'disponivel').length
        const openB = b.holds.filter((h) => h.status === 'fila' || h.status === 'disponivel').length
        return openB - openA
      })
  }, [holds, works, term, status])

  function handleRefresh() {
    // O `now` da página entra como parâmetro: a mesma passada, repetida com a
    // mesma data, produz sempre a mesma fila.
    const preview = refreshAllHolds(holds, now, rules)
    refreshHolds(now)
    if (preview.expired.length || preview.promoted) notifySuccess(t('holds.refreshDone'))
    else notify(t('holds.refreshNothing'), 'info')
  }

  return (
    <div>
      <PageHeader
        title={t('holds.title')}
        subtitle={t('holds.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('holds.title') }]}
        action={
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="refresh-cw" size={17} />
            {t('holds.refresh')}
          </button>
        }
      />

      {ready.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500">
          <IconBase name="bookmark" size={18} />
          <span className="font-medium">{t('holds.readyBanner', { count: ready.length })}</span>
          {expiredNow > 0 && (
            <span className="rounded-full bg-warning-100 px-2.5 py-1 text-xs font-medium text-warning-700 dark:bg-warning-500/20 dark:text-warning-500">
              {t('holds.expiredToday')} · {expiredNow}
            </span>
          )}
        </div>
      )}

      <FilterBar search={term} onSearch={setTerm} searchPlaceholder={t('catalog.placeholder')}>
        <FilterSelect value={status} onChange={setStatus}>
          <option value="">{t('holds.anyStatus')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`holdStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {groups.length === 0 ? (
        <div className="surface-card rounded-2xl border">
          <EmptyState icon="bookmark" title={t('holds.empty')} description={t('holds.emptyDesc')} />
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map(({ work, holds: list }) => {
            const info = availabilityOf(copies, loans, work.id)
            return (
              <section key={work.id} className="surface-card rounded-2xl border">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-themed p-5">
                  <div className="min-w-0">
                    <Link
                      to={`/app/obra/${work.id}`}
                      className="truncate text-base font-semibold text-heading hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {t('holds.queueOf', { title: work.title })}
                    </Link>
                    <p className="truncate text-xs text-muted">{work.authors.join(', ')}</p>
                  </div>
                  <AvailabilityPill info={info} size="sm" />
                </div>

                <div className="px-5">
                  <HoldQueue
                    holds={list}
                    readers={readers}
                    now={now}
                    showClosed
                    actions={(hold) =>
                      hold.status === 'disponivel' || hold.status === 'fila' ? (
                        <div className="flex items-center gap-1">
                          {hold.status === 'disponivel' && (
                            <button
                              type="button"
                              onClick={() => {
                                pickUpHold(hold.id, now)
                                notifySuccess(t('holds.pickedUp'))
                              }}
                              className="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                              <IconBase name="check" size={14} />
                              {t('holds.pickUp')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              cancelHold(hold.id)
                              notifySuccess(t('holds.canceled'))
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                            title={t('holds.cancel')}
                          >
                            <IconBase name="x" size={16} />
                          </button>
                        </div>
                      ) : null
                    }
                  />
                </div>
              </section>
            )
          })}
        </div>
      )}

      <p className="mt-5 text-xs text-muted">{t('how.holdDesc', { days: rules.holdValidDays })}</p>
    </div>
  )
}
