import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import ClientFormModal from '../components/clients/ClientFormModal.tsx'
import SalesPanel from '../components/sales/SalesPanel.tsx'
import { useToast } from '../components/Toasts.tsx'
import { ApiError } from '../services/api.ts'
import { clientService } from '../services/clientService.ts'
import type { Client, ClientInput } from '../types/client.ts'
import { maskDocument, maskZipCode, personTypeOf } from '../utils/document.ts'

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      <div className="small text-secondary">{label}</div>
      <div className="text-break">{children || <span className="text-secondary">—</span>}</div>
    </div>
  )
}

export default function ClientDetail() {
  const { id = '' } = useParams()
  const { notify } = useToast()
  const [client, setClient] = useState<Client | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      setClient(await clientService.get(id))
    } catch (err) {
      const notFound = err instanceof ApiError && err.status === 404
      setError(notFound ? 'Cliente não encontrado.' : err instanceof ApiError ? err.message : 'Erro ao carregar o cliente.')
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const closeForm = useCallback(() => setEditing(false), [])

  async function handleSave(input: ClientInput) {
    setClient(await clientService.update(id, input))
    notify('success', 'Cliente atualizado com sucesso.')
    setEditing(false)
  }

  const isCompany = client ? (client.personType ?? personTypeOf(client.document)) === 'PJ' : true

  return (
    <section className="w-100">
      <div className="container py-5">
        <Link to="/clientes" className="footer-link d-inline-block mb-3 mx-0">
          <i className="bi bi-arrow-left me-1" /> Clientes
        </Link>

        {error ? (
          <div className="glass-panel text-center p-5">
            <p className="mb-3">{error}</p>
            <button className="btn btn-outline-light rounded-pill px-4" onClick={load}>Tentar novamente</button>
          </div>
        ) : !client ? (
          <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
        ) : (
          <>
            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
              <div>
                <h1 className="h3 fw-bold mb-2 text-break">{client.name}</h1>
                <span className={`status-badge ${client.active ? 'on' : 'off'}`}>{client.active ? 'Ativo' : 'Inativo'}</span>
              </div>
              <button className="btn btn-outline-light rounded-pill px-4 flex-shrink-0" onClick={() => setEditing(true)}>
                <i className="bi bi-pencil me-1" /> Editar
              </button>
            </div>

            <div className="row g-4">
              <div className="col-lg-5">
                <div className="glass-panel p-3">
                  <h2 className="h5 fw-semibold mb-3">Dados do cliente</h2>
                  <div className="row">
                    <div className="col-sm-6">
                      <Info label={isCompany ? 'CNPJ' : 'CPF'}>
                        {client.document && maskDocument(client.document, personTypeOf(client.document))}
                      </Info>
                    </div>
                    <div className="col-sm-6"><Info label="Inscrição municipal">{client.municipalRegistration}</Info></div>
                    <div className="col-sm-6"><Info label="E-mail">{client.email}</Info></div>
                    <div className="col-sm-6"><Info label="Telefone">{client.phone}</Info></div>
                  </div>
                  <h2 className="h5 fw-semibold mt-2 mb-3">Endereços</h2>
                  {client.addresses.length === 0 && <p className="text-secondary mb-0">Nenhum endereço cadastrado.</p>}
                  {client.addresses.map((a) => (
                    <div key={a.id} className="address-card mb-2">
                      {a.isPrimary && <div className="form-section mb-1">Principal</div>}
                      <div>{a.street}, {a.number}{a.complement && `, ${a.complement}`}</div>
                      <div className="small text-secondary">{a.district} · {a.city} / {a.state} · CEP {maskZipCode(a.zipCode)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-lg-7">
                <SalesPanel key={client.id} client={client} />
              </div>
            </div>
          </>
        )}
      </div>

      {editing && client && <ClientFormModal client={client} onClose={closeForm} onSubmit={handleSave} />}
    </section>
  )
}
