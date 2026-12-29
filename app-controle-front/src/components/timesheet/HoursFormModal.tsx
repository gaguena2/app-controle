import { useState, type FormEvent, type KeyboardEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { TimesheetEmployee } from '../../types/timesheet.ts'
import { formatMoney } from '../../utils/format.ts'
import { formatRates, payInCents, rateOn } from '../../utils/rates.ts'
import { daysOfMonth, formatMinutes, parseHours, weekdayOf } from '../../utils/time.ts'
import { expectedDays, pendingDays } from '../../utils/timesheet.ts'

type Props = {
  employee: TimesheetEmployee
  month: string // YYYY-MM
  onClose: () => void
  onSubmit: (days: { date: string; minutes: number }[]) => Promise<void>
}

/** Hours of one employee in a month. Days not filled in yet come with their usual working time. */
export default function HoursFormModal({ employee, month, onClose, onSubmit }: Props) {
  const dates = daysOfMonth(month)
  const [prefilled] = useState(() => pendingDays(employee, month))
  const [hours, setHours] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(prefilled.map((date) => [date, formatMinutes(employee.dailyMinutes)])),
    ...Object.fromEntries(employee.days.map((d) => [d.date, formatMinutes(d.minutes)])),
  }))
  const [changed, setChanged] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const minutesOn = (date: string) => (hours[date]?.trim() ? parseHours(hours[date]) : 0) // null = invalid
  const centsOn = (date: string) => payInCents(minutesOn(date) ?? 0, rateOn(employee.rates, date) ?? 0)
  const totalOf = (list: string[]) => ({
    minutes: list.reduce((sum, date) => sum + (minutesOn(date) ?? 0), 0),
    amount: list.reduce((sum, date) => sum + centsOn(date), 0) / 100,
  })
  const halves = [
    { title: 'Dias 1 a 15', dates: dates.slice(0, 15) },
    { title: 'Dia 16 em diante', dates: dates.slice(15) },
  ]
  const total = totalOf(dates)

  function handleClose() {
    if (saving) return
    if (changed && !window.confirm('Sair sem salvar as horas alteradas?')) return
    onClose()
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (dates.some((date) => minutesOn(date) === null)) {
      setFormError('Corrija os dias em vermelho. Use, por exemplo, 8 ou 8:30.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const expected = expectedDays(employee, month)
      const recorded = employee.days.map((d) => d.date)
      await onSubmit(
        dates
          .map((date) => ({ date, minutes: minutesOn(date) ?? 0 }))
          // An empty working day is saved as an absence, so that it is not prefilled again
          .filter(({ date, minutes }) => minutes > 0 || expected.includes(date) || (recorded.includes(date) && !!hours[date].trim())),
      )
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  // Enter goes to the next day, as in a spreadsheet, instead of submitting
  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>, date: string) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    document.getElementById(`h-${dates[dates.indexOf(date) + 1]}`)?.focus()
  }

  return (
    <Modal
      show
      size="lg"
      onClose={handleClose}
      title={<><i className="bi bi-clock-history me-2 text-gradient" />Horas de {employee.name}</>}
      footer={
        <>
          <div className="me-auto">
            <span className="small text-secondary">Total do mês: {formatMinutes(total.minutes)} h</span>
            <div className="fw-bold">{formatMoney(total.amount)}</div>
          </div>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={handleClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="hours-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="hours-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        {prefilled.length > 0 && (
          <div className="alert alert-info py-2 small" role="status">
            {prefilled.length === 1 ? '1 dia já preenchido' : `${prefilled.length} dias já preenchidos`} com{' '}
            {formatMinutes(employee.dailyMinutes)} h. Corrija o que foi diferente e salve.
          </div>
        )}
        <p className="small text-secondary">
          {month.split('-').reverse().join('/')} · {formatRates(employee.rates)} por hora. Digite 8, 8:30 ou 8,5. Para falta, deixe vazio.
        </p>
        <div className="row g-4">
          {halves.map((half) => {
            const subtotal = totalOf(half.dates)
            return (
              <div key={half.title} className="col-md-6">
                <div className="form-section mb-2">{half.title}</div>
                {half.dates.map((date) => {
                  const { label, weekend } = weekdayOf(date)
                  const cents = centsOn(date)
                  return (
                    <div key={date} className={`hours-row ${weekend ? 'weekend' : ''}`}>
                      <label htmlFor={`h-${date}`}>
                        <span className="fw-semibold">{date.slice(8)}</span> <span className="small text-secondary">{label}</span>
                      </label>
                      <input
                        id={`h-${date}`}
                        className={`form-control form-control-sm ${minutesOn(date) === null ? 'is-invalid' : ''}`}
                        autoComplete="off"
                        maxLength={5}
                        value={hours[date] ?? ''}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          setHours((all) => ({ ...all, [date]: e.target.value }))
                          setChanged(true)
                        }}
                        onKeyDown={(e) => handleKeyDown(e, date)}
                      />
                      <span className="small text-secondary text-end">{cents > 0 && formatMoney(cents / 100)}</span>
                    </div>
                  )
                })}
                <div className="d-flex justify-content-between small fw-semibold px-2 pt-2">
                  <span>{formatMinutes(subtotal.minutes)} h</span>
                  <span>{formatMoney(subtotal.amount)}</span>
                </div>
              </div>
            )
          })}
        </div>
      </form>
    </Modal>
  )
}
