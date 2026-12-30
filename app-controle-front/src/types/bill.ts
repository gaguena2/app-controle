export type Bill = {
  id: string
  supplierName: string
  supplierDocument: string | null
  description: string | null
  documentNumber: string | null
  digitableLine: string | null // digits only
  dueDate: string // YYYY-MM-DD
  amount: number
  paidDate: string | null // null = open
  paidAmount: number | null
  fileName: string | null // null = no PDF
  createdAt: string
  updatedAt: string
}

export type BillInput = {
  supplierName: string
  supplierDocument: string | null
  description: string | null
  documentNumber: string | null
  digitableLine: string | null
  dueDate: string
  amount: number
}

/** What was read from a boleto. Null = not found */
export type BoletoData = {
  supplierName: string | null
  supplierDocument: string | null
  documentNumber: string | null
  digitableLine: string | null
  dueDate: string | null
  amount: number | null
}

// skipped: boletos of the PDF that were already registered
export type BillImportResult =
  | { status: 'created'; bills: Bill[]; skipped: number }
  | { status: 'incomplete'; data: BoletoData[]; skipped: number }

export type BillStatus = 'open' | 'overdue' | 'paid' | 'all'

type Total = { count: number; amount: number }
export type BillSummary = { open: Total; overdue: Total; dueSoon: Total; paidThisMonth: Total }
