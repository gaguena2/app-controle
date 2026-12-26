import { useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { Client, ClientInput, PersonType } from '../../types/client.ts'
import type { InvoiceCustomer } from '../../types/sale.ts'
import { cleanDocument, isValidDocument, maskDocument, maskZipCode, personTypeOf } from '../../utils/document.ts'
import AddressFields, { type AddressForm } from './AddressFields.tsx'

type Props = {
  client: Client | null // null = novo cliente
  prefill?: InvoiceCustomer | null // cliente novo com os dados lidos de uma nota
  notice?: string
  onClose: () => void
  onSubmit: (input: ClientInput) => Promise<void>
}

type TextKey = 'name' | 'email' | 'phone' | 'document' | 'municipalRegistration'
type FormState = Record<TextKey, string> & { personType: PersonType; active: boolean; addresses: AddressForm[] }
// Chave = nome do campo na API (ex.: "email", "addresses.0.zipCode")
type Errors = Record<string, string | undefined>

function newAddress(isPrimary: boolean): AddressForm {
  return {
    key: crypto.randomUUID?.() ?? String(Math.random()), // randomUUID só existe em HTTPS/localhost
    street: '', number: '', complement: '', district: '', city: '', state: '', zipCode: '', cityIbgeCode: '',
    isPrimary,
  }
}

function initialForm(client: Client | null, prefill?: InvoiceCustomer | null): FormState {
  if (!client && prefill) {
    const personType = personTypeOf(prefill.document)
    const address = newAddress(true)
    for (const key of ['street', 'number', 'complement', 'district', 'city', 'state', 'cityIbgeCode'] as const) {
      address[key] = prefill.address[key] ?? ''
    }
    address.zipCode = maskZipCode(prefill.address.zipCode ?? '')
    return {
      name: prefill.name ?? '',
      email: prefill.email ?? '',
      phone: prefill.phone ?? '',
      personType,
      document: maskDocument(prefill.document ?? '', personType),
      municipalRegistration: prefill.municipalRegistration ?? '',
      active: true,
      addresses: [address],
    }
  }
  if (!client) {
    return {
      name: '', email: '', phone: '', document: '', municipalRegistration: '',
      personType: 'PJ', active: true, addresses: [newAddress(true)],
    }
  }
  const personType = client.personType ?? personTypeOf(client.document)
  return {
    name: client.name,
    email: client.email ?? '',
    phone: client.phone ?? '',
    personType,
    document: maskDocument(client.document ?? '', personType),
    municipalRegistration: client.municipalRegistration ?? '',
    active: client.active,
    addresses: client.addresses.map((a) => ({
      key: a.id,
      id: a.id,
      street: a.street,
      number: a.number,
      complement: a.complement ?? '',
      district: a.district,
      city: a.city,
      state: a.state,
      zipCode: maskZipCode(a.zipCode),
      cityIbgeCode: a.cityIbgeCode ?? '',
      isPrimary: a.isPrimary,
    })),
  }
}

// Bloco de endereço deixado em branco num cliente sem endereço: não é enviado
function isBlank(a: AddressForm) {
  return !a.id && ![a.street, a.number, a.complement, a.district, a.city, a.state, a.zipCode, a.cityIbgeCode].some((v) => v.trim())
}

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = 'Informe o nome (mínimo de 2 caracteres).'
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Informe um e-mail válido.'
  if (f.document && !isValidDocument(f.document, f.personType)) {
    e.document = f.personType === 'PF' ? 'CPF inválido.' : 'CNPJ inválido.'
  }
  f.addresses.forEach((a, i) => {
    const at = `addresses.${i}`
    if (a.zipCode.length !== 9) e[`${at}.zipCode`] = 'Informe o CEP.'
    if (!a.city.trim()) e[`${at}.city`] = 'Informe a cidade.'
    if (!a.state) e[`${at}.state`] = 'Informe a UF.'
    if (!a.street.trim()) e[`${at}.street`] = 'Informe o logradouro.'
    if (!a.number.trim()) e[`${at}.number`] = 'Informe ou use SN.'
    if (!a.district.trim()) e[`${at}.district`] = 'Informe o bairro.'
    if (a.cityIbgeCode.trim() && !/^\d{7}$/.test(a.cityIbgeCode.trim())) e[`${at}.cityIbgeCode`] = 'Use 7 dígitos.'
  })
  return e
}

