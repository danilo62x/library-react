import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useLibraryStore } from '@/stores/library'
import type { ReaderProfile } from '@/data/types'
import { formatCurrency } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'

const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']
const FAQ_KEYS = ['q1', 'q2', 'q3', 'q4', 'q5'] as const

export default function HowItWorksPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('how.title'))

  const rules = useLibraryStore((s) => s.rules)
  const [open, setOpen] = useState<number | null>(0)

  // O exemplo da multa usa a mesma conta da tela de devolução: 6 dias de
  // atraso, teto no valor de reposição.
  const exampleCap = 120
  const exampleDays = 6
  const exampleAmount = Math.min(exampleDays * rules.finePerDay, exampleCap)

  const refusals = [
    { icon: 'users', text: t('how.renewQueue'), tone: 'warning' },
    { icon: 'undo', text: t('how.renewLimit'), tone: 'info' },
    { icon: 'alert-circle', text: t('how.renewLate'), tone: 'error' },
  ]

  const TONE: Record<string, string> = {
    warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-500',
    info: 'bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15 dark:text-blue-light-500',
    error: 'bg-error-50 text-error-500 dark:bg-error-500/15',
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-10 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
          <IconBase name="help" size={24} />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-heading sm:text-title-sm">{t('how.title')}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">{t('how.subtitle')}</p>
      </header>

      {/* ---- Prazo por perfil ---- */}
      <section className="surface-card rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-heading">{t('how.termsTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('how.termsDesc')}</p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 pr-4 font-medium">{t('how.profileCol')}</th>
                <th className="py-2 pr-4 font-medium">{t('how.daysCol')}</th>
                <th className="py-2 pr-4 font-medium">{t('how.itemsCol')}</th>
                <th className="py-2 font-medium">{t('how.renewalsCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-themed">
              {PROFILES.map((profile) => (
                <tr key={profile}>
                  <td className="py-3 pr-4 font-medium text-heading">{t(`profile.${profile}`)}</td>
                  <td className="py-3 pr-4 text-body">
                    {t('common.daysCount', { count: rules.term[profile].days })}
                  </td>
                  <td className="py-3 pr-4 text-body">{rules.term[profile].maxItems}</td>
                  <td className="py-3 text-body">{rules.term[profile].maxRenewals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---- Renovação ---- */}
      <section className="surface-card mt-6 rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-heading">{t('how.renewTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('how.renewDesc')}</p>

        <ul className="mt-5 space-y-3">
          {refusals.map((item) => (
            <li key={item.text} className="flex items-start gap-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE[item.tone]}`}>
                <IconBase name={item.icon} size={17} />
              </span>
              <p className="pt-1.5 text-sm text-body">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- Multa ---- */}
      <section className="surface-card mt-6 rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-heading">{t('how.fineTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('how.fineDesc')}</p>

        <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 font-mono text-sm text-body dark:bg-gray-900/50">
          {t('how.fineFormula', { value: formatCurrency(rules.finePerDay, lang) })}
        </p>

        <p className="mt-4 text-sm text-body">
          {t('how.fineExample', {
            cap: formatCurrency(exampleCap, lang),
            amount: formatCurrency(exampleAmount, lang),
          })}
        </p>

        {rules.fineExempt.map((profile) => (
          <p
            key={profile}
            className="mt-3 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700 dark:bg-success-500/10 dark:text-success-500"
          >
            <IconBase name="shield-check" size={16} />
            {t('how.fineExempt', { profile: t(`profile.${profile}`) })}
          </p>
        ))}
      </section>

      {/* ---- Fila ---- */}
      <section className="surface-card mt-6 rounded-2xl border p-6">
        <h2 className="text-lg font-semibold text-heading">{t('how.holdTitle')}</h2>
        <p className="mt-2 text-sm text-body">{t('how.holdDesc', { days: rules.holdValidDays })}</p>
      </section>

      {/* ---- FAQ ---- */}
      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-heading">{t('how.faqTitle')}</h2>
        <div className="surface-card divide-y divide-themed overflow-hidden rounded-2xl border">
          {FAQ_KEYS.map((key, i) => {
            const expanded = open === i
            return (
              <div key={key}>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : i)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-sm font-medium text-heading">{t(`how.faq.${key}`)}</span>
                  <IconBase
                    name="chevron-down"
                    size={18}
                    className={`shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {expanded && (
                  <p className="px-5 pb-5 text-sm leading-relaxed text-body">
                    {t(`how.faq.${key.replace('q', 'a')}`)}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <div className="mt-10 text-center">
        <Link
          to="/acervo"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="search" size={16} />
          {t('home.hero.cta')}
        </Link>
      </div>
    </div>
  )
}
