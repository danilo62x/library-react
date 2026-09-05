import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Copy, Loan, Subject, Work } from '@/data/types'
import { availabilityOf, subjectById } from '@/data/query'
import WorkCover from './WorkCover'
import AvailabilityPill from './AvailabilityPill'

interface Props {
  work: Work
  copies: Copy[]
  loans: Loan[]
  subjects: Subject[]
  view?: 'grid' | 'list'
  /** Rodapé opcional — a home usa para "N empréstimos". */
  footer?: string
}

/**
 * Card da obra na vitrine e na busca.
 *
 * A disponibilidade vem de `availabilityOf`, calculada aqui a partir de
 * `copies` e `loans` — o card não recebe nem guarda um "disponível".
 */
export default function WorkCard({ work, copies, loans, subjects, view = 'grid', footer }: Props) {
  const { t } = useTranslation()
  const info = availabilityOf(copies, loans, work.id)
  const subject = subjectById(subjects, work.subjectIds[0])

  if (view === 'list') {
    return (
      <Link
        to={`/obra/${work.slug}`}
        className="surface-card group flex gap-4 rounded-xl border p-4 transition hover:shadow-theme-md"
      >
        <div className="w-16 shrink-0 sm:w-20">
          <WorkCover work={work} size="sm" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400">
            {work.title}
          </p>
          <p className="truncate text-xs text-muted">{work.authors.join(', ')}</p>
          <p className="mt-1 text-xs text-muted">
            {work.publisher} · {work.year} · {work.edition}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <AvailabilityPill info={info} size="sm" />
            {subject && (
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
              >
                {subject.name}
              </span>
            )}
          </div>
        </div>
        <div className="hidden shrink-0 flex-col items-end justify-center text-right sm:flex">
          <span className="text-xs text-muted">{t('common.copiesCount', { count: info.total })}</span>
          {footer && <span className="mt-1 text-xs font-medium text-heading">{footer}</span>}
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={`/obra/${work.slug}`}
      className="surface-card group flex flex-col overflow-hidden rounded-xl border transition hover:shadow-theme-md"
    >
      <div className="relative isolate p-3 pb-0">
        <WorkCover work={work} size="md" />
      </div>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <p className="line-clamp-2 text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400">
          {work.title}
        </p>
        <p className="mt-1 truncate text-xs text-muted">{work.authors.join(', ')}</p>
        <div className="mt-auto pt-3">
          <AvailabilityPill info={info} size="sm" />
          {footer && <p className="mt-2 text-[11px] text-muted">{footer}</p>}
        </div>
      </div>
    </Link>
  )
}
