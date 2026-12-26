export type Client = {
  id: string
  name: string
  email: string
  phone: string | null
  document: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export type ClientInput = {
  name: string
  email: string
  phone: string | null
  document: string | null
  active: boolean
}

export type Paginated<T> = {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}
