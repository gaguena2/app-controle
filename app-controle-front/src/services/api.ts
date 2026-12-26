import { tokenStorage } from './token.ts'

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api').replace(/\/$/, '')

export type FieldError = { field: string; message: string }

export class ApiError extends Error {
  status: number
  details: FieldError[]
  code?: string

  constructor(status: number, message: string, details: FieldError[] = [], code?: string) {
    super(message)
    this.status = status
    this.details = details
    this.code = code
  }
}

// Avisa o AuthContext quando a API recusa o token (expirado, usuário desativado...)
let unauthorizedHandler = () => {}
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
  return () => {
    unauthorizedHandler = () => {}
  }
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const token = tokenStorage.get()
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique se ela está rodando.')
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    // Se o token já foi trocado, este 401 é de uma requisição antiga
    if (res.status === 401 && token && token === tokenStorage.get()) unauthorizedHandler()
    throw new ApiError(res.status, body?.error ?? `Erro ${res.status}`, body?.details ?? [], body?.code)
  }
  return res
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await request(path, init)
  if (res.status === 204) return undefined as T
  return (await res.json().catch(() => null)) as T
}

export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path, {})).blob()
}
