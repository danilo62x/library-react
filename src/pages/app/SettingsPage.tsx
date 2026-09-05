import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useLibraryStore } from '@/stores/library'
import { LANGUAGES } from '@/i18n'
import type { ReaderProfile, Rules } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import IconBase from '@/components/ui/IconBase'
import SwitchToggle from '@/components/ui/SwitchToggle'
import { lbImage } from '@/data/mock'

const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']

const control =
  'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body'

function Field({
  label,
  value,
  onChange,
  type = 'text',
  hint,
}: {
  label: string
  value: string | number
  onChange: (value: string) => void
  type?: string
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-heading">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className={control} />
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('settings.title'))

  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)

  const darkMode = useUiStore((s) => s.darkMode)
  const setDarkMode = useUiStore((s) => s.setDarkMode)
  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const branches = useLibraryStore((s) => s.branches)
  const rules = useLibraryStore((s) => s.rules)
  const updateRules = useLibraryStore((s) => s.updateRules)
  const reset = useLibraryStore((s) => s.reset)

  const [tab, setTab] = useState(0)
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    role: user?.role ?? '',
    organization: user?.organization ?? '',
    registration: user?.registration ?? '',
  })
  const [draft, setDraft] = useState<Rules>(() => ({
    term: {
      aluno: { ...rules.term.aluno },
      professor: { ...rules.term.professor },
      comunidade: { ...rules.term.comunidade },
    },
    finePerDay: rules.finePerDay,
    fineExempt: [...rules.fineExempt],
    holdValidDays: rules.holdValidDays,
  }))

  function saveProfile() {
    updateProfile(form)
    notifySuccess(t('settings.saved'))
  }

  function saveRules() {
    updateRules(draft)
    notifySuccess(t('settings.rulesSaved'))
  }

  function setTerm(profile: ReaderProfile, key: 'days' | 'maxItems' | 'maxRenewals', value: number) {
    setDraft((prev) => ({
      ...prev,
      term: { ...prev.term, [profile]: { ...prev.term[profile], [key]: value } },
    }))
  }

  const profileTab = (
    <div className="max-w-2xl space-y-4">
      <div>
        <h2 className="text-base font-semibold text-heading">{t('settings.profileTitle')}</h2>
        <p className="mt-0.5 text-sm text-muted">{t('settings.profileDesc')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('settings.name')} value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
        <Field
          label={t('settings.email')}
          type="email"
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
        />
        <Field label={t('settings.role')} value={form.role} onChange={(v) => setForm({ ...form, role: v })} />
        <Field
          label={t('settings.organization')}
          value={form.organization}
          onChange={(v) => setForm({ ...form, organization: v })}
        />
        <Field
          label={t('settings.registration')}
          value={form.registration}
          onChange={(v) => setForm({ ...form, registration: v })}
        />
      </div>

      <button
        type="button"
        onClick={saveProfile}
        className="h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        {t('common.save')}
      </button>
    </div>
  )

  const libraryTab = (
    <div>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-heading">{t('settings.libraryTitle')}</h2>
        <p className="mt-0.5 text-sm text-muted">{t('settings.libraryDesc')}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {branches.map((branch) => (
          <article key={branch.id} className="overflow-hidden rounded-xl border border-themed">
            <img src={lbImage(branch.coverSeed, 480, 240)} alt="" loading="lazy" className="h-28 w-full object-cover" />
            <div className="p-4">
              <h3 className="text-sm font-semibold text-heading">{branch.name}</h3>
              <p className="mt-1 text-xs text-muted">{branch.address}</p>
              <dl className="mt-3 space-y-1.5 border-t border-themed pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">{t('home.weekdays')}</dt>
                  <dd className="font-medium text-heading">{branch.weekdays}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">{t('home.saturday')}</dt>
                  <dd className="font-medium text-heading">{branch.saturday}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">{t('footer.help')}</dt>
                  <dd className="font-medium text-heading">{branch.phone}</dd>
                </div>
              </dl>
            </div>
          </article>
        ))}
      </div>
    </div>
  )

  const rulesTab = (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-heading">{t('settings.rulesTitle')}</h2>
        <p className="mt-0.5 max-w-2xl text-sm text-muted">{t('settings.rulesDesc')}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-2 pr-4 font-medium">{t('how.profileCol')}</th>
              <th className="py-2 pr-4 font-medium">{t('settings.termDays')}</th>
              <th className="py-2 pr-4 font-medium">{t('settings.maxItems')}</th>
              <th className="py-2 font-medium">{t('settings.maxRenewals')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-themed">
            {PROFILES.map((profile) => (
              <tr key={profile}>
                <td className="py-3 pr-4 font-medium text-heading">{t(`profile.${profile}`)}</td>
                {(['days', 'maxItems', 'maxRenewals'] as const).map((key) => (
                  <td key={key} className="py-3 pr-4">
                    <input
                      type="number"
                      min={0}
                      value={draft.term[profile][key]}
                      onChange={(e) => setTerm(profile, key, Number(e.target.value))}
                      className="focus-ring h-10 w-24 rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid max-w-2xl gap-4 border-t border-themed pt-5 sm:grid-cols-2">
        <Field
          label={t('settings.finePerDay')}
          type="number"
          value={draft.finePerDay}
          onChange={(v) => setDraft({ ...draft, finePerDay: Number(v) })}
          hint={t('how.fineDesc')}
        />
        <Field
          label={t('settings.holdValidDays')}
          type="number"
          value={draft.holdValidDays}
          onChange={(v) => setDraft({ ...draft, holdValidDays: Number(v) })}
          hint={t('how.holdTitle')}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-heading">{t('settings.fineExempt')}</p>
        <div className="flex flex-wrap gap-3">
          {PROFILES.map((profile) => {
            const checked = draft.fineExempt.includes(profile)
            return (
              <label
                key={profile}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  checked ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10' : 'border-themed'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      fineExempt: e.target.checked
                        ? [...draft.fineExempt, profile]
                        : draft.fineExempt.filter((p) => p !== profile),
                    })
                  }
                  className="h-4 w-4 rounded border-themed accent-brand-500"
                />
                {t(`profile.${profile}`)}
              </label>
            )
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={saveRules}
        className="h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        {t('common.save')}
      </button>
    </div>
  )

  const appearanceTab = (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-base font-semibold text-heading">{t('settings.appearanceTitle')}</h2>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-themed p-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-heading">{t('settings.darkMode')}</p>
          <p className="mt-0.5 text-xs text-muted">{t('settings.darkModeDesc')}</p>
        </div>
        <SwitchToggle checked={darkMode} onChange={setDarkMode} />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-heading">{t('settings.language')}</label>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() => i18n.changeLanguage(language.code)}
              className={`flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition ${
                i18n.language === language.code
                  ? 'border-brand-500 bg-brand-25 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400'
                  : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <span aria-hidden>{language.flag}</span>
              {language.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-themed p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-heading">
          <IconBase name="refresh-cw" size={16} className="text-brand-500" />
          {t('settings.dataTitle')}
        </p>
        <p className="mt-1 text-xs text-muted">{t('settings.dataDesc')}</p>
        <button
          type="button"
          onClick={() => {
            reset()
            notifySuccess(t('settings.resetDone'))
          }}
          className="mt-3 h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          {t('common.reset')}
        </button>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('settings.title') }]}
      />

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('settings.tabProfile'), icon: 'user', content: profileTab },
            { label: t('settings.tabLibrary'), icon: 'library', content: libraryTab },
            { label: t('settings.tabRules'), icon: 'shield', content: rulesTab },
            { label: t('settings.tabAppearance'), icon: 'palette', content: appearanceTab },
          ]}
        />
      </div>
    </div>
  )
}
