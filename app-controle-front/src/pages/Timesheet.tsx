import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BalanceTable from '../components/timesheet/BalanceTable.tsx'
import HoursFormModal from '../components/timesheet/HoursFormModal.tsx'
import { useToast } from '../components/Toasts.tsx'
import { ApiError } from '../services/api.ts'
import { timesheetService } from '../services/timesheetService.ts'
import type { Timesheet as Sheet, TimesheetEmployee } from '../types/timesheet.ts'
import { addMonths, currentMonth } from '../utils/time.ts'

export default function Timesheet() {
  const { notify } = useToast()
  const [month, setMonth] = useState(currentMonth)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState<TimesheetEmployee | null>(null)
  const monthRef = useRef(month) // to ignore the answer of a month already left

  const load = useCallback(async () => {
    monthRef.current = month
    setSheet(null)
    setLoadError('')
    try {
      const data = await timesheetService.get(month)
      if (monthRef.current === month) setSheet(data)
    } catch (err) {
      if (monthRef.current === month) setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar as horas.')
    }
  }, [month])

  useEffect(() => {
    load()
  }, [load])

  async function handleSave(days: { date: string; minutes: number }[]) {
    if (!editing || !sheet) return
    setSheet(await timesheetService.saveDays(sheet.month, editing.id, days))
    setEditing(null)
    notify('success', `Horas de ${editing.name} salvas.`)
  }

  const withoutRate = sheet?.employees.filter((e) => e.rates.length === 0 || e.days.some((d) => d.hourlyRate === null)) ?? []

  return (
    <section className="w-100">
      <div className="container py-5">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <span className="service-icon" style={{ ['--accent' as string]: '#14b8a6' }}>
              <i className="bi bi-clock-history" />
            </span>
            <div>
              <h1 className="h3 fw-bold mb-0">Horas e pagamento</h1>
              <div className="text-secondary small">Horas de cada dia e total a pagar no mês</div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-icon" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}>
              <i className="bi bi-chevron-left" />
            </button>
            <input
              type="month"
              className="form-control month-input"
              aria-label="Mês"
              min="2000-01"
              max="2099-12"
              value={month}
              onChange={(e) => /^20\d{2}-\d{2}$/.test(e.target.value) && setMonth(e.target.value)}
            />
            <button className="btn btn-icon" aria-label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))}>
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>

        <div className="glass-panel">
          {withoutRate.length > 0 && (
            <div className="alert alert-warning m-3 py-2 small" role="alert">
              Sem valor da hora em parte do mês ou nele todo: {withoutRate.map((e) => e.name).join(', ')}. As horas desses
              dias contam como R$ 0,00 até o valor ser cadastrado em <Link to="/funcionarios" className="alert-link">Funcionários</Link>.
            </div>
          )}

          {loadError ? (
            <div className="text-center py-5 px-3">
              <i className="bi bi-wifi-off display-5 text-danger" />
              <p className="mt-3 mb-3">{loadError}</p>
              <button className="btn btn-outline-light rounded-pill px-4" onClick={load}>
                <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
              </button>
            </div>
          ) : !sheet ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" aria-label="Carregando" />
            </div>
          ) : sheet.employees.length === 0 ? (
            <div className="text-center py-5 px-3">
              <p className="text-secondary">Nenhum funcionário ativo neste mês.</p>
              <Link to="/funcionarios" className="btn btn-gradient rounded-pill px-4">Cadastrar funcionário</Link>
            </div>
          ) : (
            <BalanceTable sheet={sheet} onEdit={setEditing} />
          )}
        </div>
      </div>

      {editing && sheet && (
        <HoursFormModal key={editing.id} employee={editing} month={sheet.month} onClose={() => setEditing(null)} onSubmit={handleSave} />
      )}
    </section>
  )
}
