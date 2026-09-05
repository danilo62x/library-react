import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Loan, Reader, Rules } from '@/data/types'
import { activeLoansOfReader } from '@/data/query'
import Avatar from '@/components/ui/Avatar'
import IconBase from '@/components/ui/IconBase'
import StatusPill from './StatusPill'

interface Props {
  readers: Reader[]
  loans: Loan[]
  rules: Rules
  value: Reader | null
  onChange: (reader: Reader | null) => void
  limit?: number
}

/**
 * Busca de leitor no balcão.
 *
 * Cada resultado já mostra o que decide o empréstimo: o perfil (que define
 * prazo e limite), quantos itens a pessoa tem em mãos contra o máximo do
 * perfil, e se o cadastro está suspenso.
 */
export default function ReaderPicker({ readers, loans, rules, value, onChange, limit = 6 }: Props) {
  const { t } = useTranslation()
  const [term, setTerm] = useState('')

  const results = useMemo(() => {
    const q = term.trim().toLowerCase()
    if (!q) return []
    return readers
      .filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.registration.toLowerCase().includes(q)
      )
      .slice(0, limit)
  }, [readers, term, limit])

  if (value) {
    const inHand = activeLoansOfReader(loans, value.id).length
    const max = rules.term[value.profile].maxItems
    return (
      <div className="flex items-center gap-3 rounded-xl border border-brand-300 bg-brand-25 p-4 dark:border-brand-500/40 dark:bg-brand-500/10">
        <Avatar src={value.avatar} name={value.name} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-heading">{value.name}</p>
          <p className="truncate text-xs text-muted">
            {value.registration} · {t('circulation.inHand', { items: inHand, max })}
          </p>
        </div>
        <StatusPill kind="profile" value={value.profile} size="sm" />
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-heading"
          aria-label={t('common.remove')}
        >
          <IconBase name="x" size={16} />
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
          <IconBase name="search" size={16} />
        </span>
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('circulation.readerPlaceholder')}
          className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
        />
      </div>

      {term.trim() && (
        <ul className="mt-2 divide-y divide-themed overflow-hidden rounded-xl border border-themed">
          {results.map((reader) => {
            const inHand = activeLoansOfReader(loans, reader.id).length
            const max = rules.term[reader.profile].maxItems
            return (
              <li key={reader.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(reader)
                    setTerm('')
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <Avatar src={reader.avatar} name={reader.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-heading">{reader.name}</p>
                    <p className="truncate text-xs text-muted">
                      {reader.registration} · {t('circulation.inHand', { items: inHand, max })}
                    </p>
                  </div>
                  {!reader.active && (
                    <span className="rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500">
                      {t('readers.suspended')}
                    </span>
                  )}
                  <StatusPill kind="profile" value={reader.profile} size="sm" />
                </button>
              </li>
            )
          })}
          {!results.length && <li className="px-4 py-6 text-center text-sm text-muted">{t('circulation.noReader')}</li>}
        </ul>
      )}
    </div>
  )
}
