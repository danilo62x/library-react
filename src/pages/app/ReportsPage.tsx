import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import type { ReaderProfile } from '@/data/types'
import {
  averageDelay,
  circulationByMonth,
  circulationByProfile,
  circulationBySubject,
  idleWorks,
  lateDaysOf,
} from '@/data/query'
import { formatDate, formatNumber, formatPercent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import KpiCard from '@/components/lb/KpiCard'

const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']

export default function ReportsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const now = useNow()
  usePageTitle(t('reports.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const readers = useLibraryStore((s) => s.readers)
  const subjects = useLibraryStore((s) => s.subjects)

  const byMonth = useMemo(() => circulationByMonth(loans, 12, now), [loans, now])
  const bySubject = useMemo(
    () => circulationBySubject(loans, copies, works, subjects),
    [loans, copies, works, subjects]
  )
  const byProfile = useMemo(() => circulationByProfile(loans, readers), [loans, readers])
  const delay = useMemo(() => averageDelay(loans, now), [loans, now])
  const idle = useMemo(() => idleWorks(works, loans, copies, 90, now, 10), [works, loans, copies, now])

  const returned = loans.filter((l) => l.returnedAt !== null)
  const onTime = returned.filter((l) => lateDaysOf(l, now) === 0).length
  const onTimeRate = returned.length ? onTime / returned.length : 0

  const monthLabels = byMonth.map((point) =>
    new Intl.DateTimeFormat(lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
      month: 'short',
    }).format(new Date(point.label))
  )

  return (
    <div>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('reports.title') }]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('reports.totalLoans')}
          value={formatNumber(loans.length, lang)}
          icon="book-open"
          accent="brand"
        />
        <KpiCard
          label={t('reports.returnRate')}
          value={formatPercent(onTimeRate, lang)}
          icon="check-circle"
          accent="success"
        />
        <KpiCard
          label={t('reports.averageDelay')}
          value={t('common.daysCount', { count: delay })}
          icon="clock"
          accent="warning"
          hint={t('reports.averageDelayDesc')}
        />
        <KpiCard
          label={t('home.stats.copies')}
          value={formatNumber(copies.length, lang)}
          icon="layers"
          accent="info"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* ---- Por mês ---- */}
        <section className="surface-card rounded-2xl border p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-heading">{t('reports.byMonth')}</h2>
            <p className="mt-0.5 text-sm text-muted">{t('reports.byMonthDesc')}</p>
          </div>
          <ApexChart
            type="bar"
            height={280}
            series={[{ name: t('dashboard.loansSeries'), data: byMonth.map((p) => p.loans) }]}
            options={{
              xaxis: { categories: monthLabels },
              colors: ['#7a5af8'],
              plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
            }}
          />
        </section>

        {/* ---- Por perfil ---- */}
        <section className="surface-card rounded-2xl border p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-heading">{t('reports.byProfile')}</h2>
            <p className="mt-0.5 text-sm text-muted">{t('how.termsDesc')}</p>
          </div>
          <ApexChart
            type="donut"
            height={280}
            series={PROFILES.map((p) => byProfile[p])}
            options={{
              labels: PROFILES.map((p) => t(`profile.${p}`)),
              colors: ['#7a5af8', '#0ba5ec', '#98a2b3'],
              legend: { position: 'bottom' },
            }}
          />
        </section>
      </div>

      {/* ---- Por assunto ---- */}
      <section className="surface-card mt-6 rounded-2xl border p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-heading">{t('reports.bySubject')}</h2>
          <p className="mt-0.5 text-sm text-muted">{t('reports.bySubjectDesc')}</p>
        </div>
        <ApexChart
          type="bar"
          height={320}
          series={[{ name: t('dashboard.loansSeries'), data: bySubject.map((row) => row.count) }]}
          options={{
            xaxis: { categories: bySubject.map((row) => row.subject.name) },
            colors: bySubject.map((row) => row.subject.color),
            plotOptions: { bar: { horizontal: true, borderRadius: 4, distributed: true } },
            legend: { show: false },
          }}
        />
      </section>

      {/* ---- Acervo parado ---- */}
      <section className="surface-card mt-6 rounded-2xl border">
        <div className="border-b border-themed p-5">
          <h2 className="text-base font-semibold text-heading">{t('reports.idle')}</h2>
          <p className="mt-0.5 text-sm text-muted">{t('reports.idleDesc')}</p>
        </div>

        {idle.length === 0 ? (
          <EmptyState icon="check-circle" title={t('reports.idleEmpty')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">{t('common.work')}</th>
                  <th className="px-5 py-3 font-medium">{t('common.subject')}</th>
                  <th className="px-5 py-3 font-medium">{t('reports.idleColLast')}</th>
                  <th className="px-5 py-3 font-medium">{t('reports.idleColDays')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-themed">
                {idle.map((row) => {
                  const subject = subjects.find((s) => s.id === row.work.subjectIds[0])
                  return (
                    <tr key={row.work.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-5 py-3">
                        <Link
                          to={`/app/obra/${row.work.id}`}
                          className="block max-w-sm truncate font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {row.work.title}
                        </Link>
                        <span className="block max-w-sm truncate text-xs text-muted">
                          {row.work.authors.join(', ')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {subject && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                            style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
                          >
                            {subject.name}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-body">
                        {row.lastLoanAt ? formatDate(row.lastLoanAt, lang) : t('common.never')}
                      </td>
                      <td className="px-5 py-3 font-medium text-warning-700 tabular-nums dark:text-warning-500">
                        {t('common.daysCount', { count: row.idleDays })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
