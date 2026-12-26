import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.tsx'
import { services } from '../data/services.ts'

export default function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="app-header sticky-top">
      <nav className="navbar navbar-expand-lg navbar-dark">
        <div className="container">
          <Link to="/" className="navbar-brand d-flex align-items-center gap-2">
            <span className="brand-logo">
              <i className="bi bi-check2-circle" />
            </span>
            <span className="fw-bold">
              App<span className="text-gradient">Controle</span>
            </span>
          </Link>

          <button
            className="navbar-toggler border-0"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNav"
            aria-controls="mainNav"
            aria-expanded="false"
            aria-label="Abrir menu"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNav">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              <li className="nav-item">
                <NavLink to="/" end className="nav-link">
                  <i className="bi bi-house-door me-1" />
                  Início
                </NavLink>
              </li>
              <li className="nav-item dropdown">
                <a
                  className="nav-link dropdown-toggle"
                  href="#"
                  role="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="bi bi-grid me-1" />
                  Serviços
                </a>
                <ul className="dropdown-menu dropdown-menu-end dropdown-menu-dark shadow">
                  {services.map((s) => (
                    <li key={s.path}>
                      <Link to={s.path} className="dropdown-item d-flex align-items-center gap-2">
                        <i className={`bi ${s.icon}`} style={{ color: s.accent }} />
                        {s.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              <li className="nav-item ms-lg-2 mt-2 mt-lg-0">
                <Link to="/clientes?novo=1" className="btn btn-gradient btn-sm px-3 rounded-pill">
                  <i className="bi bi-person-plus me-1" />
                  Novo cliente
                </Link>
              </li>
              <li className="nav-item dropdown ms-lg-2">
                <a
                  className="nav-link dropdown-toggle"
                  href="#"
                  role="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="bi bi-person-circle me-1" />
                  {user?.username}
                </a>
                <ul className="dropdown-menu dropdown-menu-end dropdown-menu-dark shadow">
                  <li>
                    <Link to="/senha" className="dropdown-item d-flex align-items-center gap-2">
                      <i className="bi bi-key" /> Trocar senha
                    </Link>
                  </li>
                  <li>
                    <button type="button" className="dropdown-item d-flex align-items-center gap-2" onClick={logout}>
                      <i className="bi bi-box-arrow-right" /> Sair
                    </button>
                  </li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  )
}
