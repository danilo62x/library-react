import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Formik, Form } from 'formik'
import * as Yup from 'yup'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Reader, ReaderProfile } from '@/data/types'
import {
  activeLoansOfReader,
  copyById,
  holdsOfReader,
  readerDebt,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import Drawer from '@/components/ui/Drawer'
import ModalBase from '@/components/ui/ModalBase'
import Pagination from '@/components/ui/Pagination'
import EmptyState from '@/components/ui/EmptyState'
import { TextField, SelectField } from '@/components/ui/FormikField'
import StatusPill from '@/components/lb/StatusPill'
import DueBadge from '@/components/lb/DueBadge'

const PAGE_SIZE = 12
const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']

interface FormValues {
  name: string
  email: string
  document: string
  profile: ReaderProfile
  registration: string
}

export default function ReadersPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const now = useNow()
  usePageTitle(t('readers.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const holds = useLibraryStore((s) => s.holds)
  const readers = useLibraryStore((s) => s.readers)
  const fines = useLibraryStore((s) => s.fines)
  const rules = useLibraryStore((s) => s.rules)
  const saveReader = useLibraryStore((s) => s.saveReader)
  const toggleReaderActive = useLibraryStore((s) => s.toggleReaderActive)

  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const [term, setTerm] = useState('')
  const [profile, setProfile] = useState('')
  const [onlySuspended, setOnlySuspended] = useState(false)
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<Reader | null>(null)
  const [editing, setEditing] = useState<Reader | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase()
    return readers.filter((reader) => {
      if (profile && reader.profile !== profile) return false
      if (onlySuspended && reader.active) return false
      if (!q) return true
      return (
        reader.name.toLowerCase().includes(q) ||
        reader.email.toLowerCase().includes(q) ||
        reader.registration.toLowerCase().includes(q)
      )
    })
  }, [readers, term, profile, onlySuspended])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const initial: FormValues = {
    name: editing?.name ?? '',
    email: editing?.email ?? '',
    document: editing?.document ?? '',
    profile: editing?.profile ?? 'comunidade',
    registration: editing?.registration ?? '',
  }

  const schema = Yup.object({
    name: Yup.string().required(),
    email: Yup.string().email().required(),
  })

  function submit(values: FormValues) {
    saveReader({ id: editing?.id, ...values })
    setModalOpen(false)
    notifySuccess(t('readers.saved'))
  }

  const detailLoans = detail ? activeLoansOfReader(loans, detail.id) : []
  const detailHolds = detail
    ? holdsOfReader(holds, detail.id).filter((h) => h.status === 'fila' || h.status === 'disponivel')
    : []
  const detailDebt = detail
    ? readerDebt(loans, copies, works, readers, fines, rules, detail.id, now)
    : 0

  return (
    <div>
      <PageHeader
        title={t('readers.title')}
        subtitle={t('readers.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('readers.title') }]}
        action={
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="user-plus" size={17} />
            {t('readers.new')}
          </button>
        }
      />

      <FilterBar
        search={term}
        onSearch={(value) => {
          setTerm(value)
          setPage(1)
        }}
        searchPlaceholder={t('circulation.readerPlaceholder')}
      >
        <FilterSelect
          value={profile}
          onChange={(value) => {
            setProfile(value)
            setPage(1)
          }}
        >
          <option value="">{t('readers.anyProfile')}</option>
          {PROFILES.map((p) => (
            <option key={p} value={p}>
              {t(`profile.${p}`)}
            </option>
          ))}
        </FilterSelect>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
          <input
            type="checkbox"
            checked={onlySuspended}
            onChange={(e) => {
              setOnlySuspended(e.target.checked)
              setPage(1)
            }}
            className="h-4 w-4 rounded border-themed accent-brand-500"
          />
          {t('readers.onlySuspended')}
        </label>
      </FilterBar>

      <div className="surface-card overflow-hidden rounded-2xl border">
        {rows.length === 0 ? (
          <EmptyState icon="users" title={t('common.noResults')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">{t('readers.colName')}</th>
                  <th className="px-5 py-3 font-medium">{t('readers.colProfile')}</th>
                  <th className="px-5 py-3 font-medium">{t('readers.colRegistration')}</th>
                  <th className="px-5 py-3 font-medium">{t('readers.colInHand')}</th>
                  <th className="px-5 py-3 font-medium">{t('readers.colDebt')}</th>
                  <th className="px-5 py-3 font-medium">{t('readers.colStatus')}</th>
                  <th className="px-5 py-3 text-right font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-themed">
                {rows.map((reader) => {
                  const inHand = activeLoansOfReader(loans, reader.id).length
                  const max = rules.term[reader.profile].maxItems
                  const debt = readerDebt(loans, copies, works, readers, fines, rules, reader.id, now)

                  return (
                    <tr key={reader.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setDetail(reader)}
                          className="flex items-center gap-3 text-left"
                        >
                          <Avatar src={reader.avatar} name={reader.name} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-heading">{reader.name}</span>
                            <span className="block truncate text-xs text-muted">{reader.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill kind="profile" value={reader.profile} size="sm" />
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-body">{reader.registration}</td>
                      <td className="px-5 py-3 text-body tabular-nums">
                        {t('readers.inHandOf', { items: inHand, max })}
                      </td>
                      <td
                        className={`px-5 py-3 tabular-nums ${debt > 0 ? 'font-medium text-error-600 dark:text-error-500' : 'text-body'}`}
                      >
                        {formatCurrency(debt, lang)}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                            reader.active
                              ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                              : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${reader.active ? 'bg-success-500' : 'bg-error-500'}`}
                          />
                          {reader.active ? t('readers.active') : t('readers.suspended')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(reader)
                              setModalOpen(true)
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                            title={t('common.edit')}
                          >
                            <IconBase name="edit" size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleReaderActive(reader.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                            title={reader.active ? t('readers.suspend') : t('readers.reactivate')}
                          >
                            <IconBase name={reader.active ? 'ban' : 'user-check'} size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-6">
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {/* ---- Ficha do leitor ---- */}
      <Drawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={t('readers.detailTitle')}
        subtitle={detail?.name}
      >
        {detail && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Avatar src={detail.avatar} name={detail.name} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-heading">{detail.name}</p>
                <p className="truncate text-sm text-muted">{detail.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <StatusPill kind="profile" value={detail.profile} size="sm" />
                  <span className="font-mono text-xs text-muted">{detail.registration}</span>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-themed p-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">{t('readers.colInHand')}</dt>
                <dd className="mt-1 font-medium text-heading">
                  {t('readers.inHandOf', {
                    items: detailLoans.length,
                    max: rules.term[detail.profile].maxItems,
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">{t('readers.colDebt')}</dt>
                <dd
                  className={`mt-1 font-medium ${detailDebt > 0 ? 'text-error-600 dark:text-error-500' : 'text-heading'}`}
                >
                  {formatCurrency(detailDebt, lang)}
                </dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-3 text-sm font-semibold text-heading">{t('readers.loansOf')}</h3>
              {detailLoans.length === 0 ? (
                <p className="text-sm text-muted">{t('circulation.noActiveLoans')}</p>
              ) : (
                <ul className="space-y-2">
                  {detailLoans.map((loan) => {
                    const copy = copyById(copies, loan.copyId)
                    const work = copy ? workById(works, copy.workId) : undefined
                    return (
                      <li
                        key={loan.id}
                        className="flex items-center gap-3 rounded-lg border border-themed px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-heading">{work?.title ?? '—'}</p>
                          <p className="truncate font-mono text-xs text-muted">{copy?.tombo}</p>
                        </div>
                        <DueBadge loan={loan} now={now} size="sm" />
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold text-heading">{t('readers.holdsOf')}</h3>
              {detailHolds.length === 0 ? (
                <p className="text-sm text-muted">{t('shelf.holdsEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {detailHolds.map((hold) => {
                    const work = workById(works, hold.workId)
                    return (
                      <li
                        key={hold.id}
                        className="flex items-center gap-3 rounded-lg border border-themed px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-heading">{work?.title ?? '—'}</p>
                          <p className="truncate text-xs text-muted">
                            {t('holds.createdAt')} {formatDate(hold.createdAt, lang)}
                          </p>
                        </div>
                        <StatusPill kind="hold" value={hold.status} size="sm" />
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </Drawer>

      {/* ---- Formulário ---- */}
      <ModalBase
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('readers.edit') : t('readers.new')}
        size="lg"
      >
        <Formik initialValues={initial} validationSchema={schema} enableReinitialize onSubmit={submit}>
          <Form className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="name" label={t('readers.fields.name')} />
              <TextField name="email" type="email" label={t('readers.fields.email')} />
              <TextField name="document" label={t('readers.fields.document')} />
              <TextField name="registration" label={t('readers.fields.registration')} />
              <SelectField
                name="profile"
                label={t('readers.fields.profile')}
                hint={t('how.termsDesc')}
              >
                {PROFILES.map((p) => (
                  <option key={p} value={p}>
                    {t(`profile.${p}`)} — {t('common.daysCount', { count: rules.term[p].days })}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="flex justify-end gap-2 border-t border-themed pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.save')}
              </button>
            </div>
          </Form>
        </Formik>
      </ModalBase>
    </div>
  )
}
