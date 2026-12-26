export type User = {
  id: string
  name: string
  username: string
  mustChangePassword: boolean
  active: boolean
  createdAt: string
  updatedAt: string
}

export type UserInput = {
  name: string
  username: string
  active: boolean
  password?: string // provisória; na edição, só vai quando for redefinir
}

export type Session = { token: string; user: User }
