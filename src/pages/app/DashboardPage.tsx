import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import {
  circulationByDay,
  collectionUsage,
  copyById,
  dashboardKpis,
  lateDaysOf,
  mostBorrowed,
  overdueLoans,
  readerById,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate, formatDayMonth, formatNumber, formatPercent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import KpiCard from '@/components/lb/KpiCard'
import DueBadge from '@/components/lb/DueBadge'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  // O "agora" da página inteira: um valor só, passado para todas as derivações.
  const now = useNow()
  usePageTitle(t('dashboard.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const fines = useLibraryStore((s) => s.fines)
  const rules = useLibraryStore((s) => s.rules)

  const kpis = useMemo(
    () => dashboardKpis(loans, copies, works, readers, fines, holds, rules, now),
    [loans, copies, works, readers, fines, holds, rules, now]
  )

  const series = useMemo(() => circulationByDay(loans, 14, now), [loans, now])
  const top = useMemo(() => mostBorrowed(works, loans, copies, 5), [works, loans, copies])
  const critical = useMemo(() => overdueLoans(loans, now).slice(0, 6), [loans, now])
  const usage = useMemo(() => collectionUsage(copies, loans), [copies, loans])

  const chartOptions = {
    chart: { stacked: false },
    xaxis: { categories: series.map((p) => formatDayMonth(p.date, lang)), axisBorder: { show: false } },
    yaxis: { labels: { formatter: (v: number) => String(Math.round(v)) } },
    colors: ['#7a5af8', '#12b76a'],
    stroke: { curve: 'smooth' as const, width: 2 },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.3, opacityTo: 0 } },
    legend: { position: 'top' as const, horizontalAlign: 'right' as const },
  }

  const chartSeries = [
    { name: t('dashboard.loansSeries'), data: series.map((p) => p.loans) },
    { name: t('dashboard.returnsSeries'), data: series.map((p) => p.returns) },
  ]

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={
          <Link
            to="/app/circulacao"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="barcode" size={17} />
            {t('dashboard.goCirculation')}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('dashboard.loansToday')}
          value={formatNumber(kpis.loansToday, lang)}
          icon="book-open"
          accent="brand"
          footer={`${t('dashboard.activeLoans')}: ${formatNumber(kpis.activeLoans, lang)}`}
        />
        <KpiCard
          label={t('dashboard.returnsToday')}
          value={formatNumber(kpis.returnsToday, lang)}
          icon="undo"
          accent="success"
          footer={`${t('dashboard.readyHolds')}: ${formatNumber(kpis.readyHolds, lang)}`}
        />
        <KpiCard
          label={t('dashboard.overdue')}
          value={formatNumber(kpis.overdue, lang)}
          icon="alert-circle"
          accent="error"
          footer={`${t('dashboard.usage')}: ${formatPercent(usage, lang)}`}
        />
        <KpiCard
          label={t('dashboard.openFines')}
          value={formatCurrency(kpis.openFines, lang)}
          icon="banknote"
          accent="warning"
          footer={t('fines.memoDesc')}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* ---- Circulação por dia ---- */}
        <section className="surface-card rounded-2xl border p-5 xl:col-span-2">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.circulation')}</h2>
            <p className="mt-0.5 text-sm text-muted">{t('dashboard.circulationDesc')}</p>
          </div>
          <ApexChart type="area" series={chartSeries} options={chartOptions} height={300} />
        </section>

        {/* ---- Mais emprestadas ---- */}
        <section className="surface-card rounded-2xl border p-5">
          <h2 className="mb-4 text-base font-semibold text-heading">{t('dashboard.topWorks')}</h2>
          <ul className="space-y-3">
            {top.map(({ work, count }, i) => (
              <li key={work.id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/app/obra/${work.id}`}
                    className="block truncate text-sm font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                  >
                    {work.title}
                  </Link>
                  <p className="truncate text-xs text-muted">{work.authors.join(', ')}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-heading tabular-nums">
                  {formatNumber(count, lang)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ---- Atrasos críticos ---- */}
      <section className="surface-card mt-6 rounded-2xl border">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-themed p-5">
          <div>
            <h2 className="text-base font-semibold text-heading">{t('dashboard.criticalOverdue')}</h2>
            <p className="mt-0.5 text-sm text-muted">{t('dashboard.criticalDesc')}</p>
          </div>
          <Link
            to="/app/multas"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            {t('appNav.fines')}
            <IconBase name="arrow-right" size={16} />
          </Link>
        </div>

        {critical.length === 0 ? (
          <EmptyState icon="check-circle" title={t('dashboard.noOverdue')} />
        ) : (
          <ul className="divide-y divide-themed">
            {critical.map((loan) => {
              const copy = copyById(copies, loan.copyId)
              const work = copy ? workById(works, copy.workId) : undefined
              const reader = readerById(readers, loan.readerId)
              if (!copy || !work || !reader) return null
              return (
                <li key={loan.id} className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                  <Avatar src={reader.avatar} name={reader.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-heading">{work.title}</p>
                    <p className="truncate text-xs text-muted">
                      {reader.name} · <span className="font-mono">{copy.tombo}</span> · {t('due.dueAt')}{' '}
                      {formatDate(loan.dueAt, lang)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-error-600 tabular-nums dark:text-error-500">
                    {t('due.late', { count: lateDaysOf(loan, now) })}
                  </span>
                  <DueBadge loan={loan} now={now} size="sm" />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