export default function ClientFormModal({ client, prefill, notice, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<FormState>(() => initialForm(client, prefill))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function setPersonType(personType: PersonType) {
    setForm((f) => ({ ...f, personType, document: maskDocument(f.document, personType) }))
    setErrors((e) => ({ ...e, document: undefined }))
  }

  function changeAddress(index: number, field: string, value: string) {
    setForm((f) => ({ ...f, addresses: f.addresses.map((a, i) => (i === index ? { ...a, [field]: value } : a)) }))
    setErrors((e) => ({ ...e, [`addresses.${index}.${field}`]: undefined }))
  }

  function setPrimary(index: number) {
    setForm((f) => ({ ...f, addresses: f.addresses.map((a, i) => ({ ...a, isPrimary: i === index })) }))
  }

  function addAddress() {
    setForm((f) => ({ ...f, addresses: [...f.addresses, newAddress(f.addresses.length === 0)] }))
  }

  function removeAddress(index: number) {
    setForm((f) => {
      const addresses = f.addresses.filter((_, i) => i !== index)
      // o principal foi removido: o primeiro que restou assume
      if (addresses.length && !addresses.some((a) => a.isPrimary)) addresses[0] = { ...addresses[0], isPrimary: true }
      return { ...f, addresses }
    })
    // os índices mudaram, então os erros de endereço não valem mais
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith('addresses.'))))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const addresses = form.addresses.filter((a) => !isBlank(a))
    if (addresses.length && !addresses.some((a) => a.isPrimary)) addresses[0] = { ...addresses[0], isPrimary: true }
    const data = { ...form, addresses }
    if (addresses.length !== form.addresses.length) setForm(data) // mantém os índices dos erros alinhados
    const v = validate(data)
    setErrors(v)
    if (Object.keys(v).length) return

    setSaving(true)
    setFormError('')
    try {
      await onSubmit({
        name: form.name.trim(),
        email: form.email.trim() || null,
        // campos vazios vão como null (document é único no banco)
        phone: form.phone.trim() || null,
        personType: form.personType,
        document: cleanDocument(form.document) || null,
        municipalRegistration: form.municipalRegistration.trim() || null,
        active: form.active,
        addresses: addresses.map((a) => ({
          id: a.id,
          street: a.street.trim(),
          number: a.number.trim(),
          complement: a.complement.trim() || null,
          district: a.district.trim(),
          city: a.city.trim(),
          state: a.state,
          zipCode: a.zipCode.replace('-', ''),
          cityIbgeCode: a.cityIbgeCode.trim() || null,
          isPrimary: a.isPrimary,
        })),
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details.length) {
          const apiErrors: Errors = {}
          err.details.forEach((d) => (apiErrors[d.field] = d.message))
          setErrors(apiErrors)
        }
        if (err.status === 409) {
          const field = /document/i.test(err.message) ? 'document' : 'email'
          setErrors({ [field]: field === 'email' ? 'Este e-mail já está cadastrado.' : 'Este documento já está cadastrado.' })
        } else {
          setFormError(err.message)
        }
      } else {
        setFormError('Erro inesperado ao salvar.')
      }
    } finally {
      setSaving(false)
    }
  }

  const isCompany = form.personType === 'PJ'

  const field = (key: TextKey, label: string, props: Record<string, unknown> = {}) => (
    <div className="mb-3">
      <label htmlFor={`f-${key}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`f-${key}`}
        className={`form-control ${errors[key] ? 'is-invalid' : ''}`}
        value={form[key]}
        onChange={(e) => set(key, key === 'document' ? maskDocument(e.target.value, form.personType) : e.target.value)}
        {...props}
      />
      {errors[key] && <div className="invalid-feedback">{errors[key]}</div>}
    </div>
  )

  return (
    <Modal
      show
      size="lg"
      onClose={saving ? () => {} : onClose}
      title={
        <>
          <i className={`bi ${client ? 'bi-pencil-square' : 'bi-person-plus'} me-2 text-gradient`} />
          {client ? 'Editar cliente' : 'Novo cliente'}
        </>
      }
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="client-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small">{formError}</div>}
        {notice && <div className="alert alert-warning py-2 small" role="status">{notice}</div>}
        <h6 className="form-section">Dados do cliente</h6>
        <div className="mb-3">
          {([['PJ', 'Pessoa jurídica'], ['PF', 'Pessoa física']] as const).map(([type, label]) => (
            <div key={type} className="form-check form-check-inline">
              <input
                id={`f-type-${type}`}
                className="form-check-input"
                type="radio"
                name="person-type"
                checked={form.personType === type}
                onChange={() => setPersonType(type)}
              />
              <label htmlFor={`f-type-${type}`} className="form-check-label">{label}</label>
            </div>
          ))}
        </div>
        {field('name', isCompany ? 'Razão social *' : 'Nome *', { autoFocus: true, maxLength: 150 })}
        <div className="row gx-3">
          <div className="col-sm-6">
            {field('document', isCompany ? 'CNPJ' : 'CPF', { placeholder: isCompany ? '00.000.000/0000-00' : '000.000.000-00' })}
          </div>
          <div className="col-sm-6">{field('municipalRegistration', 'Inscrição municipal', { maxLength: 30 })}</div>
          <div className="col-sm-6">{field('email', 'E-mail', { type: 'email', maxLength: 150, placeholder: 'cliente@exemplo.com' })}</div>
          <div className="col-sm-6">{field('phone', 'Telefone', { maxLength: 20, placeholder: '(11) 99999-9999' })}</div>
        </div>

        <div className="d-flex align-items-center justify-content-between mt-2 mb-3">
          <h6 className="form-section mb-0">Endereços</h6>
          <button type="button" className="btn btn-sm btn-outline-light rounded-pill px-3" onClick={addAddress} disabled={form.addresses.length >= 20}>
            <i className="bi bi-plus-lg me-1" /> Adicionar endereço
          </button>
        </div>
        {form.addresses.length === 0 && <p className="small text-secondary">Nenhum endereço cadastrado.</p>}
        {form.addresses.map((a, i) => (
          <AddressFields
            key={a.key}
            address={a}
            index={i}
            errors={errors}
            onChange={(name, value) => changeAddress(i, name, value)}
            onPrimary={() => setPrimary(i)}
            onRemove={() => removeAddress(i)}
          />
        ))}

        <div className="form-check form-switch">
          <input
            id="f-active"
            className="form-check-input"
            type="checkbox"
            role="switch"
            checked={form.active}
            onChange={(e) => set('active', e.target.checked)}
          />
          <label htmlFor="f-active" className="form-check-label">Cliente ativo</label>
        </div>
      </form>
    </Modal>
  )
}
