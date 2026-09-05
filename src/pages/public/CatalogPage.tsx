import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { EMPTY_FILTERS, filterWorks, subjectBySlug, type CatalogSort } from '@/data/query'
import IconBase from '@/components/ui/IconBase'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import Pagination from '@/components/ui/Pagination'
import EmptyState from '@/components/ui/EmptyState'
import WorkCard from '@/components/lb/WorkCard'

const PAGE_SIZE = 12

const YEAR_RANGES = [
  { value: '2020-2026', label: '2020 — 2026' },
  { value: '2013-2019', label: '2013 — 2019' },
  { value: '2005-2012', label: '2005 — 2012' },
]

const SORTS: CatalogSort[] = ['recent', 'title', 'author', 'year', 'popular']

export default function CatalogPage() {
  const { t } = useTranslation()
  usePageTitle(t('catalog.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const subjects = useLibraryStore((s) => s.subjects)

  const view = useUiStore((s) => s.catalogView)
  const setView = useUiStore((s) => s.setCatalogView)

  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [page, setPage] = useState(1)

  // A URL manda: /acervo?q=...&assunto=...&ordem=...
  useEffect(() => {
    const subject = params.get('assunto')
    setFilters((prev) => ({
      ...prev,
      term: params.get('q') ?? '',
      subjectId: subject ? (subjectBySlug(subjects, subject)?.id ?? null) : null,
      sort: (params.get('ordem') as CatalogSort) ?? prev.sort,
    }))
    setPage(1)
  }, [params, subjects])

  const languages = useMemo(() => Array.from(new Set(works.map((w) => w.language))).sort(), [works])

  const results = useMemo(() => filterWorks(works, copies, loans, filters), [works, copies, loans, filters])

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const pageItems = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const update = (patch: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
    setPage(1)
  }

  const clear = () => {
    setFilters({ ...EMPTY_FILTERS })
    setParams({})
    setPage(1)
  }

  const hasFilters =
    filters.term || filters.subjectId || filters.language || filters.year || filters.onlyAvailable

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-heading sm:text-title-sm">{t('catalog.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('catalog.subtitle')}</p>
      </header>

      <FilterBar
        search={filters.term}
        onSearch={(value) => update({ term: value })}
        searchPlaceholder={t('catalog.placeholder')}
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-themed">
              {(['grid', 'list'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  aria-label={t(`common.${mode}`)}
                  className={`flex h-9 w-9 items-center justify-center transition ${
                    view === mode ? 'bg-brand-500 text-white' : 'text-muted hover:text-heading'
                  }`}
                >
                  <IconBase name={mode === 'grid' ? 'grid' : 'list'} size={16} />
                </button>
              ))}
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clear}
                className="h-9 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {t('common.clearFilters')}
              </button>
            )}
          </div>
        }
      >
        <FilterSelect
          value={filters.subjectId ? String(filters.subjectId) : ''}
          onChange={(value) => update({ subjectId: value ? Number(value) : null })}
        >
          <option value="">{t('catalog.anySubject')}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect value={filters.language} onChange={(value) => update({ language: value })}>
          <option value="">{t('catalog.anyLanguage')}</option>
          {languages.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect value={filters.year} onChange={(value) => update({ year: value })}>
          <option value="">{t('catalog.anyYear')}</option>
          {YEAR_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          value={filters.sort}
          onChange={(value) => update({ sort: value as CatalogSort })}
          label={t('common.sortBy')}
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {t(`catalog.sort.${sort}`)}
            </option>
          ))}
        </FilterSelect>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
          <input
            type="checkbox"
            checked={filters.onlyAvailable}
            onChange={(e) => update({ onlyAvailable: e.target.checked })}
            className="h-4 w-4 rounded border-themed accent-brand-500"
          />
          {t('catalog.onlyAvailable')}
        </label>
      </FilterBar>

      <p className="mb-4 text-sm text-muted">{t('catalog.found', { count: results.length })}</p>

      {pageItems.length === 0 ? (
        <EmptyState
          icon="book"
          title={t('catalog.empty')}
          description={t('catalog.emptyDesc')}
          action={
            <button
              type="button"
              onClick={clear}
              className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.clearFilters')}
            </button>
          }
        />
      ) : (
        <>
          <div
            className={
              view === 'grid'
                ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
                : 'grid gap-3'
            }
          >
            {pageItems.map((work) => (
              <WorkCard
                key={work.id}
                work={work}
                copies={copies}
                loans={loans}
                subjects={subjects}
                view={view}
              />
            ))}
          </div>

          <div className="mt-10">
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  )
}
