import type { Invoice } from './invoice.ts'

// Os campos seguem a NFS-e
export type SaleData = {
  saleDate: string // competência, AAAA-MM-DD
  description: string
  serviceCode: string | null
  invoiceNumber: string | null
  accessKey: string | null
  amount: number
  issAmount: number | null
  netAmount: number
  issuedAt: string | null // AAAA-MM-DDTHH:mm:ss
  dpsNumber: string | null
  dpsSeries: string | null
  serviceName: string | null
  nbsCode: string | null
  serviceLocation: string | null
  issLocation: string | null
  issBase: number | null
  issRate: number | null // %
  issWithheld: boolean | null
  irrfAmount: number | null
  socialSecurityAmount: number | null
  socialContributionsAmount: number | null
  pisAmount: number | null
  cofinsAmount: number | null
  unconditionalDiscount: number | null
  conditionalDiscount: number | null
  totalWithheld: number | null
  ibsCbsAmount: number | null
}

export type SaleInput = SaleData & { invoiceId: string | null }

export type Sale = SaleData & {
  id: string
  invoice: Invoice | null
  createdAt: string
  updatedAt: string
}

type Nullable<T> = { [K in keyof T]: T[K] | null }

// Tomador da nota. null = não encontrado
export type InvoiceCustomer = {
  name: string | null
  document: string | null
  email: string | null
  phone: string | null
  municipalRegistration: string | null
  address: Nullable<{
    street: string
    number: string
    complement: string
    district: string
    city: string
    state: string
    zipCode: string
    cityIbgeCode: string
  }>
}

// O que a API conseguiu ler do PDF
export type InvoiceData = Nullable<SaleData> & { customer: InvoiceCustomer | null }

export type ImportResult =
  | {
      status: 'created'
      client: { id: string; name: string }
      clientCreated: boolean
      emailInUse: boolean // o e-mail da nota já é de outro cliente e ficou de fora
      sale: { id: string; amount: number; invoiceNumber: string | null }
    }
  | { status: 'incomplete'; data: InvoiceData; client: { id: string; name: string } | null }
