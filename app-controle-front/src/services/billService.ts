import { api, apiBlob } from './api.ts'
import type { Bill, BillImportResult, BillInput, BillStatus, BillSummary } from '../types/bill.ts'
import type { Paginated } from '../types/client.ts'

const pdf = (method: string, file: File) => ({ method, headers: { 'Content-Type': 'application/pdf' }, body: file })

export const billService = {
  list(params: { page: number; limit: number; status: BillStatus; search?: string }) {
    const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit), status: params.status })
    if (params.search) qs.set('search', params.search)
    return api<Paginated<Bill>>(`/bills?${qs}`)
  },
  summary() {
    return api<BillSummary>('/bills/summary')
  },
  create(input: BillInput) {
    return api<Bill>('/bills', { method: 'POST', body: JSON.stringify(input) })
  },
  /** Registers the boletos of a PDF. If something is missing, nothing is saved. */
  import(file: File) {
    return api<BillImportResult>(`/bills/import?${new URLSearchParams({ fileName: file.name })}`, pdf('POST', file))
  },
  update(id: string, input: BillInput) {
    return api<Bill>(`/bills/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  /** null reopens the bill */
  setPayment(id: string, payment: { paidDate: string; paidAmount: number } | null) {
    return api<Bill>(`/bills/${id}`, { method: 'PUT', body: JSON.stringify(payment ?? { paidDate: null, paidAmount: null }) })
  },
  remove(id: string) {
    return api<void>(`/bills/${id}`, { method: 'DELETE' })
  },
  /** Attaches the PDF, replacing the current one */
  uploadFile(id: string, file: File) {
    return api<Bill>(`/bills/${id}/file?${new URLSearchParams({ fileName: file.name })}`, pdf('PUT', file))
  },
  file(id: string) {
    return apiBlob(`/bills/${id}/file`)
  },
}
