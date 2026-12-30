import { useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { Bill } from '../../types/bill.ts'
import { formatIsoDate, formatMoney, moneyToInput, parseMoney } from '../../utils/format.ts'
import { today } from '../../utils/time.ts'

type Props = {
  bill: Bill
  onClose: () => void
  onSubmit: (payment: { paidDate: string; paidAmount: number }) => Promise<void>
}

export default function BillPaymentModal({ bill, onClose, onSubmit }: Props) {
  const [paidDate, setPaidDate] = useState(today)
  const [amount, setAmount] = useState(moneyToInput(bill.amount))
  const [errors, setErrors] = useState<{ date?: string; amount?: string }>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const paidAmount = parseMoney(amount)
    const v: typeof errors = {}
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(paidDate)) v.date = 'Informe a data.'
    else if (paidDate > today()) v.date = 'A data não pode ser futura.'
    if (!paidAmount) v.amount = 'Informe o valor.'
    setErrors(v)
    setFormError('')
    if (v.date || v.amount || !paidAmount) return
    setSaving(true)
    try {
      await onSubmit({ paidDate, paidAmount })
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  return (
    <Modal
      show
      onClose={saving ? () => {} : onClose}
      title={<><i className="bi bi-check2-circle me-2 text-gradient" />Registrar pagamento</>}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="payment-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Marcar como paga
          </button>
        </>
      }
    >
      <form id="payment-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        <p className="mb-3">
          <strong>{bill.supplierName}</strong>
          <span className="d-block small text-secondary">
            Vencimento {formatIsoDate(bill.dueDate)} · {formatMoney(bill.amount)}
          </span>
        </p>
        <div className="row g-3">
          <div className="col-sm-6">
            <label htmlFor="p-date" className="form-label small text-secondary">Pago em *</label>
            <input
              id="p-date"
              type="date"
              className={`form-control ${errors.date ? 'is-invalid' : ''}`}
              max={today()}
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
            />
            {errors.date && <div className="invalid-feedback">{errors.date}</div>}
          </div>
          <div className="col-sm-6">
            <label htmlFor="p-amount" className="form-label small text-secondary">Valor pago (R$) *</label>
            <input
              id="p-amount"
              className={`form-control ${errors.amount ? 'is-invalid' : ''}`}
              inputMode="decimal"
              maxLength={20}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            {errors.amount && <div className="invalid-feedback">{errors.amount}</div>}
          </div>
        </div>
        <div className="form-text text-secondary">Mude o valor se houve juros ou desconto.</div>
      </form>
    </Modal>
  )
}
