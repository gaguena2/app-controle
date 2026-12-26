export type PersonType = 'PF' | 'PJ'

export type AddressInput = {
  id?: string // ausente em endereço novo
  street: string
  number: string
  complement: string | null
  district: string
  city: string
  state: string
  zipCode: string
  cityIbgeCode: string | null
  isPrimary: boolean
}

export type Address = AddressInput & { id: string; createdAt: string; updatedAt: string }

export type ClientInput = {
  name: string
  email: string | null
  phone: string | null
  personType: PersonType
  document: string | null
  municipalRegistration: string | null
  active: boolean
  addresses: AddressInput[]
}

export type Client = Omit<ClientInput, 'personType' | 'addresses'> & {
  id: string
  personType: PersonType | null // null em cadastros antigos
  addresses: Address[]
  createdAt: string
  updatedAt: string
}

export type Paginated<T> = {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}
