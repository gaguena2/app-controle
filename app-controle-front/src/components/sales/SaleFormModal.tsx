import { useEffect, useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import { invoiceService } from '../../services/invoiceService.ts'
import type { Client } from '../../types/client.ts'
import type { Invoice } from '../../types/invoice.ts'
import type { InvoiceData, Sale, SaleData, SaleInput } from '../../types/sale.ts'
import { cleanDocument, maskDocument, personTypeOf } from '../../utils/document.ts'
import { moneyToInput, parseMoney } from '../../utils/format.ts'

type Props = {
  client: Client
  sale: Sale | null // null = nova venda
  invoice: Invoice | null // nota que vai preencher a venda nova
  freeInvoices: Invoice[] // notas do cliente ainda sem venda
  onClose: () => void
  onSubmit: (input: SaleInput) => Promise<void>
}

type Field = Exclude<keyof SaleData, 'issWithheld'>
type FormState = Record<Field, string> & { issWithheld: '' | 'true' | 'false' }
type Errors = Partial<Record<Field, string>>

const MONEY_FIELDS = [
  'amount', 'issAmount', 'netAmount', 'issBase', 'issRate', 'irrfAmount', 'socialSecurityAmount', 'socialContributionsAmount',
  'pisAmount', 'cofinsAmount', 'unconditionalDiscount', 'conditionalDiscount', 'totalWithheld', 'ibsCbsAmount',
] as const
type MoneyField = (typeof MONEY_FIELDS)[number]
type TextField = Exclude<Field, MoneyField>

const TEXT_FIELDS: TextField[] = [
  'saleDate', 'description', 'serviceCode', 'invoiceNumber', 'accessKey', 'issuedAt', 'dpsNumber', 'dpsSeries',
  'serviceName', 'nbsCode', 'serviceLocation', 'issLocation',
]
// Sempre à vista. Os demais ficam em "Demais campos da nota"
const MAIN_FIELDS: Field[] = ['saleDate', 'description', 'serviceCode', 'invoiceNumber', 'accessKey', 'amount', 'issAmount', 'netAmount']

function toForm(data: Sale | InvoiceData | null): FormState {
  const texts = Object.fromEntries(TEXT_FIELDS.map((f) => [f, data?.[f] ?? '']))
  const values = Object.fromEntries(MONEY_FIELDS.map((f) => [f, moneyToInput(data?.[f] ?? null)]))
  const issWithheld = data?.issWithheld == null ? '' : String(data.issWithheld)
  return { ...texts, ...values, issWithheld } as FormState
}

// Aviso quando a nota foi emitida para outro CNPJ/CPF
function customerWarning(client: Client, data: InvoiceData) {
  if (!data.customer?.document) return ''
  const document = maskDocument(data.customer.document, personTypeOf(data.customer.document))
  const customer = [data.customer.name, document].filter(Boolean).join(', ')
  if (!client.document) return `Este cliente está sem CNPJ/CPF. A nota foi emitida para ${customer}.`
  if (cleanDocument(client.document) !== data.customer.document) return `Atenção: esta nota foi emitida para outro cliente (${customer}).`
  return ''
}

export default function SaleFormModal({ client, sale, invoice, freeInvoices, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<FormState>(() => toForm(sale))
  const [invoiceId, setInvoiceId] = useState(sale?.invoice?.id ?? invoice?.id ?? '')
  const [reading, setReading] = useState(!!invoice)
  const [notice, setNotice] = useState<{ type: 'success' | 'warning'; text: string } | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [showAll, setShowAll] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!invoice) return
    let closed = false
    invoiceService
      .data(client.id, invoice.id)
      .then((data) => {
        if (closed) return
        setForm(toForm(data))
        const warning = customerWarning(client, data)
        if (!data.amount && !data.accessKey) setNotice({ type: 'warning', text: 'Não foi possível ler esta nota. Preencha os dados à mão.' })
        else if (warning) setNotice({ type: 'warning', text: warning })
        else setNotice({ type: 'success', text: 'Dados lidos da nota. Confira antes de salvar.' })
      })
      .catch(() => {
        if (!closed) setNotice({ type: 'warning', text: 'Não foi possível ler esta nota. Preencha os dados à mão.' })
      })
      .finally(() => {
        if (!closed) setReading(false)
      })
    return () => {
      closed = true
    }
  }, [client, invoice])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const v: Errors = {}
    const values = {} as Record<MoneyField, number | null>
    for (const f of MONEY_FIELDS) {
      values[f] = form[f].trim() ? parseMoney(form[f]) : null
      if (form[f].trim() && values[f] === null) v[f] = 'Valor inválido.'
    }
    const texts = Object.fromEntries(TEXT_FIELDS.map((f) => [f, form[f].trim() || null])) as Record<TextField, string | null>
    const accessKey = form.accessKey.replace(/\s/g, '').toUpperCase()
    const { amount } = values

    if (!form.saleDate) v.saleDate = 'Informe a data.'
    if (form.description.trim().length < 2) v.description = 'Informe o serviço vendido.'
    if (!amount) v.amount = 'Informe o valor.'
    if ((values.issRate ?? 0) > 100) v.issRate = 'Até 100%.'
    if (accessKey && !/^[0-9A-Z]{50}$/.test(accessKey)) v.accessKey = 'A chave tem 50 caracteres.'
    setErrors(v)
    setFormError('')
    const invalid = Object.keys(v) as Field[]
    if (invalid.some((f) => !MAIN_FIELDS.includes(f))) setShowAll(true)
    if (invalid.length || !amount) return

    setSaving(true)
    try {
      await onSubmit({
        ...texts,
        ...values,
        saleDate: form.saleDate,
        description: form.description.trim(),
        accessKey: accessKey || null,
        // o navegador omite os segundos quando são zero
        issuedAt: form.issuedAt.length === 16 ? `${form.issuedAt}:00` : form.issuedAt || null,
        issWithheld: form.issWithheld ? form.issWithheld === 'true' : null,
        amount,
        netAmount: values.netAmount ?? amount,
        invoiceId: invoiceId || null,
      })
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined
      if (code === 'ACCESS_KEY_IN_USE') setErrors({ accessKey: 'Já existe uma venda cadastrada com esta nota.' })
      else if (code === 'INVOICE_IN_USE') setFormError('Este PDF já está ligado a outra venda.')
      else setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  const field = (name: Field, label: string, col: string, props: Record<string, unknown> = {}) => (
    <div className={col}>
      <label htmlFor={`s-${name}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`s-${name}`}
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]}
        onChange={(e) => change(name, e.target.value)}
        {...props}
      />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  )

  function change(name: Field, value: string) {
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((all) => ({ ...all, [name]: undefined }))
  }

  const money = { inputMode: 'decimal', placeholder: '0,00', maxLength: 20 }
  const options = sale?.invoice ? [sale.invoice, ...freeInvoices] : freeInvoices

  return (
    <Modal
      show
      size="lg"
      onClose={saving ? () => {} : onClose}
      title={<><i className="bi bi-receipt me-2 text-gradient" />{sale ? 'Editar venda' : 'Nova venda'}</>}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="sale-form" className="btn btn-gradient rounded-pill px-4" disabled={saving || reading}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      {reading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="mt-3 mb-0">Lendo a nota...</p>
        </div>
      ) : (
        <form id="sale-form" onSubmit={handleSubmit} noValidate>
          {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
          {notice && <div className={`alert alert-${notice.type} py-2 small`} role="status">{notice.text}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label htmlFor="s-description" className="form-label small text-secondary">Serviço vendido *</label>
              <textarea
                id="s-description"
                className={`form-control ${errors.description ? 'is-invalid' : ''}`}
                rows={2}
                maxLength={1000}
                value={form.description}
                onChange={(e) => change('description', e.target.value)}
              />
              {errors.description && <div className="invalid-feedback">{errors.description}</div>}
            </div>
            {field('saleDate', 'Data (competência) *', 'col-sm-4', { type: 'date' })}
            {field('invoiceNumber', 'Número da NFS-e', 'col-sm-4', { maxLength: 20 })}
            {field('serviceCode', 'Código do serviço', 'col-sm-4', { maxLength: 20, placeholder: '14.13.02' })}
            {field('amount', 'Valor do serviço (R$) *', 'col-sm-4', money)}
            {field('issAmount', 'ISSQN apurado (R$)', 'col-sm-4', money)}
            {field('netAmount', 'Valor líquido (R$)', 'col-sm-4', { ...money, placeholder: 'Igual ao valor' })}
            {field('accessKey', 'Chave de acesso da NFS-e', 'col-12', { maxLength: 60 })}
            <div className="col-12">
              <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                <i className={`bi ${showAll ? 'bi-chevron-up' : 'bi-chevron-down'} me-1`} /> Demais campos da nota
              </button>
            </div>
            {showAll && (
              <>
                {field('issuedAt', 'Emissão da NFS-e', 'col-sm-6', { type: 'datetime-local', step: 1 })}
                {field('dpsNumber', 'Número da DPS', 'col-6 col-sm-3', { maxLength: 20 })}
                {field('dpsSeries', 'Série da DPS', 'col-6 col-sm-3', { maxLength: 10 })}
                {field('serviceName', 'Tipo de serviço', 'col-sm-8', { maxLength: 300 })}
                {field('nbsCode', 'Código da NBS', 'col-sm-4', { maxLength: 20 })}
                {field('serviceLocation', 'Local da prestação', 'col-sm-6', { maxLength: 150 })}
                {field('issLocation', 'Município de incidência do ISSQN', 'col-sm-6', { maxLength: 150 })}
                {field('issBase', 'Base de cálculo do ISSQN (R$)', 'col-sm-4', money)}
                {field('issRate', 'Alíquota do ISSQN (%)', 'col-sm-4', money)}
                <div className="col-sm-4">
                  <label htmlFor="s-issWithheld" className="form-label small text-secondary">Retenção do ISSQN</label>
                  <select
                    id="s-issWithheld"
                    className="form-select"
                    value={form.issWithheld}
                    onChange={(e) => setForm((f) => ({ ...f, issWithheld: e.target.value as FormState['issWithheld'] }))}
                  >
                    <option value="">—</option>
                    <option value="false">Não retido</option>
                    <option value="true">Retido</option>
                  </select>
                </div>
                {field('irrfAmount', 'IRRF (R$)', 'col-sm-4', money)}
                {field('socialSecurityAmount', 'Contrib. previdenciária retida (R$)', 'col-sm-4', money)}
                {field('socialContributionsAmount', 'Contrib. sociais retidas (R$)', 'col-sm-4', money)}
                {field('pisAmount', 'PIS próprio (R$)', 'col-sm-4', money)}
                {field('cofinsAmount', 'COFINS próprio (R$)', 'col-sm-4', money)}
                {field('totalWithheld', 'Total das retenções (R$)', 'col-sm-4', money)}
                {field('unconditionalDiscount', 'Desconto incondicionado (R$)', 'col-sm-4', money)}
                {field('conditionalDiscount', 'Desconto condicionado (R$)', 'col-sm-4', money)}
                {field('ibsCbsAmount', 'Total do IBS/CBS (R$)', 'col-sm-4', money)}
              </>
            )}
            <div className="col-12">
              <label htmlFor="s-invoice" className="form-label small text-secondary">Nota em PDF</label>
              <select id="s-invoice" className="form-select" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
                <option value="">Sem nota anexada</option>
                {options.map((n) => <option key={n.id} value={n.id}>{n.fileName}</option>)}
              </select>
            </div>
          </div>
        </form>
      )}
    </Modal>
  )
}
