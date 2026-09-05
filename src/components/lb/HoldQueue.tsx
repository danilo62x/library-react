import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Hold, Reader } from '@/data/types'
import { holdDaysLeft, holdExpired, readerById } from '@/data/query'
import { formatDate } from '@/lib/format'
import Avatar from '@/components/ui/Avatar'
import IconBase from '@/components/ui/IconBase'
import StatusPill from './StatusPill'

interface Props {
  /** Reservas da obra, já filtradas — a ordenação da fila é feita aqui. */
  holds: Hold[]
  readers: Reader[]
  now: number
  /** Mostra também retiradas, expiradas e canceladas. */
  showClosed?: boolean
  actions?: (hold: Hold) => ReactNode
  emptyLabel?: string
}

const OPEN: Hold['status'][] = ['disponivel', 'fila']

/**
 * A fila de reserva da obra.
 *
 * A posição não é gravada: é o índice na ordem de `createdAt` entre as reservas
 * em `fila`. A reserva já separada no balcão aparece no topo, fora da
 * numeração, com o prazo de retirada e o aviso de vencimento.
 */
export default function HoldQueue({ holds, readers, now, showClosed = false, actions, emptyLabel }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const ready = holds.filter((h) => h.status === 'disponivel').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const queued = holds.filter((h) => h.status === 'fila').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const closed = showClosed
    ? holds.filter((h) => !OPEN.includes(h.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []

  if (!ready.length && !queued.length && !closed.length) {
    return <p className="py-6 text-center text-sm text-muted">{emptyLabel ?? t('holds.empty')}</p>
  }

  const line = (hold: Hold, position: number | null) => {
    const reader = readerById(readers, hold.readerId)
    const left = holdDaysLeft(hold, now)
    const expired = holdExpired(hold, now)

    return (
      <li key={hold.id} className="flex items-center gap-3 py-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            position !== null
              ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
              : hold.status === 'disponivel'
                ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
          }`}
        >
          {position !== null ? (
            position
          ) : (
            <IconBase name={hold.status === 'disponivel' ? 'check' : 'minus'} size={15} strokeWidth={2.6} />
          )}
        </span>

        <Avatar src={reader?.avatar} name={reader?.name} size="sm" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-heading">{reader?.name ?? '—'}</p>
          <p className="truncate text-xs text-muted">
            {hold.status === 'disponivel' && hold.expiresAt ? (
              expired ? (
                <span className="text-error-500">{t('holds.expiredToday')}</span>
              ) : (
                <>
                  {t('holds.expiresAt')} {formatDate(hold.expiresAt, lang)} · {t('holds.expiresIn', { count: left })}
                </>
              )
            ) : (
              <>
                {t('holds.createdAt')} {formatDate(hold.createdAt, lang)}
              </>
            )}
          </p>
        </div>

        <StatusPill kind="hold" value={hold.status} size="sm" />
        {actions && <div className="shrink-0">{actions(hold)}</div>}
      </li>
    )
  }

  return (
    <ul className="divide-y divide-themed">
      {ready.map((h) => line(h, null))}
      {queued.map((h, i) => line(h, i + 1))}
      {closed.map((h) => line(h, null))}
    </ul>
  )
}
