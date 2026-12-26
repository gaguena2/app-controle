import { api } from './api.ts'
import type { Client, ClientInput, Paginated } from '../types/client.ts'

export const clientService = {
  list(params: { page: number; limit: number; search?: string }) {
    const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
    if (params.search) qs.set('search', params.search)
    return api<Paginated<Client>>(`/clients?${qs}`)
  },
  get(id: string) {
    return api<Client>(`/clients/${id}`)
  },
  create(input: ClientInput) {
    return api<Client>('/clients', { method: 'POST', body: JSON.stringify(input) })
  },
  update(id: string, input: ClientInput) {
    return api<Client>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  remove(id: string) {
    return api<void>(`/clients/${id}`, { method: 'DELETE' })
  },
}
