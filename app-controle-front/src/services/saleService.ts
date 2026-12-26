import { api } from './api.ts'
import type { Sale, SaleInput } from '../types/sale.ts'

export const saleService = {
  list(clientId: string) {
    return api<Sale[]>(`/clients/${clientId}/sales`)
  },
  create(clientId: string, input: SaleInput) {
    return api<Sale>(`/clients/${clientId}/sales`, { method: 'POST', body: JSON.stringify(input) })
  },
  update(clientId: string, id: string, input: SaleInput) {
    return api<Sale>(`/clients/${clientId}/sales/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  remove(clientId: string, id: string) {
    return api<void>(`/clients/${clientId}/sales/${id}`, { method: 'DELETE' })
  },
}
