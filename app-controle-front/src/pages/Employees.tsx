import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../components/Modal.tsx'
import { useToast } from '../components/Toasts.tsx'
import EmployeeFormModal from '../components/employees/EmployeeFormModal.tsx'
import { useDebounce } from '../hooks/useDebounce.ts'
import { ApiError } from '../services/api.ts'
import { employeeService } from '../services/employeeService.ts'
import type { Paginated } from '../types/client.ts'
import type { Employee, EmployeeInput } from '../types/employee.ts'
import { formatIsoDate, formatMoney } from '../utils/format.ts'
import { formatMinutes, today } from '../utils/time.ts'

const LIMIT = 10

export default function Employees() {
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Paginated<Employee> | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState<Employee | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await employeeService.list({ page, limit: LIMIT, search: debouncedSearch || undefined })
      // the page may be empty after deleting its last item
      if (data.data.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setResult(data)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar funcionários.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  function openForm(employee: Employee | null) {
    setEditing(employee)
    setFormOpen(true)
  }

  const closeForm = useCallback(() => setFormOpen(false), [])
  const closeDelete = useCallback(() => !removing && setDeleting(null), [removing])

  async function handleSave(input: EmployeeInput) {
    if (editing) {
      await employeeService.update(editing.id, input)
      notify('success', 'Funcionário atualizado com sucesso.')
    } else {
      await employeeService.create(input)
      notify('success', 'Funcionário cadastrado com sucesso.')
    }
    setFormOpen(false)
    load()
  }

  async function handleDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await employeeService.remove(deleting.id)
      notify('success', `Funcionário "${deleting.name}" excluído.`)
      setDeleting(null)
      load()
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMPLOYEE_HAS_HOURS') {
        notify('danger', 'Este funcionário tem horas lançadas. Em vez de excluir, desative-o.')
        setDeleting(null)
      } else notify('danger', err instanceof ApiError ? err.message : 'Erro ao excluir funcionário.')
    } finally {
      setRemoving(false)
    }
  }

  const employees = result?.data ?? []
  const meta = result?.meta

  return (
    <section className="w-100">
      <div className="container py-5">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <span className="service-icon" style={{ ['--accent' as string]: '#f97316' }}>
              <i className="bi bi-person-badge-fill" />
            </span>
            <div>
              <h1 className="h3 fw-bold mb-0">Funcionários</h1>
              <div className="text-secondary small">Cadastro e histórico do valor da hora</div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/horas" className="btn btn-outline-light rounded-pill px-4">
              <i className="bi bi-clock-history me-1" /> Lançar horas
            </Link>
            <button className="btn btn-gradient rounded-pill px-4" onClick={() => openForm(null)}>
              <i className="bi bi-person-plus me-1" /> Novo funcionário
            </button>
          </div>
        </div>

        <div className="glass-panel">
          <div className="p-3 border-bottom border-secondary-subtle">
            <div className="input-group search-group">
              <span className="input-group-text bg-transparent border-end-0">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                className="form-control bg-transparent border-start-0"
                placeholder="Buscar por nome..."
                aria-label="Buscar funcionários"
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
          ) : employees.length === 0 ? (
            <p className="text-center py-5 px-3 mb-0 text-secondary">Nenhum funcionário encontrado.</p>
          ) : (
            <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
              <table className="table table-hover align-middle mb-0 clients-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th className="d-none d-sm-table-cell">Horas por dia</th>
                    <th>Valor atual</th>
                    <th className="d-none d-md-table-cell">Histórico</th>
                    <th>Status</th>
                    <th className="text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((employee) => {
                    const current = employee.rates.find((r) => r.startDate <= today())
                    return (
                      <tr key={employee.id}>
                        <td className="fw-semibold">{employee.name}</td>
                        <td className="d-none d-sm-table-cell">{formatMinutes(employee.dailyMinutes)}</td>
                        <td>{current ? formatMoney(current.hourlyRate) : '—'}</td>
                        <td className="d-none d-md-table-cell small text-secondary">
                          {employee.rates.map((r) => `${formatIsoDate(r.startDate)}: ${formatMoney(r.hourlyRate)}`).join(' · ')}
                        </td>
                        <td>
                          <span className={`status-badge ${employee.active ? 'on' : 'off'}`}>
                            {employee.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="text-end text-nowrap">
                          <button className="btn btn-icon" title="Editar" onClick={() => openForm(employee)}>
                            <i className="bi bi-pencil" />
                          </button>
                          <button className="btn btn-icon danger" title="Excluir" onClick={() => setDeleting(employee)}>
                            <i className="bi bi-trash3" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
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
        <EmployeeFormModal
          key={editing?.id ?? 'new'}
          employee={editing}
          onClose={closeForm}
          onSubmit={handleSave}
        />
      )}

      <Modal
        show={!!deleting}
        size="sm"
        onClose={closeDelete}
        title={<><i className="bi bi-exclamation-triangle text-danger me-2" />Excluir funcionário</>}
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
        Tem certeza que deseja excluir <strong>{deleting?.name}</strong>?
      </Modal>
    </section>
  )
}
