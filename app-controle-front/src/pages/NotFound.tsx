import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="hero w-100 d-flex align-items-center">
      <div className="container py-5 text-center">
        <h1 className="display-1 fw-bold text-gradient">404</h1>
        <p className="lead text-secondary">Página não encontrada.</p>
        <Link to="/" className="btn btn-gradient rounded-pill px-4">
          <i className="bi bi-house-door me-1" /> Ir para o início
        </Link>
      </div>
    </section>
  )
}
