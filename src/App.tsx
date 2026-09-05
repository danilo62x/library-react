import { useEffect, lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout from '@/components/layout/AppLayout'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useLibraryStore } from '@/stores/library'

// Site público
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const CatalogPage = lazy(() => import('@/pages/public/CatalogPage'))
const WorkPage = lazy(() => import('@/pages/public/WorkPage'))
const MyShelfPage = lazy(() => import('@/pages/public/MyShelfPage'))
const HowItWorksPage = lazy(() => import('@/pages/public/HowItWorksPage'))

// Autenticação (layout em branco)
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

// Área do bibliotecário
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'))
const CirculationPage = lazy(() => import('@/pages/app/CirculationPage'))
const CollectionPage = lazy(() => import('@/pages/app/CollectionPage'))
const WorkAdminPage = lazy(() => import('@/pages/app/WorkAdminPage'))
const ReadersPage = lazy(() => import('@/pages/app/ReadersPage'))
const HoldsPage = lazy(() => import('@/pages/app/HoldsPage'))
const FinesPage = lazy(() => import('@/pages/app/FinesPage'))
const ReportsPage = lazy(() => import('@/pages/app/ReportsPage'))
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/app/NotFoundPage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuth = useAuthStore((s) => s.isAuthenticated())
  const location = useLocation()
  if (!isAuth) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }
  return <>{children}</>
}

function PageLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const applyTheme = useUiStore((s) => s.applyTheme)
  const refreshHolds = useLibraryStore((s) => s.refreshHolds)

  useEffect(() => {
    applyTheme()
    document.title = 'Acervo — Biblioteca'
    // Uma única passada na fila ao abrir: as reservas separadas que perderam a
    // validade cedem a vez antes de qualquer tela ler os dados. O "agora" é
    // resolvido aqui, uma vez, e entra como parâmetro.
    refreshHolds(Date.now())
  }, [applyTheme, refreshHolds])

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Site público */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/acervo" element={<CatalogPage />} />
          <Route path="/obra/:slug" element={<WorkPage />} />
          <Route path="/minha-estante" element={<MyShelfPage />} />
          <Route path="/como-funciona" element={<HowItWorksPage />} />
        </Route>

        {/* Autenticação */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Área do bibliotecário */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="circulacao" element={<CirculationPage />} />
          <Route path="acervo" element={<CollectionPage />} />
          <Route path="obra/:id" element={<WorkAdminPage />} />
          <Route path="leitores" element={<ReadersPage />} />
          <Route path="reservas" element={<HoldsPage />} />
          <Route path="multas" element={<FinesPage />} />
          <Route path="relatorios" element={<ReportsPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
