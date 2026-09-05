import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { useLibraryStore } from '@/stores/library'

export default function PublicFooter() {
  const { t } = useTranslation()
  const subjects = useLibraryStore((s) => s.subjects)
  const branches = useLibraryStore((s) => s.branches)
  const year = new Date().getFullYear()

  return (
    <footer className="surface-card border-t border-themed">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row">
          <div className="max-w-sm">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                <IconBase name="library" size={18} />
              </span>
              <span className="text-lg font-bold text-heading">{t('brand')}</span>
            </Link>
            <p className="mt-4 text-sm text-muted">{t('footer.tagline')}</p>
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-2 text-sm">
            <Link to="/acervo" className="text-muted transition hover:text-brand-600">
              {t('nav.catalog')}
            </Link>
            {subjects.slice(0, 4).map((subject) => (
              <Link
                key={subject.id}
                to={`/acervo?assunto=${subject.slug}`}
                className="text-muted transition hover:text-brand-600"
              >
                {subject.name}
              </Link>
            ))}
            <Link to="/como-funciona" className="text-muted transition hover:text-brand-600">
              {t('nav.howItWorks')}
            </Link>
            <Link to="/minha-estante" className="text-muted transition hover:text-brand-600">
              {t('nav.myShelf')}
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-6 border-t border-themed pt-8 sm:grid-cols-3">
          {branches.map((branch) => (
            <div key={branch.id}>
              <p className="text-sm font-semibold text-heading">{branch.name}</p>
              <p className="mt-1 text-xs text-muted">{branch.address}</p>
              <p className="mt-0.5 text-xs text-muted">
                {branch.weekdays} · {branch.phone}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p className="text-xs text-muted">
            © {year} {t('brand')}. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
            <Link to="/como-funciona" className="hover:text-brand-500">
              {t('footer.notice')}
            </Link>
            <a href="#" className="hover:text-brand-500">
              {t('footer.privacy')}
            </a>
            <a href="#" className="hover:text-brand-500">
              {t('footer.terms')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
