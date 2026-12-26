import type { ReactNode } from 'react'

// Cartão centralizado das telas de login e de troca de senha
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="w-100 d-flex align-items-center justify-content-center p-3 py-5">
      <div className="app-modal auth-card p-4 p-sm-5">
        <div className="text-center mb-4">
          <span className="brand-logo auth-logo">
            <i className="bi bi-check2-circle" />
          </span>
          <h1 className="h4 fw-bold mt-3 mb-1">{title}</h1>
          <p className="small text-secondary mb-0">{subtitle}</p>
        </div>
        {children}
      </div>
    </section>
  )
}
