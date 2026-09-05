import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { FineStatus } from '@/data/types'
import { fineRows, openFineTotal } from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import Drawer from '@/components/ui/Drawer'
import ModalBase from '@/components/ui/ModalBase'
import EmptyState from '@/components/ui/EmptyState'
import FineMemo from '@/components/lb/FineMemo'
import StatusPill from '@/components/lb/StatusPill'

const TAB_STATUS: FineStatus[] = ['aberta', 'paga', 'isenta']

export default function FinesPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  // O valor da multa depende da data consultada: um "agora" só para a tela toda.
  const now = useNow()
  usePageTitle(t('fines.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const readers = useLibraryStore((s) => s.readers)
  const fines = useLibraryStore((s) => s.fines)
  const rules = useLibraryStore((s) => s.rules)
  const settleFine = useLibraryStore((s) => s.settleFine)

  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const [tab, setTab] = useState(0)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [waiveId, setWaiveId] = useState<number | null>(null)
  const [reason, setReason] = useState('')

  const rows = useMemo(
    () => fineRows(fines, loans, copies, works, readers, rules, now),
    [fines, loans, copies, works, readers, rules, now]
  )

  const total = useMemo(
    () => openFineTotal(fines, loans, copies, works, readers, rules, now),
    [fines, loans, copies, works, readers, rules, now]
  )

  const detail = detailId !== null ? rows.find((r) => r.fine.id === detailId) : undefined

  function table(status: FineStatus) {
    const list = rows.filter((row) => row.fine.status === status)
    if (!list.length) return <EmptyState icon="banknote" title={t('fines.empty')} />

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-3 pr-4 font-medium">{t('fines.colReader')}</th>
              <th className="py-3 pr-4 font-medium">{t('fines.colWork')}</th>
              <th className="py-3 pr-4 font-medium">{t('due.dueAt')}</th>
              <th className="py-3 pr-4 font-medium">{t('fines.colLate')}</th>
              <th className="py-3 pr-4 font-medium">{t('fines.colAmount')}</th>
              <th className="py-3 pr-4 font-medium">{t('fines.colStatus')}</th>
              <th className="py-3 text-right font-medium">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-themed">
            {list.slice(0, 40).map((row) => (
              <tr key={row.fine.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <td className="py-3 pr-4">
                  <button
                    type="button"
                    onClick={() => setDetailId(row.fine.id)}
                    className="flex items-center gap-3 text-left"
                  >
                    <Avatar src={row.reader.avatar} name={row.reader.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-heading">{row.reader.name}</span>
                      <span className="block truncate text-xs text-muted">{t(`profile.${row.reader.profile}`)}</span>
                    </span>
                  </button>
                </td>
                <td className="py-3 pr-4">
                  <span className="block max-w-xs truncate text-body">{row.work.title}</span>
                  <span className="block font-mono text-[11px] text-muted">{row.copy.tombo}</span>
                </td>
                <td className="py-3 pr-4 text-body">{formatDate(row.loan.dueAt, lang)}</td>
                <td className="py-3 pr-4 text-body tabular-nums">
                  {t('common.daysCount', { count: row.breakdown.lateDays })}
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`font-semibold tabular-nums ${
                      row.breakdown.amount > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'
                    }`}
                  >
                    {formatCurrency(row.breakdown.amount, lang)}
                  </span>
                  {row.breakdown.capApplied && (
                    <span className="ml-1.5 rounded-full bg-warning-50 px-1.5 py-0.5 text-[10px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
                      {t('fines.memo.cap')}
                    </span>
                  )}
                </td>
                <td className="py-3 pr-4">
                  <StatusPill kind="fine" value={row.fine.status} size="sm" />
                </td>
                <td className="py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailId(row.fine.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                      title={t('fines.memoTitle')}
                    >
                      <IconBase name="calculator" size={16} />
                    </button>
                    {row.fine.status === 'aberta' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            settleFine(row.fine.id, 'paga', now)
                            notifySuccess(t('fines.settled'))
                          }}
                          className="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <IconBase name="check" size={14} />
                          {t('fines.settle')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWaiveId(row.fine.id)
                            setReason('')
                          }}
                          className="flex h-8 items-center rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          {t('fines.waive')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          settleFine(row.fine.id, 'aberta', now)
                          notifySuccess(t('fines.reopened'))
                        }}
                        className="flex h-8 items-center rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {t('fines.reopen')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={t('fines.title')}
        subtitle={t('fines.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('fines.title') }]}
        action={
          <div className="rounded-xl border border-themed px-4 py-2 text-right">
            <p className="text-xs text-muted">{t('fines.total')}</p>
            <p className="text-lg font-bold text-error-600 tabular-nums dark:text-error-500">
              {formatCurrency(total, lang)}
            </p>
          </div>
        }
      />

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={TAB_STATUS.map((status, i) => ({
            label: `${t(['fines.tabOpen', 'fines.tabPaid', 'fines.tabWaived'][i])} (${rows.filter((r) => r.fine.status === status).length})`,
            icon: ['banknote', 'check-circle', 'shield-check'][i],
            content: table(status),
          }))}
        />
      </div>

      {/* ---- Memória do cálculo ---- */}
      <Drawer
        open={detail !== undefined}
        onClose={() => setDetailId(null)}
        title={t('fines.memoTitle')}
        subtitle={detail?.work.title}
      >
        {detail && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar src={detail.reader.avatar} name={detail.reader.name} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-heading">{detail.reader.name}</p>
                <p className="truncate text-xs text-muted">
                  <span className="font-mono">{detail.copy.tombo}</span> · {t('due.dueAt')}{' '}
                  {formatDate(detail.loan.dueAt, lang)}
                </p>
              </div>
              <StatusPill kind="fine" value={detail.fine.status} size="sm" />
            </div>

            <FineMemo breakdown={detail.breakdown} growing={detail.loan.returnedAt === null} />

            {detail.fine.waivedReason && (
              <div className="rounded-xl border border-themed p-4">
                <p className="text-xs uppercase tracking-wide text-muted">{t('fines.waiveReason')}</p>
                <p className="mt-1 text-sm text-body">{detail.fine.waivedReason}</p>
              </div>
            )}

            {detail.fine.settledAt && (
              <p className="text-xs text-muted">
                {t('fineStatus.paga')} · {formatDate(detail.fine.settledAt, lang)}
              </p>
            )}
          </div>
        )}
      </Drawer>

      {/* ---- Isenção ---- */}
      <ModalBase
        open={waiveId !== null}
        onClose={() => setWaiveId(null)}
        title={t('fines.waive')}
        subtitle={t('fines.waiveReasonHint')}
      >
        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label htmlFor="reason" className="block text-sm font-medium text-heading">
              {t('fines.waiveReason')}
            </label>
            <textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-themed pt-4">
            <button
              type="button"
              onClick={() => setWaiveId(null)}
              className="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (waiveId === null) return
                settleFine(waiveId, 'isenta', now, reason)
                setWaiveId(null)
                notifySuccess(t('fines.waived'))
              }}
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
