import { ApiError, api, apiBlob } from './api.ts'
import type { ImportResult, InvoiceData } from '../types/sale.ts'
import type { Invoice } from '../types/invoice.ts'

const MAX_INVOICE_SIZE = 10 * 1024 * 1024 // mesmo limite da API

export function uploadErrorMessage(err: unknown) {
  if (!(err instanceof ApiError)) return 'erro inesperado'
  if (err.code === 'INVALID_PDF') return 'não é um PDF válido'
  if (err.code === 'FILE_TOO_LARGE') return 'passa de 10 MB'
  if (err.code === 'ACCESS_KEY_IN_USE') return 'esta nota já está cadastrada'
  if (err.code === 'DIGITABLE_LINE_IN_USE') return 'este boleto já está cadastrado'
  return err.message
}

export function checkSize(file: File) {
  if (file.size > MAX_INVOICE_SIZE) throw new ApiError(413, 'File too large', [], 'FILE_TOO_LARGE')
}

export const invoiceService = {
  list(clientId: string) {
    return api<Invoice[]>(`/clients/${clientId}/invoices`)
  },
  upload(clientId: string, file: File) {
    const qs = new URLSearchParams({ fileName: file.name })
    return api<Invoice>(`/clients/${clientId}/invoices?${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf' },
      body: file,
    })
  },
  /** Acha ou cadastra o cliente e gera a venda. Se faltar algo, não grava nada. */
  import(file: File) {
    const qs = new URLSearchParams({ fileName: file.name })
    return api<ImportResult>(`/invoices/import?${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf' },
      body: file,
    })
  },
  file(clientId: string, id: string) {
    return apiBlob(`/clients/${clientId}/invoices/${id}/file`)
  },
  data(clientId: string, id: string) {
    return api<InvoiceData>(`/clients/${clientId}/invoices/${id}/data`)
  },
  remove(clientId: string, id: string) {
    return api<void>(`/clients/${clientId}/invoices/${id}`, { method: 'DELETE' })
  },
}
