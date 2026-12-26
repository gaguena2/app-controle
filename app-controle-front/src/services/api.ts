const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api').replace(/\/$/, '')

export type FieldError = { field: string; message: string }

export class ApiError extends Error {
  status: number
  details: FieldError[]

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message)
    this.status = status
    this.details = details
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique se ela está rodando.')
  }

  if (res.status === 204) return undefined as T

  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? `Erro ${res.status}`, body?.details ?? [])
  }
  return body as T
}
