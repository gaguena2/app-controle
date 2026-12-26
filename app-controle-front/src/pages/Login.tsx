import { useState, type FormEvent } from 'react'
import AuthCard from '../components/AuthCard.tsx'
import { useAuth } from '../contexts/AuthContext.tsx'
import { ApiError } from '../services/api.ts'
import { authService } from '../services/authService.ts'

export default function Login() {
  const { startSession, expired } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Informe o usuário e a senha.')
      return
    }
    setSaving(true)
    setError('')
    try {
      startSession(await authService.login(username.trim(), password))
    } catch (err) {
      const status = err instanceof ApiError ? err.status : -1
      if (status === 401 || status === 400) setError('Usuário ou senha inválidos.')
      else setError(err instanceof ApiError ? err.message : 'Erro inesperado ao entrar.')
      setSaving(false)
    }
  }

  return (
    <AuthCard title="App Controle" subtitle="Entre para acessar o sistema.">
      <form onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert-danger py-2 small" role="alert">{error}</div>
        ) : (
          expired && <div className="alert alert-warning py-2 small">Sua sessão terminou. Entre novamente.</div>
        )}
        <div className="mb-3">
          <label htmlFor="l-username" className="form-label small text-secondary">Usuário</label>
          <input
            id="l-username"
            className="form-control"
            value={username}
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="l-password" className="form-label small text-secondary">Senha</label>
          <input
            id="l-password"
            type="password"
            className="form-control"
            value={password}
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-gradient rounded-pill w-100" disabled={saving}>
          {saving && <span className="spinner-border spinner-border-sm me-2" />}
          Entrar
        </button>
      </form>
    </AuthCard>
  )
}
