import { useState, type FormEvent } from 'react'
import Modal from '../Modal.tsx'
import { ApiError } from '../../services/api.ts'
import type { User, UserInput } from '../../types/user.ts'

type Props = {
  user: User | null // null = novo usuário
  isSelf: boolean
  onClose: () => void
  onSubmit: (input: UserInput) => Promise<void>
}

type Field = 'name' | 'username' | 'password'
type Errors = Partial<Record<Field, string>>

const MESSAGES: Record<Field, string> = {
  name: 'Informe o nome (mínimo de 2 caracteres).',
  username: 'Use de 3 a 50 letras sem acento, números, ponto, hífen ou _.',
  password: 'Use pelo menos 8 caracteres.',
}

export default function UserFormModal({ user, isSelf, onClose, onSubmit }: Props) {
  const [form, setForm] = useState({
    name: user?.name ?? '',
    username: user?.username ?? '',
    password: '',
    active: user?.active ?? true,
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const name = form.name.trim()
    const username = form.username.trim().toLowerCase()
    const v: Errors = {}
    if (name.length < 2) v.name = MESSAGES.name
    if (!/^[a-z0-9._-]{3,50}$/.test(username)) v.username = MESSAGES.username
    if ((!user || form.password) && form.password.length < 8) v.password = MESSAGES.password
    setErrors(v)
    setFormError('')
    if (Object.keys(v).length) return

    setSaving(true)
    try {
      await onSubmit({ name, username, active: form.active, password: form.password || undefined })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setErrors({ username: 'Este usuário já existe.' })
      else setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao salvar.')
      setSaving(false)
    }
  }

  const field = (name: Field, label: string, props: Record<string, unknown> = {}, help = '') => (
    <div className="mb-3">
      <label htmlFor={`u-${name}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`u-${name}`}
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]}
        onChange={(e) => {
          setForm((f) => ({ ...f, [name]: e.target.value }))
          setErrors((all) => ({ ...all, [name]: undefined }))
        }}
        {...props}
      />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
      {help && <div className="form-text text-secondary">{help}</div>}
    </div>
  )

  return (
    <Modal
      show
      onClose={saving ? () => {} : onClose}
      title={
        <>
          <i className={`bi ${user ? 'bi-pencil-square' : 'bi-person-plus'} me-2 text-gradient`} />
          {user ? 'Editar usuário' : 'Novo usuário'}
        </>
      }
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form="user-form" className="btn btn-gradient rounded-pill px-4" disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check2 me-1" />}
            Salvar
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        {field('name', 'Nome *', { autoFocus: true, maxLength: 150 })}
        {field('username', 'Usuário (login) *', { maxLength: 50, autoCapitalize: 'none', autoComplete: 'off', placeholder: 'maria.silva' })}
        {!isSelf &&
          field(
            'password',
            user ? 'Redefinir senha' : 'Senha provisória *',
            { type: 'password', maxLength: 200, autoComplete: 'new-password' },
            user ? 'Deixe em branco para manter. Se redefinir, o usuário terá que trocá-la ao entrar.' : 'O usuário terá que trocá-la no primeiro acesso.',
          )}
        {!isSelf && (
          <div className="form-check form-switch">
            <input
              id="u-active"
              className="form-check-input"
              type="checkbox"
              role="switch"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            <label htmlFor="u-active" className="form-check-label">Usuário ativo</label>
          </div>
        )}
      </form>
    </Modal>
  )
}
