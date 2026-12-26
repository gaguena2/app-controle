import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, onUnauthorized } from '../services/api.ts'
import { authService } from '../services/authService.ts'
import { tokenStorage } from '../services/token.ts'
import type { Session, User } from '../types/user.ts'

type Ctx = {
  user: User | null
  loading: boolean
  loadError: string // a API não respondeu: a sessão pode continuar válida
  expired: boolean
  retry: () => void
  startSession: (session: Session) => void
  setUser: (user: User) => void
  logout: () => void
}

const AuthContext = createContext<Ctx | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => !!tokenStorage.get())
  const [loadError, setLoadError] = useState('')
  const [expired, setExpired] = useState(false)

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setExpired(false)
  }, [])

  const startSession = useCallback((session: Session) => {
    tokenStorage.set(session.token)
    setUser(session.user)
    setExpired(false)
  }, [])

  const retry = useCallback(async () => {
    if (!tokenStorage.get()) return
    setLoading(true)
    setLoadError('')
    try {
      setUser(await authService.me())
    } catch (err) {
      // no 401 o onUnauthorized já encerrou a sessão
      if (!(err instanceof ApiError && err.status === 401)) {
        setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar a sessão.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(
    () =>
      onUnauthorized(() => {
        logout()
        setExpired(true)
      }),
    [logout],
  )

  useEffect(() => {
    retry()
  }, [retry])

  const value = useMemo(
    () => ({ user, loading, loadError, expired, retry, startSession, setUser, logout }),
    [user, loading, loadError, expired, retry, startSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
