import { api } from './api.ts'
import type { Session, User } from '../types/user.ts'

export const authService = {
  login(username: string, password: string) {
    return api<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) })
  },
  me() {
    return api<User>('/auth/me')
  },
  changePassword(currentPassword: string, newPassword: string) {
    return api<Session>('/auth/password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) })
  },
}
