import { useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import { checkSize } from '../../services/invoiceService.ts'
import type { Bill, BillInput, BoletoData } from '../../types/bill.ts'
import { cleanDocument, isValidDocument, maskDocument, personTypeOf } from '../../utils/document.ts'
import { moneyToInput, parseMoney } from '../../utils/format.ts'

type Props = {
  bill: Bill | null // null = new bill
  prefill?: BoletoData // what could be read from the PDF
  file?: File // the PDF it was read from
  notice?: string
  onClose: () => void
  onSubmit: (input: BillInput, file: File | null) => Promise<void>
}

type Field = 'supplierName' | 'supplierDocument' | 'description' | 'documentNumber' | 'digitableLine' | 'dueDate' | 'amount' | 'file'
type Errors = Partial<Record<Field, string>>

const INVALID_LINE = 'Número inválido. Confira os dígitos (47 no boleto, 48 em contas de consumo e impostos).'
const maskAnyDocument = (value: string) => maskDocument(value, personTypeOf(value))

export default function BillFormModal({ bill, prefill, file: initialFile, notice, onClose, onSubmit }: Props) {
  const source = bill ?? prefill
  const [form, setForm] = useState({
    supplierName: source?.supplierName ?? '',
    supplierDocument: source?.supplierDocument ? maskAnyDocument(source.supplierDocument) : '',
    description: bill?.description ?? '',
    documentNumber: source?.documentNumber ?? '',
    digitableLine: source?.digitableLine ?? '',
    dueDate: source?.dueDate ?? '',
    amount: moneyToInput(source?.amount ?? null),
  })
  const [file, setFile] = useState<File | null>(initialFile ?? null)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const text = (name: keyof typeof form) => form[name].trim() || null
    const document = cleanDocument(form.supplierDocument)
    const digitableLine = form.digitableLine.replace(/[\s.-]/g, '')
    const amount = parseMoney(form.amount)

    const v: Errors = {}
    if (form.supplierName.trim().length < 2) v.supplierName = 'Informe o fornecedor.'
    if (document && !isValidDocument(document, personTypeOf(document))) v.supplierDocument = 'CNPJ/CPF inválido.'
    if (digitableLine && !/^\d{47,48}$/.test(digitableLine)) v.digitableLine = INVALID_LINE
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(form.dueDate)) v.dueDate = 'Informe o vencimento.'
    if (!amount) v.amount = 'Informe o valor.'
    if (file) {
      try {
        checkSize(file)
      } catch {
        v.file = 'O PDF passa de 10 MB.'
      }
    }
    setErrors(v)
    setFormError('')
    if (Object.keys(v).length || !amount) return

    setSaving(true)
    try {
      await onSubmit(
        {
          supplierName: form.supplierName.trim(),
          supplierDocument: document || null,
          description: text('description'),
          documentNumber: text('documentNumber'),
          digitableLine: digitableLine || null,
          dueDate: form.dueDate,
          amount,
        },
        file,
      )
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DIGITABLE_LINE_IN_USE') setErrors({ digitableLine: 'Este boleto já está cadastrado.' })
      else if (err instanceof ApiError && err.details.some((d) => d.field === 'digitableLine')) setErrors({ digitableLine: INVALID_LINE })
      else setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  const field = (name: Exclude<Field, 'file'>, label: string, col: string, props: Record<string, unknown> = {}) => (
    <div className={col}>
      <label htmlFor={`b-${name}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`b-${name}`}
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]}
        onChange={(e) => {
          const value = name === 'supplierDocument' ? maskAnyDocument(e.target.value) : e.target.value
          setForm((f) => ({ ...f, [name]: value }))
          setErrors((all) => ({ ...all, [name]: undefined }))
        }}
        {...props}
      />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  )

  return (
    <Modal
      show
      size="lg"
      onClose={saving ? () => {} : onClose}
      title={<><i className="bi bi-receipt-cutoff me-2 text-gradient" />{bill ? 'Editar conta' : 'Nova conta a pagar'}</>}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="bill-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="bill-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        {notice && <div className="alert alert-warning py-2 small" role="status">{notice}</div>}
        <div className="row g-3">
          {field('supplierName', 'Fornecedor *', 'col-sm-8', { maxLength: 150, autoFocus: true })}
          {field('supplierDocument', 'CNPJ/CPF', 'col-sm-4', { maxLength: 18 })}
          {field('dueDate', 'Vencimento *', 'col-sm-4', { type: 'date', min: '2000-01-01', max: '2099-12-31' })}
          {field('amount', 'Valor (R$) *', 'col-sm-4', { inputMode: 'decimal', placeholder: '0,00', maxLength: 20 })}
          {field('documentNumber', 'Nº do documento', 'col-sm-4', { maxLength: 50 })}
          {field('digitableLine', 'Linha digitável do boleto', 'col-12', { maxLength: 70, inputMode: 'numeric', autoComplete: 'off' })}
          {field('description', 'Descrição', 'col-12', { maxLength: 300, placeholder: 'Ex.: chapas de aço, aluguel, energia' })}
          <div className="col-12">
            <label htmlFor="b-file" className="form-label small text-secondary">
              {bill?.fileName ? 'Trocar PDF' : 'PDF do boleto'}
            </label>
            {file && file === initialFile ? (
              <div id="b-file" className="small text-break"><i className="bi bi-file-earmark-pdf me-1" />{file.name}</div>
            ) : (
              <input
                id="b-file"
                type="file"
                accept="application/pdf,.pdf"
                className={`form-control ${errors.file ? 'is-invalid' : ''}`}
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null)
                  setErrors((all) => ({ ...all, file: undefined }))
                }}
              />
            )}
            {errors.file && <div className="invalid-feedback">{errors.file}</div>}
          </div>
        </div>
      </form>
    </Modal>
  )
}
