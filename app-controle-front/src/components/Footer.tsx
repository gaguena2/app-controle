import { Link } from 'react-router-dom'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="app-footer mt-auto">
      <div className="container py-4">
        <div className="row gy-3 align-items-center">
          <div className="col-md-4 text-center text-md-start">
            <Link to="/" className="footer-brand text-decoration-none fw-bold">
              <i className="bi bi-check2-circle me-1" />
              App<span className="text-gradient">Controle</span>
            </Link>
            <div className="small text-secondary mt-1">Gestão simples para o seu negócio.</div>
          </div>

          <div className="col-md-4 text-center">
            <ul className="list-inline mb-0 small">
              <li className="list-inline-item">
                <Link to="/" className="footer-link">Início</Link>
              </li>
              <li className="list-inline-item">
                <Link to="/clientes" className="footer-link">Clientes</Link>
              </li>
              <li className="list-inline-item">
                <Link to="/relatorios" className="footer-link">Relatórios</Link>
              </li>
            </ul>
          </div>

          <div className="col-md-4 text-center text-md-end small text-secondary">
            © {year} App Controle. Todos os direitos reservados.
          </div>
        </div>
      </div>
    </footer>
  )
}
