import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Copy, Loan, Reader, Work } from '@/data/types'
import { formatDate } from '@/lib/format'
import { lbImage } from '@/data/mock'
import DueBadge from './DueBadge'

interface Props {
  loan: Loan
  copy: Copy
  work: Work
  reader?: Reader
  now: number
  /** Link para a ficha pública da obra. */
  linkWork?: boolean
  actions?: ReactNode
  extra?: ReactNode
}

/** Linha de empréstimo: obra, exemplar, prazo e ação. */
export default function LoanRow({ loan, copy, work, reader, now, linkWork = true, actions, extra }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const title = (
    <p className="truncate text-sm font-semibold text-heading">{work.title}</p>
  )

  return (
    <div className="surface-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <img
        src={lbImage(work.coverSeed, 80, 120)}
        alt=""
        width={40}
        height={60}
        loading="lazy"
        className="h-15 w-10 shrink-0 rounded object-cover"
      />

      <div className="min-w-0 flex-1">
        {linkWork ? (
          <Link to={`/obra/${work.slug}`} className="hover:text-brand-600 dark:hover:text-brand-400">
            {title}
          </Link>
        ) : (
          title
        )}
        <p className="mt-0.5 truncate text-xs text-muted">
          <span className="font-mono">{copy.tombo}</span>
          {reader && <> · {reader.name}</>}
          {' · '}
          {t('due.lentAt')} {formatDate(loan.lentAt, lang)}
        </p>
        {extra && <div className="mt-2">{extra}</div>}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-muted">{t('due.dueAt')}</p>
          <p className="text-sm font-medium text-heading">{formatDate(loan.dueAt, lang)}</p>
        </div>
        <DueBadge loan={loan} now={now} size="sm" />
        {actions}
      </div>
    </div>
  )
}
