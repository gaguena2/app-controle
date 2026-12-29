import type { Timesheet, TimesheetEmployee } from '../../types/timesheet.ts'
import { formatMoney } from '../../utils/format.ts'
import { formatRates } from '../../utils/rates.ts'
import { formatMinutes } from '../../utils/time.ts'
import { pendingDays } from '../../utils/timesheet.ts'

type Props = { sheet: Timesheet; onEdit: (employee: TimesheetEmployee) => void }

/** What to pay each employee for the month. */
export default function BalanceTable({ sheet, onEdit }: Props) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0 clients-table text-nowrap">
        <thead>
          <tr>
            <th scope="col">Funcionário</th>
            <th scope="col" className="text-end">Dias</th>
            <th scope="col" className="text-end">Horas</th>
            <th scope="col" className="text-end">Valor da hora</th>
            <th scope="col" className="text-end">Dias 1 a 15</th>
            <th scope="col" className="text-end">Dia 16 em diante</th>
            <th scope="col" className="text-end">Total a pagar</th>
            <th scope="col" className="text-end">Ações</th>
          </tr>
        </thead>
        <tbody>
          {sheet.employees.map((e) => {
            const pending = pendingDays(e, sheet.month).length
            return (
              <tr key={e.id}>
                <th scope="row" className="fw-semibold">
                  {e.name}
                  {pending > 0 && (
                    <div className="small fw-normal text-warning">
                      {pending === 1 ? '1 dia a lançar' : `${pending} dias a lançar`}
                    </div>
                  )}
                </th>
                <td className="text-end">{e.days.filter((d) => d.minutes > 0).length}</td>
                <td className="text-end">{formatMinutes(e.totalMinutes)}</td>
                <td className="text-end">{formatRates(e.rates)}</td>
                <td className="text-end">{formatMoney(e.firstHalfAmount)}</td>
                <td className="text-end">{formatMoney(e.secondHalfAmount)}</td>
                <td className="text-end fw-bold">{formatMoney(e.totalAmount)}</td>
                <td className="text-end">
                  <button
                    className={`btn btn-sm rounded-pill px-3 ${pending > 0 ? 'btn-gradient' : 'btn-outline-light'}`}
                    aria-label={`${pending > 0 ? 'Lançar' : 'Editar'} horas de ${e.name}`}
                    onClick={() => onEdit(e)}
                  >
                    {pending > 0 ? 'Lançar horas' : 'Editar horas'}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="fw-bold">
            <th scope="row">Total</th>
            <td />
            <td className="text-end">{formatMinutes(sheet.totalMinutes)}</td>
            <td />
            <td className="text-end">{formatMoney(sheet.firstHalfAmount)}</td>
            <td className="text-end">{formatMoney(sheet.secondHalfAmount)}</td>
            <td className="text-end">{formatMoney(sheet.totalAmount)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
