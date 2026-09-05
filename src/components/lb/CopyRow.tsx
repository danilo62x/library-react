import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Copy, Loan, Reader } from '@/data/types'
import { activeLoanOfCopy, copyStateOf, readerById } from '@/data/query'
import { formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import StatusPill from './StatusPill'

interface Props {
  copy: Copy
  loans: Loan[]
  readers?: Reader[]
  /** Ações do bibliotecário (baixa, remover). */
  actions?: ReactNode
  selected?: boolean
  onSelect?: (copy: Copy) => void
}

/**
 * Uma linha da lista de exemplares: tombo, localização e situação.
 *
 * A situação exibida é `copyStateOf`, que combina o estado do objeto com o
 * empréstimo ativo — um exemplar marcado "no acervo" mas com empréstimo em
 * aberto aparece como emprestado, e é quem está com ele que a linha mostra.
 */
export default function CopyRow({ copy, loans, readers, actions, selected, onSelect }: Props) {
  const { t, i18n } = useTranslation()
  const state = copyStateOf(copy, loans)
  const loan = activeLoanOfCopy(loans, copy.id)
  const holder = loan && readers ? readerById(readers, loan.readerId) : undefined

  const clickable = Boolean(onSelect)
  const Wrapper = clickable ? 'button' : 'div'

  return (
    <Wrapper
      {...(clickable ? { type: 'button' as const, onClick: () => onSelect?.(copy) } : {})}
      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
        selected ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10' : 'border-themed'
      } ${clickable ? 'hover:border-brand-300' : ''}`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-muted dark:bg-gray-800">
        <IconBase name="barcode" size={18} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-heading">
          <span className="font-mono">{copy.tombo}</span>
          <span className="text-xs font-normal text-muted">{copy.shelf}</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {holder ? (
            <>
              {holder.name} · {t('due.dueAt')} {formatDate(loan!.dueAt, i18n.language)}
            </>
          ) : copy.note ? (
            copy.note
          ) : (
            <>
              {t('work.acquiredAt')} {formatDate(copy.acquiredAt, i18n.language)}
            </>
          )}
        </p>
      </div>

      <StatusPill kind="copy" value={state} size="sm" />
      {actions && <div className="shrink-0">{actions}</div>}
    </Wrapper>
  )
}
