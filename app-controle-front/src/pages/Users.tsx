import { useCallback, useEffect, useState } from 'react'
import Modal from '../components/Modal.tsx'
import { useToast } from '../components/Toasts.tsx'
import UserFormModal from '../components/users/UserFormModal.tsx'
import { useAuth } from '../contexts/AuthContext.tsx'
import { useDebounce } from '../hooks/useDebounce.ts'
import { ApiError } from '../services/api.ts'
import { userService } from '../services/userService.ts'
import type { Paginated } from '../types/client.ts'
import type { User, UserInput } from '../types/user.ts'

const LIMIT = 10

export default function Users() {
  const { user: me, setUser } = useAuth()
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Paginated<User> | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [deleting, setDeleting] = useState<User | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await userService.list({ page, limit: LIMIT, search: debouncedSearch || undefined })
      // se a página ficou vazia (ex.: após excluir o último item), volta uma
      if (data.data.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setResult(data)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar usuários.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  function openForm(user: User | null) {
    setEditing(user)
    setFormOpen(true)
  }

  const closeForm = useCallback(() => setFormOpen(false), [])
  const closeDelete = useCallback(() => !removing && setDeleting(null), [removing])

  async function handleSave(input: UserInput) {
    if (editing) {
      const saved = await userService.update(editing.id, input)
      if (saved.id === me?.id) setUser(saved)
      notify('success', 'Usuário atualizado com sucesso.')
    } else {
      await userService.create(input)
      notify('success', 'Usuário cadastrado com sucesso.')
    }
    setFormOpen(false)
    load()
  }

  async function handleDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await userService.remove(deleting.id)
      notify('success', `Usuário "${deleting.username}" excluído.`)
      setDeleting(null)
      load()
    } catch (err) {
      notify('danger', err instanceof ApiError ? err.message : 'Erro ao excluir usuário.')
    } finally {
      setRemoving(false)
    }
  }

  const users = result?.data ?? []
  const meta = result?.meta

  return (
    <section className="w-100">
      <div className="container py-5">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <span className="service-icon" style={{ ['--accent' as string]: '#8b5cf6' }}>
              <i className="bi bi-person-gear" />
            </span>
            <div>
              <h1 className="h3 fw-bold mb-0">Usuários</h1>
              <div className="text-secondary small">Quem pode acessar o sistema</div>
            </div>
          </div>
          <button className="btn btn-gradient rounded-pill px-4" onClick={() => openForm(null)}>
            <i className="bi bi-person-plus me-1" /> Novo usuário
          </button>
        </div>

        <div className="glass-panel">
          <div className="p-3 border-bottom border-secondary-subtle">
            <div className="input-group search-group">
              <span className="input-group-text bg-transparent border-end-0">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                className="form-control bg-transparent border-start-0"
                placeholder="Buscar por nome ou usuário..."
                aria-label="Buscar usuários"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>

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
          ) : users.length === 0 ? (
            <p className="text-center py-5 px-3 mb-0 text-secondary">Nenhum usuário encontrado.</p>
          ) : (
            <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
              <table className="table table-hover align-middle mb-0 clients-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Usuário</th>
                    <th>Status</th>
                    <th className="d-none d-md-table-cell">Senha</th>
                    <th className="text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="fw-semibold">
                        {u.name}
                        {u.id === me?.id && <span className="small fw-normal text-secondary"> (você)</span>}
                      </td>
                      <td>{u.username}</td>
                      <td>
                        <span className={`status-badge ${u.active ? 'on' : 'off'}`}>{u.active ? 'Ativo' : 'Inativo'}</span>
                      </td>
                      <td className="d-none d-md-table-cell small text-secondary">
                        {u.mustChangePassword ? 'Provisória, aguardando troca' : 'Definida pelo usuário'}
                      </td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-icon" title="Editar" onClick={() => openForm(u)}>
                          <i className="bi bi-pencil" />
                        </button>
                        {u.id !== me?.id && (
                          <button className="btn btn-icon danger" title="Excluir" onClick={() => setDeleting(u)}>
                            <i className="bi bi-trash3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && !loadError && (
            <div className="d-flex align-items-center justify-content-between gap-2 p-3 border-top border-secondary-subtle">
              <span className="small text-secondary">Página {meta.page} de {meta.totalPages}</span>
              <div className="d-flex gap-2">
                <button className="btn btn-icon" aria-label="Anterior" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <i className="bi bi-chevron-left" />
                </button>
                <button className="btn btn-icon" aria-label="Próxima" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>
                  <i className="bi bi-chevron-right" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {formOpen && (
        <UserFormModal
          key={editing?.id ?? 'new'}
          user={editing}
          isSelf={!!editing && editing.id === me?.id}
          onClose={closeForm}
          onSubmit={handleSave}
        />
      )}

      <Modal
        show={!!deleting}
        size="sm"
        onClose={closeDelete}
        title={<><i className="bi bi-exclamation-triangle text-danger me-2" />Excluir usuário</>}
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
        Tem certeza que deseja excluir <strong>{deleting?.name}</strong>? O acesso será cortado na hora.
      </Modal>
    </section>
  )
}
