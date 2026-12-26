import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Service } from '../data/services.ts'

export default function ComingSoon({ service }: { service: Service }) {
  return (
    <section className="hero w-100 d-flex align-items-center">
      <div className="container py-5 text-center" style={{ '--accent': service.accent } as CSSProperties}>
        <span className="service-icon service-icon-lg mx-auto">
          <i className={`bi ${service.icon}`} />
        </span>
        <h1 className="fw-bold mt-4">{service.title}</h1>
        <p className="lead text-secondary">
          {service.available ? 'Tela em construção.' : 'Este serviço estará disponível em breve.'}
        </p>
        <Link to="/" className="btn btn-outline-light rounded-pill px-4 mt-2">
          <i className="bi bi-arrow-left me-1" /> Voltar ao início
        </Link>
      </div>
    </section>
  )
}
