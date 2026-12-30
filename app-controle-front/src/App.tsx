import { Route, Routes } from 'react-router-dom'
import Header from './components/Header.tsx'
import Footer from './components/Footer.tsx'
import Home from './pages/Home.tsx'
import Bills from './pages/Bills.tsx'
import ChangePassword from './pages/ChangePassword.tsx'
import ComingSoon from './pages/ComingSoon.tsx'
import Login from './pages/Login.tsx'
import NotFound from './pages/NotFound.tsx'
import ClientDetail from './pages/ClientDetail.tsx'
import Clients from './pages/Clients.tsx'
import Employees from './pages/Employees.tsx'
import Timesheet from './pages/Timesheet.tsx'
import Users from './pages/Users.tsx'
import { ToastProvider } from './components/Toasts.tsx'
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx'
import { services } from './data/services.ts'

// Nenhuma rota existe sem login. A URL é mantida, então após entrar o usuário cai na página que pediu.
function Shell() {
  const { user, loading, loadError, retry } = useAuth()

  if (loading) {
    return (
      <div className="m-auto">
        <div className="spinner-border text-primary" role="status" aria-label="Carregando" />
      </div>
    )
  }
  if (loadError) {
    return (
      <div className="m-auto text-center p-3">
        <i className="bi bi-wifi-off display-5 text-danger" />
        <p className="mt-3 mb-3">{loadError}</p>
        <button className="btn btn-outline-light rounded-pill px-4" onClick={retry}>
          <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
        </button>
      </div>
    )
  }
  if (!user) return <main className="flex-grow-1 d-flex"><Login /></main>
  if (user.mustChangePassword) return <main className="flex-grow-1 d-flex"><ChangePassword required /></main>

  return (
    <>
      <Header />
      <main className="flex-grow-1 d-flex">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/clientes" element={<Clients />} />
          <Route path="/clientes/:id" element={<ClientDetail />} />
          <Route path="/funcionarios" element={<Employees />} />
          <Route path="/horas" element={<Timesheet />} />
          <Route path="/contas-a-pagar" element={<Bills />} />
          <Route path="/admin/usuarios" element={<Users />} />
          <Route path="/senha" element={<ChangePassword />} />
          {services.filter((s) => !s.available).map((s) => (
            <Route key={s.path} path={s.path} element={<ComingSoon service={s} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <div className="app-shell d-flex flex-column min-vh-100">
          <Shell />
        </div>
      </AuthProvider>
    </ToastProvider>
  )
}
