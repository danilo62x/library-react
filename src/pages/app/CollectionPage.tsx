import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Formik, Form } from 'formik'
import * as Yup from 'yup'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Work } from '@/data/types'
import { availabilityOf, searchWorks, subjectById } from '@/data/query'
import { formatCurrency, formatNumber } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import Pagination from '@/components/ui/Pagination'
import EmptyState from '@/components/ui/EmptyState'
import { TextField, SelectField, TextAreaField } from '@/components/ui/FormikField'
import AvailabilityPill from '@/components/lb/AvailabilityPill'

const PAGE_SIZE = 12

interface FormValues {
  isbn: string
  title: string
  subtitle: string
  authors: string
  publisher: string
  year: number
  edition: string
  language: string
  pages: number
  synopsis: string
  subjectId: number
  replacementValue: number
}

export default function CollectionPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('collection.title'))

  const works = useLibraryStore((s) => s.works)
  const copies = useLibraryStore((s) => s.copies)
  const loans = useLibraryStore((s) => s.loans)
  const subjects = useLibraryStore((s) => s.subjects)
  const saveWork = useLibraryStore((s) => s.saveWork)
  const removeWork = useLibraryStore((s) => s.removeWork)

  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const [term, setTerm] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Work | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const filtered = useMemo(() => {
    let list = searchWorks(works, term)
    if (subjectId) list = list.filter((w) => w.subjectIds.includes(Number(subjectId)))
    return list.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
  }, [works, term, subjectId])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const initial: FormValues = {
    isbn: editing?.isbn ?? '',
    title: editing?.title ?? '',
    subtitle: editing?.subtitle ?? '',
    authors: editing?.authors.join(', ') ?? '',
    publisher: editing?.publisher ?? '',
    year: editing?.year ?? new Date().getFullYear(),
    edition: editing?.edition ?? '1ª edição',
    language: editing?.language ?? 'pt-BR',
    pages: editing?.pages ?? 200,
    synopsis: editing?.synopsis ?? '',
    subjectId: editing?.subjectIds[0] ?? subjects[0]?.id ?? 1,
    replacementValue: editing?.replacementValue ?? 80,
  }

  const schema = Yup.object({
    title: Yup.string().required(),
    isbn: Yup.string().required(),
    authors: Yup.string().required(),
    year: Yup.number().min(1400).max(2100).required(),
    pages: Yup.number().min(1).required(),
    replacementValue: Yup.number().min(0).required(),
  })

  function openNew() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(work: Work) {
    setEditing(work)
    setModalOpen(true)
  }

  function submit(values: FormValues) {
    saveWork({
      id: editing?.id,
      isbn: values.isbn,
      title: values.title,
      subtitle: values.subtitle,
      authors: values.authors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      publisher: values.publisher,
      year: Number(values.year),
      edition: values.edition,
      language: values.language,
      pages: Number(values.pages),
      synopsis: values.synopsis,
      subjectIds: [Number(values.subjectId)],
      replacementValue: Number(values.replacementValue),
    })
    setModalOpen(false)
    notifySuccess(t('collection.saved'))
  }

  function handleRemove(work: Work) {
    if (!window.confirm(t('collection.removeConfirm'))) return
    removeWork(work.id)
    notifySuccess(t('collection.removed'))
  }

  return (
    <div>
      <PageHeader
        title={t('collection.title')}
        subtitle={t('collection.subtitle')}
        crumbs={[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('collection.title') }]}
        action={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={17} />
            {t('collection.newWork')}
          </button>
        }
      />

      <FilterBar
        search={term}
        onSearch={(value) => {
          setTerm(value)
          setPage(1)
        }}
        searchPlaceholder={t('catalog.placeholder')}
      >
        <FilterSelect
          value={subjectId}
          onChange={(value) => {
            setSubjectId(value)
            setPage(1)
          }}
        >
          <option value="">{t('catalog.anySubject')}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      <div className="surface-card overflow-hidden rounded-2xl border">
        {rows.length === 0 ? (
          <EmptyState icon="book" title={t('catalog.empty')} description={t('catalog.emptyDesc')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">{t('collection.colTitle')}</th>
                  <th className="px-5 py-3 font-medium">{t('collection.colSubjects')}</th>
                  <th className="px-5 py-3 font-medium">{t('collection.colYear')}</th>
                  <th className="px-5 py-3 font-medium">{t('collection.colCopies')}</th>
                  <th className="px-5 py-3 font-medium">{t('collection.colAvailable')}</th>
                  <th className="px-5 py-3 font-medium">{t('collection.colValue')}</th>
                  <th className="px-5 py-3 text-right font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-themed">
                {rows.map((work) => {
                  const info = availabilityOf(copies, loans, work.id)
                  return (
                    <tr key={work.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-5 py-3">
                        <Link
                          to={`/app/obra/${work.id}`}
                          className="block max-w-xs truncate font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {work.title}
                        </Link>
                        <p className="max-w-xs truncate text-xs text-muted">{work.authors.join(', ')}</p>
                        <p className="font-mono text-[11px] text-muted">{work.isbn}</p>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1">
                          {work.subjectIds.map((id) => {
                            const subject = subjectById(subjects, id)
                            if (!subject) return null
                            return (
                              <span
                                key={id}
                                className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                                style={{ backgroundColor: `${subject.color}1f`, color: subject.color }}
                              >
                                {subject.name}
                              </span>
                            )
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-body">{work.year}</td>
                      <td className="px-5 py-3 text-body tabular-nums">{formatNumber(info.total, lang)}</td>
                      <td className="px-5 py-3">
                        <AvailabilityPill info={info} size="sm" />
                      </td>
                      <td className="px-5 py-3 text-body tabular-nums">
                        {formatCurrency(work.replacementValue, lang)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/app/obra/${work.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                            title={t('common.details')}
                          >
                            <IconBase name="eye" size={16} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(work)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                            title={t('common.edit')}
                          >
                            <IconBase name="edit" size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(work)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                            title={t('common.remove')}
                          >
                            <IconBase name="trash" size={16} />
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

      <ModalBase
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('collection.editWork') : t('collection.newWork')}
        size="xl"
      >
        <Formik initialValues={initial} validationSchema={schema} enableReinitialize onSubmit={submit}>
          <Form className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="title" label={t('collection.fields.title')} />
              <TextField name="subtitle" label={t('collection.fields.subtitle')} />
              <TextField name="isbn" label={t('collection.fields.isbn')} />
              <TextField name="authors" label={t('collection.fields.authors')} />
              <TextField name="publisher" label={t('collection.fields.publisher')} />
              <TextField name="edition" label={t('collection.fields.edition')} />
              <TextField name="year" type="number" label={t('collection.fields.year')} />
              <TextField name="pages" type="number" label={t('collection.fields.pages')} />
              <SelectField name="language" label={t('collection.fields.language')}>
                <option value="pt-BR">pt-BR</option>
                <option value="en">en</option>
                <option value="es">es</option>
              </SelectField>
              <SelectField name="subjectId" label={t('collection.fields.subjects')}>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </SelectField>
              <TextField
                name="replacementValue"
                type="number"
                label={t('collection.fields.replacementValue')}
                hint={t('work.replacementHint')}
              />
            </div>

            <TextAreaField name="synopsis" rows={4} label={t('collection.fields.synopsis')} />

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
