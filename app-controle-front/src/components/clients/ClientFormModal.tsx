import { useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { Client, ClientInput } from '../../types/client.ts'

type Props = {
  client: Client | null // null = novo cliente
  onClose: () => void
  onSubmit: (input: ClientInput) => Promise<void>
}

type FormState = { name: string; email: string; phone: string; document: string; active: boolean }
type Errors = Partial<Record<keyof FormState, string>>

const empty: FormState = { name: '', email: '', phone: '', document: '', active: true }

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = 'Informe o nome (mínimo de 2 caracteres).'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Informe um e-mail válido.'
  if (f.phone.trim().length > 20) e.phone = 'Máximo de 20 caracteres.'
  if (f.document.trim().length > 20) e.document = 'Máximo de 20 caracteres.'
  return e
}

export default function ClientFormModal({ client, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<FormState>(() =>
    client
      ? {
          name: client.name,
          email: client.email,
          phone: client.phone ?? '',
          document: client.document ?? '',
          active: client.active,
        }
      : empty,
  )
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const v = validate(form)
    setErrors(v)
    if (Object.keys(v).length) return

    setSaving(true)
    setFormError('')
    try {
      await onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
        // campos vazios vão como null (document é único no banco)
        phone: form.phone.trim() || null,
        document: form.document.trim() || null,
        active: form.active,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details.length) {
          const apiErrors: Errors = {}
          err.details.forEach((d) => (apiErrors[d.field as keyof FormState] = d.message))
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

  const field = (key: 'name' | 'email' | 'phone' | 'document', label: string, props: Record<string, unknown> = {}) => (
    <div className="mb-3">
      <label htmlFor={`f-${key}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`f-${key}`}
        className={`form-control ${errors[key] ? 'is-invalid' : ''}`}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
        {...props}
      />
      {errors[key] && <div className="invalid-feedback">{errors[key]}</div>}
    </div>
  )

  return (
    <Modal
      show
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
        {field('name', 'Nome *', { autoFocus: true, maxLength: 150, placeholder: 'Nome completo' })}
        {field('email', 'E-mail *', { type: 'email', maxLength: 150, placeholder: 'cliente@exemplo.com' })}
        <div className="row g-3">
          <div className="col-sm-6">{field('phone', 'Telefone', { maxLength: 20, placeholder: '(11) 99999-9999' })}</div>
          <div className="col-sm-6">{field('document', 'CPF / CNPJ', { maxLength: 20, placeholder: 'Somente números' })}</div>
        </div>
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
