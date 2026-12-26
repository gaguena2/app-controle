import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Service } from '../data/services.ts'

export default function ServiceCard({ service }: { service: Service }) {
  return (
    <Link
      to={service.path}
      className="service-card text-decoration-none h-100"
      style={{ '--accent': service.accent } as CSSProperties}
    >
      {!service.available && <span className="badge-soon">Em breve</span>}
      <span className="service-icon">
        <i className={`bi ${service.icon}`} />
      </span>
      <h3 className="h5 fw-semibold mt-3 mb-1">{service.title}</h3>
      <p className="small mb-3">{service.description}</p>
      <span className="service-cta">
        Acessar <i className="bi bi-arrow-right" />
      </span>
    </Link>
  )
}
