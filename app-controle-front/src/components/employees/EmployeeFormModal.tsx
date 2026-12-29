import { useRef, useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { Employee, EmployeeInput } from '../../types/employee.ts'
import { formatIsoDate, moneyToInput, parseMoney } from '../../utils/format.ts'
import { formatMinutes, parseHours, today } from '../../utils/time.ts'

type Props = {
  employee: Employee | null // null = new employee
  onClose: () => void
  onSubmit: (input: EmployeeInput) => Promise<void>
}

type RateRow = { key: number; id?: string; startDate: string; value: string; error?: string }

export default function EmployeeFormModal({ employee, onClose, onSubmit }: Props) {
  const nextKey = useRef(1000)
  const [name, setName] = useState(employee?.name ?? '')
  const [dailyHours, setDailyHours] = useState(formatMinutes(employee?.dailyMinutes ?? 480))
  const [dailyError, setDailyError] = useState('')
  const [active, setActive] = useState(employee?.active ?? true)
  const [rows, setRows] = useState<RateRow[]>(() =>
    employee?.rates.length
      ? employee.rates.map((r, i) => ({ key: i, id: r.id, startDate: r.startDate, value: moneyToInput(r.hourlyRate) }))
      : [{ key: 0, startDate: `${today().slice(0, 4)}-01-01`, value: '' }],
  )
  const [nameError, setNameError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function changeRow(key: number, change: Partial<RateRow>) {
    setRows((all) => all.map((r) => (r.key === key ? { ...r, ...change, error: undefined } : r)))
  }

  function addRow() {
    // No date suggested: a wrong one would change what has already been worked
    setRows((all) => [{ key: nextKey.current++, startDate: '', value: '' }, ...all])
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const invalidName = name.trim().length < 2
    const dailyMinutes = parseHours(dailyHours)
    const checked = rows.map((row) => {
      const value = parseMoney(row.value)
      let error: string | undefined
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(row.startDate)) error = 'Informe a data em que o valor começa.'
      else if (rows.some((r) => r.key !== row.key && r.startDate === row.startDate)) error = 'Esta data está repetida.'
      else if (!value || value > 99_999) error = 'Informe o valor da hora.'
      return { ...row, error }
    })
    setNameError(invalidName ? 'Informe o nome (mínimo de 2 caracteres).' : '')
    setDailyError(dailyMinutes === null ? 'Use, por exemplo, 8 ou 8:30.' : '')
    setRows(checked)
    setFormError('')
    if (invalidName || dailyMinutes === null || checked.some((r) => r.error)) return

    setSaving(true)
    try {
      await onSubmit({
        name: name.trim(),
        active,
        dailyMinutes,
        rates: rows.map((r) => ({ id: r.id, startDate: r.startDate, hourlyRate: parseMoney(r.value)! })),
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'RATE_IN_USE')
        setFormError('Um dos valores removidos já tem horas lançadas e precisa continuar no histórico.')
      else setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  return (
    <Modal
      show
      onClose={saving ? () => {} : onClose}
      title={
        <>
          <i className={`bi ${employee ? 'bi-pencil-square' : 'bi-person-plus'} me-2 text-gradient`} />
          {employee ? 'Editar funcionário' : 'Novo funcionário'}
        </>
      }
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="employee-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        <div className="mb-3">
          <label htmlFor="e-name" className="form-label small text-secondary">Nome *</label>
          <input
            id="e-name"
            className={`form-control ${nameError ? 'is-invalid' : ''}`}
            value={name}
            maxLength={150}
            autoFocus
            onChange={(e) => {
              setName(e.target.value)
              setNameError('')
            }}
          />
          {nameError && <div className="invalid-feedback">{nameError}</div>}
        </div>
        <div className="mb-3">
          <label htmlFor="e-daily" className="form-label small text-secondary">Horas por dia *</label>
          <input
            id="e-daily"
            className={`form-control ${dailyError ? 'is-invalid' : ''}`}
            value={dailyHours}
            maxLength={5}
            autoComplete="off"
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setDailyHours(e.target.value)
              setDailyError('')
            }}
          />
          {dailyError && <div className="invalid-feedback">{dailyError}</div>}
          <div className="form-text text-secondary">
            Já vem preenchido de segunda a sexta ao lançar as horas. Use 0 se ele não tem horário fixo.
          </div>
        </div>

        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="form-section">Valor da hora</span>
          <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3" onClick={addRow}>
            <i className="bi bi-plus-lg me-1" /> Novo valor
          </button>
        </div>
        {rows.map((row) => (
          <div key={row.key} className="mb-2">
            <div className="d-flex gap-2">
              <input
                type="date"
                className={`form-control rate-date ${row.error ? 'is-invalid' : ''}`}
                aria-label="A partir de"
                min="2000-01-01"
                max="2099-12-31"
                value={row.startDate}
                onChange={(e) => changeRow(row.key, { startDate: e.target.value })}
              />
              <input
                className={`form-control ${row.error ? 'is-invalid' : ''}`}
                aria-label={row.startDate ? `Valor da hora a partir de ${formatIsoDate(row.startDate)} (R$)` : 'Valor da hora (R$)'}
                inputMode="decimal"
                placeholder="R$ 0,00"
                maxLength={12}
                value={row.value}
                onChange={(e) => changeRow(row.key, { value: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-icon danger flex-shrink-0"
                aria-label={row.startDate ? `Remover o valor de ${formatIsoDate(row.startDate)}` : 'Remover o valor'}
                title="Remover"
                disabled={rows.length === 1}
                onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
              >
                <i className="bi bi-trash3" />
              </button>
            </div>
            {row.error && <div className="small text-danger mt-1">{row.error}</div>}
          </div>
        ))}
        <div className="form-text text-secondary mb-3">
          Cada valor vale a partir da data, até o próximo começar. Para aumentar ou reduzir, use "Novo valor": editar
          um valor existente recalcula os dias já pagos com ele.
        </div>

        <div className="form-check form-switch">
          <input
            id="e-active"
            className="form-check-input"
            type="checkbox"
            role="switch"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <label htmlFor="e-active" className="form-check-label">Funcionário ativo</label>
        </div>
      </form>
    </Modal>
  )
}
