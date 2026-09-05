import { type ReactNode } from 'react'
import IconBase from '@/components/ui/IconBase'

type Accent = 'brand' | 'success' | 'warning' | 'error' | 'info'

interface Props {
  label: string
  value: string | number
  icon: string
  accent?: Accent
  hint?: string
  footer?: ReactNode
}

const BG: Record<Accent, string> = {
  brand: 'bg-brand-50 dark:bg-brand-500/15',
  success: 'bg-success-50 dark:bg-success-500/15',
  warning: 'bg-warning-50 dark:bg-warning-500/15',
  error: 'bg-error-50 dark:bg-error-500/15',
  info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
}

const FG: Record<Accent, string> = {
  brand: 'text-brand-500',
  success: 'text-success-600',
  warning: 'text-warning-600',
  error: 'text-error-500',
  info: 'text-blue-light-500',
}

/** KPI do painel do balcão. */
export default function KpiCard({ label, value, icon, accent = 'brand', hint, footer }: Props) {
  return (
    <div className="surface-card rounded-2xl border p-5 shadow-theme-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-2 text-title-sm font-bold text-heading">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${BG[accent]}`}>
          <IconBase name={icon} size={21} className={FG[accent]} />
        </span>
      </div>
      {footer && <div className="mt-4 border-t border-themed pt-3 text-xs text-muted">{footer}</div>}
    </div>
  )
}
