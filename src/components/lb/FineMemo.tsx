import { useTranslation } from 'react-i18next'
import type { FineBreakdown } from '@/data/types'
import { formatCurrency } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'

interface Props {
  breakdown: FineBreakdown
  /** Aviso de que a multa ainda está crescendo (exemplar não voltou). */
  growing?: boolean
  compact?: boolean
}

/**
 * A memória do cálculo da multa.
 *
 * O componente não faz conta nenhuma: recebe o `FineBreakdown` de `fineFor` e
 * escreve, linha a linha, como se chegou ao valor — dias corridos, valor por
 * dia, subtotal, o teto do valor de reposição e, quando é o caso, a isenção
 * do perfil. É o que separa "a multa é 18,00" de "a multa é 18,00 porque".
 */
export default function FineMemo({ breakdown, growing = false, compact = false }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const label = (key: string, value: string) => {
    switch (key) {
      case 'days':
        return { text: t('fines.memo.days'), value }
      case 'perDay':
        return { text: t('fines.memo.perDay'), value: formatCurrency(Number(value), lang) }
      case 'subtotal':
        return { text: t('fines.memo.subtotal'), value: formatCurrency(Number(value), lang) }
      case 'cap':
        return { text: t('fines.memo.cap'), value: formatCurrency(Number(value), lang) }
      case 'capApplied':
        return {
          text: t('fines.memo.capApplied', { value: formatCurrency(Number(value), lang) }),
          value: '',
        }
      default:
        return { text: t('fines.memo.exempt', { value: t(`profile.${value}`) }), value: '' }
    }
  }

  return (
    <div className={compact ? '' : 'surface-card rounded-xl border p-4'}>
      {!compact && (
        <div className="mb-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-heading">
            <IconBase name="calculator" size={16} className="text-brand-500" />
            {t('fines.memoTitle')}
          </p>
          <p className="mt-0.5 text-xs text-muted">{t('fines.memoDesc')}</p>
        </div>
      )}

      <dl className="space-y-1.5 text-sm">
        {breakdown.steps.map((step, i) => {
          const { text, value } = label(step.key, step.value)
          const highlight = step.key === 'capApplied' || step.key === 'exempt'
          return (
            <div
              key={`${step.key}-${i}`}
              className={`flex items-baseline justify-between gap-3 ${
                highlight ? 'rounded-lg bg-warning-50 px-2 py-1 dark:bg-warning-500/10' : ''
              }`}
            >
              <dt className={highlight ? 'text-xs font-medium text-warning-700 dark:text-warning-500' : 'text-muted'}>
                {text}
              </dt>
              {value && <dd className="font-medium text-body tabular-nums">{value}</dd>}
            </div>
          )
        })}
      </dl>

      <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-themed pt-3">
        <span className="text-sm font-semibold text-heading">{t('fines.colAmount')}</span>
        <span
          className={`text-lg font-bold tabular-nums ${
            breakdown.amount > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'
          }`}
        >
          {formatCurrency(breakdown.amount, lang)}
        </span>
      </div>

      {growing && breakdown.amount > 0 && !breakdown.capApplied && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-warning-600 dark:text-warning-500">
          <IconBase name="clock" size={13} />
          {t('fines.growing')}
        </p>
      )}
    </div>
  )
}
