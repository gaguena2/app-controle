import { Route, Routes } from 'react-router-dom'
import Header from './components/Header.tsx'
import Footer from './components/Footer.tsx'
import Home from './pages/Home.tsx'
import ComingSoon from './pages/ComingSoon.tsx'
import NotFound from './pages/NotFound.tsx'
import Clients from './pages/Clients.tsx'
import { ToastProvider } from './components/Toasts.tsx'
import { services } from './data/services.ts'

export default function App() {
  return (
    <ToastProvider>
    <div className="app-shell d-flex flex-column min-vh-100">
      <Header />
      <main className="flex-grow-1 d-flex">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/clientes" element={<Clients />} />
          {services.filter((s) => !s.available).map((s) => (
            <Route key={s.path} path={s.path} element={<ComingSoon service={s} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
    </ToastProvider>
  )
}
