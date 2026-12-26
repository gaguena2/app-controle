import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard.tsx'
import { useToast } from '../components/Toasts.tsx'
import { useAuth } from '../contexts/AuthContext.tsx'
import { ApiError } from '../services/api.ts'
import { authService } from '../services/authService.ts'

type Field = 'current' | 'next' | 'confirm'
type Errors = Partial<Record<Field, string>>

// Usada no primeiro acesso (obrigatória) e em /senha (quando o usuário quiser)
export default function ChangePassword({ required = false }: { required?: boolean }) {
  const { startSession, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState<Record<Field, string>>({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const v: Errors = {}
    if (!form.current) v.current = 'Informe a senha atual.'
    if (form.next.length < 8) v.next = 'Use pelo menos 8 caracteres.'
    else if (form.next === form.current) v.next = 'A nova senha deve ser diferente da atual.'
    if (form.confirm !== form.next) v.confirm = 'As senhas não são iguais.'
    setErrors(v)
    setFormError('')
    if (Object.keys(v).length) return

    setSaving(true)
    try {
      const session = await authService.changePassword(form.current, form.next)
      notify('success', 'Senha alterada com sucesso.')
      startSession(session)
      if (!required) navigate('/')
    } catch (err) {
      if (err instanceof ApiError && err.code === 'WRONG_PASSWORD') setErrors({ current: 'Senha atual incorreta.' })
      else setFormError(err instanceof ApiError ? err.message : 'Erro inesperado ao trocar a senha.')
      setSaving(false)
    }
  }

  const field = (name: Field, label: string, autoComplete: string, autoFocus = false) => (
    <div className="mb-3">
      <label htmlFor={`p-${name}`} className="form-label small text-secondary">{label}</label>
      <input
        id={`p-${name}`}
        type="password"
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]}
        maxLength={200}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        onChange={(e) => {
          setForm((f) => ({ ...f, [name]: e.target.value }))
          setErrors((all) => ({ ...all, [name]: undefined }))
        }}
      />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  )

  return (
    <AuthCard
      title={required ? 'Crie sua senha' : 'Trocar senha'}
      subtitle={required ? 'No primeiro acesso, é preciso trocar a senha para continuar.' : 'Os outros dispositivos conectados serão desconectados.'}
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
        {field('current', 'Senha atual', 'current-password', true)}
        {field('next', 'Nova senha (mínimo de 8 caracteres)', 'new-password')}
        {field('confirm', 'Repita a nova senha', 'new-password')}
        <button type="submit" className="btn btn-gradient rounded-pill w-100 mt-2" disabled={saving}>
          {saving && <span className="spinner-border spinner-border-sm me-2" />}
          Salvar nova senha
        </button>
        {required && (
          <button type="button" className="btn btn-link btn-sm w-100 mt-2 text-secondary" onClick={logout}>
            Sair
          </button>
        )}
      </form>
    </AuthCard>
  )
}
