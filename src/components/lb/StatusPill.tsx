import { useTranslation } from 'react-i18next'
import type { CopyState, FineStatus, HoldStatus, LoanStatus, ReaderProfile } from '@/data/types'

type Tone = 'brand' | 'success' | 'warning' | 'error' | 'info' | 'gray'

const TONE: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
  success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
  warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
  error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
  info: 'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500',
  gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
}

const DOT: Record<Tone, string> = {
  brand: 'bg-brand-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-blue-light-500',
  gray: 'bg-gray-400',
}

const COPY_TONE: Record<CopyState, Tone> = {
  acervo: 'success',
  emprestado: 'warning',
  manutencao: 'info',
  extraviado: 'error',
}

const LOAN_TONE: Record<LoanStatus, Tone> = {
  ativo: 'success',
  devolvido: 'gray',
  atrasado: 'error',
}

const HOLD_TONE: Record<HoldStatus, Tone> = {
  fila: 'brand',
  disponivel: 'success',
  retirada: 'gray',
  expirada: 'warning',
  cancelada: 'gray',
}

const FINE_TONE: Record<FineStatus, Tone> = {
  aberta: 'error',
  paga: 'success',
  isenta: 'info',
}

const PROFILE_TONE: Record<ReaderProfile, Tone> = {
  aluno: 'brand',
  professor: 'info',
  comunidade: 'gray',
}

type Props =
  | { kind: 'copy'; value: CopyState; size?: 'sm' | 'md' }
  | { kind: 'loan'; value: LoanStatus; size?: 'sm' | 'md' }
  | { kind: 'hold'; value: HoldStatus; size?: 'sm' | 'md' }
  | { kind: 'fine'; value: FineStatus; size?: 'sm' | 'md' }
  | { kind: 'profile'; value: ReaderProfile; size?: 'sm' | 'md' }

/** Um selo para cada vocabulário do domínio, com a mesma gramática visual. */
export default function StatusPill(props: Props) {
  const { t } = useTranslation()
  const { kind, value, size = 'md' } = props

  let tone: Tone
  let label: string
  switch (kind) {
    case 'copy':
      tone = COPY_TONE[value]
      label = t(`copyState.${value}`)
      break
    case 'loan':
      tone = LOAN_TONE[value]
      label = t(`loanStatus.${value}`)
      break
    case 'hold':
      tone = HOLD_TONE[value]
      label = t(`holdStatus.${value}`)
      break
    case 'fine':
      tone = FINE_TONE[value]
      label = t(`fineStatus.${value}`)
      break
    default:
      tone = PROFILE_TONE[value]
      label = t(`profile.${value}`)
  }

  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ${pad} ${TONE[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />
      {label}
    </span>
  )
}
