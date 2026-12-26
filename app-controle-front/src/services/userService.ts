import { api } from './api.ts'
import type { Paginated } from '../types/client.ts'
import type { User, UserInput } from '../types/user.ts'

export const userService = {
  list(params: { page: number; limit: number; search?: string }) {
    const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
    if (params.search) qs.set('search', params.search)
    return api<Paginated<User>>(`/users?${qs}`)
  },
  create(input: UserInput) {
    return api<User>('/users', { method: 'POST', body: JSON.stringify(input) })
  },
  update(id: string, input: UserInput) {
    return api<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  remove(id: string) {
    return api<void>(`/users/${id}`, { method: 'DELETE' })
  },
}
