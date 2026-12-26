import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClientFormModal from '../components/clients/ClientFormModal.tsx'
import Modal from '../components/Modal.tsx'
import { useToast } from '../components/Toasts.tsx'
import { useDebounce } from '../hooks/useDebounce.ts'
import { ApiError } from '../services/api.ts'
import { clientService } from '../services/clientService.ts'
import { maskDocument, personTypeOf } from '../utils/document.ts'
import type { Client, ClientInput, Paginated } from '../types/client.ts'

const LIMIT = 10

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR')
}

export default function Clients() {
  const { notify } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Paginated<Client> | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [deleting, setDeleting] = useState<Client | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await clientService.list({ page, limit: LIMIT, search: debouncedSearch || undefined })
      // se a página ficou vazia (ex.: após excluir o último item), volta uma
      if (data.data.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setResult(data)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar clientes.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  // /clientes?novo=1 (botão "Novo cliente" do header) abre o formulário
  useEffect(() => {
    if (searchParams.get('novo')) {
      openNew()
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(client: Client) {
    setEditing(client)
    setFormOpen(true)
  }

  const closeForm = useCallback(() => setFormOpen(false), [])
  const closeDelete = useCallback(() => !removing && setDeleting(null), [removing])

  async function handleSave(input: ClientInput) {
    if (editing) {
      await clientService.update(editing.id, input)
      notify('success', 'Cliente atualizado com sucesso.')
    } else {
      await clientService.create(input)
      notify('success', 'Cliente cadastrado com sucesso.')
    }
    setFormOpen(false)
    load()
  }

  async function handleDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await clientService.remove(deleting.id)
      notify('success', `Cliente "${deleting.name}" excluído.`)
      setDeleting(null)
      load()
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CLIENT_HAS_SALES') {
        notify('danger', 'Este cliente tem vendas e não pode ser excluído. Se preferir, desative-o.')
        setDeleting(null)
      } else {
        notify('danger', err instanceof ApiError ? err.message : 'Erro ao excluir cliente.')
      }
    } finally {
      setRemoving(false)
    }
  }

  const clients = result?.data ?? []
  const meta = result?.meta
  const from = meta && meta.total ? (meta.page - 1) * meta.limit + 1 : 0
  const to = meta ? Math.min(meta.page * meta.limit, meta.total) : 0

  return (
    <section className="w-100">
      <div className="container py-5">
        {/* Cabeçalho da página */}
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <span className="service-icon" style={{ ['--accent' as string]: '#6366f1' }}>
              <i className="bi bi-people-fill" />
            </span>
            <div>
              <h1 className="h3 fw-bold mb-0">Clientes</h1>
              <div className="text-secondary small">
                {meta ? `${meta.total} cliente${meta.total === 1 ? '' : 's'} cadastrado${meta.total === 1 ? '' : 's'}` : 'Carregando...'}
              </div>
            </div>
          </div>
          <button className="btn btn-gradient rounded-pill px-4" onClick={openNew}>
            <i className="bi bi-person-plus me-1" /> Novo cliente
          </button>
        </div>

        <div className="glass-panel">
          {/* Busca */}
          <div className="p-3 border-bottom border-secondary-subtle">
            <div className="input-group search-group">
              <span className="input-group-text bg-transparent border-end-0">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                className="form-control bg-transparent border-start-0"
                placeholder="Buscar por nome, e-mail ou CNPJ/CPF..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
              {search && (
                <button className="btn btn-outline-secondary" onClick={() => {
                  setSearch('')
                  setPage(1)
                }} aria-label="Limpar busca">
                  <i className="bi bi-x-lg" />
                </button>
              )}
            </div>
          </div>

          {/* Conteúdo */}
          {loadError ? (
            <div className="text-center py-5 px-3">
              <i className="bi bi-wifi-off display-5 text-danger" />
              <p className="mt-3 mb-3">{loadError}</p>
              <button className="btn btn-outline-light rounded-pill px-4" onClick={load}>
                <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
              </button>
            </div>
          ) : loading && !result ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : clients.length === 0 ? (
            <div className="text-center py-5 px-3">
              <i className="bi bi-person-x display-5 text-secondary" />
              <p className="mt-3 mb-3 text-secondary">
                {debouncedSearch ? `Nenhum cliente encontrado para "${debouncedSearch}".` : 'Nenhum cliente cadastrado ainda.'}
              </p>
              {!debouncedSearch && (
                <button className="btn btn-gradient rounded-pill px-4" onClick={openNew}>
                  <i className="bi bi-person-plus me-1" /> Cadastrar o primeiro
                </button>
              )}
            </div>
          ) : (
            <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
              <table className="table table-hover align-middle mb-0 clients-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th className="d-none d-md-table-cell">Telefone</th>
                    <th className="d-none d-lg-table-cell">Documento</th>
                    <th className="d-none d-lg-table-cell">Cidade</th>
                    <th>Status</th>
                    <th className="d-none d-lg-table-cell">Cadastro</th>
                    <th className="text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/clientes/${c.id}`} className="client-link d-flex align-items-center gap-3" title="Ver cliente e vendas">
                          <span className="avatar">{initials(c.name)}</span>
                          <div className="min-w-0">
                            <div className="fw-semibold text-truncate">{c.name}</div>
                            <div className="small text-secondary text-truncate">{c.email || 'Sem e-mail'}</div>
                          </div>
                        </Link>
                      </td>
                      <td className="d-none d-md-table-cell">{c.phone || <span className="text-secondary">—</span>}</td>
                      <td className="d-none d-lg-table-cell">{c.document ? maskDocument(c.document, personTypeOf(c.document)) : <span className="text-secondary">—</span>}</td>
                      <td className="d-none d-lg-table-cell">
                        {c.addresses[0] ? `${c.addresses[0].city} / ${c.addresses[0].state}` : <span className="text-secondary">—</span>}
                      </td>
                      <td>
                        <span className={`status-badge ${c.active ? 'on' : 'off'}`}>
                          {c.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="d-none d-lg-table-cell text-secondary small">{formatDate(c.createdAt)}</td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-icon" title="Editar" onClick={() => openEdit(c)}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button className="btn btn-icon danger" title="Excluir" onClick={() => setDeleting(c)}>
                          <i className="bi bi-trash3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginação */}
          {meta && meta.total > 0 && !loadError && (
            <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 p-3 border-top border-secondary-subtle">
              <span className="small text-secondary">
                Mostrando {from}–{to} de {meta.total}
              </span>
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(page - 1)} aria-label="Anterior">
                      <i className="bi bi-chevron-left" />
                    </button>
                  </li>
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - page) <= 1)
                    .map((p, i, arr) => (
                      <li key={p} className="d-flex">
                        {i > 0 && p - arr[i - 1] > 1 && (
                          <span className="page-link disabled border-0 bg-transparent">…</span>
                        )}
                        <span className={`page-item ${p === page ? 'active' : ''}`}>
                          <button className="page-link" onClick={() => setPage(p)}>{p}</button>
                        </span>
                      </li>
                    ))}
                  <li className={`page-item ${page >= meta.totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(page + 1)} aria-label="Próxima">
                      <i className="bi bi-chevron-right" />
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          )}
        </div>
      </div>

      {formOpen && (
        <ClientFormModal key={editing?.id ?? 'new'} client={editing} onClose={closeForm} onSubmit={handleSave} />
      )}

      <Modal
        show={!!deleting}
        size="sm"
        onClose={closeDelete}
        title={<><i className="bi bi-exclamation-triangle text-danger me-2" />Excluir cliente</>}
        footer={
          <>
            <button className="btn btn-outline-secondary rounded-pill px-3" onClick={closeDelete} disabled={removing}>
              Cancelar
            </button>
            <button className="btn btn-danger rounded-pill px-3" onClick={handleDelete} disabled={removing}>
              {removing ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-trash3 me-1" />}
              Excluir
            </button>
          </>
        }
      >
        Tem certeza que deseja excluir <strong>{deleting?.name}</strong>? As notas enviadas para ele também serão apagadas. Essa ação não pode ser desfeita.
      </Modal>
    </section>
  )
}
