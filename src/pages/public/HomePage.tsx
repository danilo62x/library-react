import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { lbImage } from '@/data/mock'
import { activeLoans, mostBorrowed, newArrivals, worksOfSubject } from '@/data/query'
import { formatNumber } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import WorkCard from '@/components/lb/WorkCard'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const navigate = useNavigate()
  usePageTitle()
  useNow()

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const readers = useLibraryStore((s) => s.readers)
  const subjects = useLibraryStore((s) => s.subjects)
  const branches = useLibraryStore((s) => s.branches)

  const [term, setTerm] = useState('')

  const arrivals = useMemo(() => newArrivals(works, 6), [works])
  const popular = useMemo(() => mostBorrowed(works, loans, copies, 6), [works, loans, copies])
  const out = useMemo(() => activeLoans(loans).length, [loans])

  const stats = [
    { icon: 'book', label: t('home.stats.works'), value: formatNumber(works.length, lang) },
    { icon: 'layers', label: t('home.stats.copies'), value: formatNumber(copies.length, lang) },
    {
      icon: 'users',
      label: t('home.stats.readers'),
      value: formatNumber(readers.filter((r) => r.active).length, lang),
    },
    { icon: 'clock', label: t('home.stats.loans'), value: formatNumber(out, lang) },
  ]

  function submitSearch(e: FormEvent) {
    e.preventDefault()
    navigate(term.trim() ? `/acervo?q=${encodeURIComponent(term.trim())}` : '/acervo')
  }

  return (
    <div>
      {/* ---- Busca em destaque ---- */}
      <section className="relative isolate overflow-hidden border-b border-themed">
        <div className="absolute inset-0">
          <img src={lbImage('hero-biblioteca', 1600, 900)} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur">
              <IconBase name="library" size={13} />
              {t('home.hero.eyebrow')}
            </p>
            <h1 className="mt-5 text-3xl font-bold text-white sm:text-title-md lg:text-title-lg">
              {t('home.hero.title')}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/80">{t('home.hero.subtitle')}</p>

            <form onSubmit={submitSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <IconBase name="search" size={20} />
                </span>
                <input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder={t('home.hero.placeholder')}
                  aria-label={t('common.search')}
                  className="focus-ring h-13 w-full rounded-xl border border-white/20 bg-white/95 py-3.5 pl-12 pr-4 text-sm text-gray-900 placeholder:text-gray-500 dark:bg-gray-dark/95 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="search" size={17} />
                {t('home.hero.cta')}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
              <Link to="/acervo" className="inline-flex items-center gap-1.5 hover:text-white">
                <IconBase name="filter" size={15} />
                {t('home.hero.advanced')}
              </Link>
              <Link to="/como-funciona" className="inline-flex items-center gap-1.5 hover:text-white">
                <IconBase name="help" size={15} />
                {t('home.hero.secondary')}
              </Link>
            </div>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <dt className="flex items-center gap-2 text-xs text-white/70">
                  <IconBase name={stat.icon} size={15} />
                  {stat.label}
                </dt>
                <dd className="mt-2 text-2xl font-bold text-white">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---- Novidades ---- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-heading sm:text-title-sm">{t('home.newArrivals')}</h2>
            <p className="mt-1 text-sm text-muted">{t('home.newArrivalsDesc')}</p>
          </div>
          <Link
            to="/acervo?ordem=recent"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            {t('common.viewAll')}
            <IconBase name="arrow-right" size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {arrivals.map((work) => (
            <WorkCard key={work.id} work={work} copies={copies} loans={loans} subjects={subjects} />
          ))}
        </div>
      </section>

      {/* ---- Mais emprestados ---- */}
      <section className="border-y border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-heading sm:text-title-sm">{t('home.mostBorrowed')}</h2>
              <p className="mt-1 text-sm text-muted">{t('home.mostBorrowedDesc')}</p>
            </div>
            <Link
              to="/acervo?ordem=popular"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              {t('common.viewAll')}
              <IconBase name="arrow-right" size={16} />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {popular.map(({ work, count }) => (
              <WorkCard
                key={work.id}
                work={work}
                copies={copies}
                loans={loans}
                subjects={subjects}
                view="list"
                footer={t('home.borrowedTimes', { count })}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ---- Coleções ---- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-heading sm:text-title-sm">{t('home.subjects')}</h2>
          <p className="mt-1 text-sm text-muted">{t('home.subjectsDesc')}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {subjects.map((subject) => {
            const count = worksOfSubject(works, subject.id).length
            return (
              <Link
                key={subject.id}
                to={`/acervo?assunto=${subject.slug}`}
                className="surface-card group flex items-center gap-3 rounded-xl border p-4 transition hover:shadow-theme-md"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
                >
                  <IconBase name={subject.icon} size={20} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400">
                    {subject.name}
                  </p>
                  <p className="text-xs text-muted">{t('common.worksCount', { count })}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ---- Horário e unidades ---- */}
      <section className="border-t border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-heading sm:text-title-sm">{t('home.hours')}</h2>
            <p className="mt-1 text-sm text-muted">{t('home.hoursDesc')}</p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {branches.map((branch) => (
              <article key={branch.id} className="surface-card overflow-hidden rounded-2xl border">
                <img
                  src={lbImage(branch.coverSeed, 640, 320)}
                  alt=""
                  loading="lazy"
                  className="h-36 w-full object-cover"
                />
                <div className="p-5">
                  <h3 className="text-base font-semibold text-heading">{branch.name}</h3>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                    <IconBase name="map-pin" size={15} className="mt-0.5" />
                    {branch.address}
                  </p>
                  <dl className="mt-4 space-y-2 border-t border-themed pt-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">{t('home.weekdays')}</dt>
                      <dd className="font-medium text-heading">{branch.weekdays}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">{t('home.saturday')}</dt>
                      <dd className="font-medium text-heading">{branch.saturday}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">
                        <IconBase name="phone" size={14} className="inline" />
                      </dt>
                      <dd className="font-medium text-heading">{branch.phone}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
