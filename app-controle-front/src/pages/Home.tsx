import InvoiceImport from '../components/invoices/InvoiceImport.tsx'
import ServiceCard from '../components/ServiceCard.tsx'
import { services } from '../data/services.ts'

export default function Home() {
  return (
    <section className="hero w-100 d-flex align-items-center">
      <div className="container py-5">
        <div className="text-center mx-auto mb-5" style={{ maxWidth: 680 }}>
          <span className="hero-pill">
            <i className="bi bi-stars me-1" /> Painel de serviços
          </span>
          <h1 className="display-5 fw-bold mt-3">
            Bem-vindo ao <span className="text-gradient">App Controle</span>
          </h1>
          <p className="lead text-secondary mb-0">
            Envie uma nota ou escolha um serviço para começar.
          </p>
        </div>

        <InvoiceImport />

        <div className="row g-4 justify-content-center">
          {services.map((s) => (
            <div key={s.path} className="col-12 col-sm-6 col-lg-4">
              <ServiceCard service={s} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
