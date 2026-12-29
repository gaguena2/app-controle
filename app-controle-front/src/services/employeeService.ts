import { api } from './api.ts'
import type { Paginated } from '../types/client.ts'
import type { Employee, EmployeeInput } from '../types/employee.ts'

export const employeeService = {
  list(params: { page: number; limit: number; search?: string }) {
    const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
    if (params.search) qs.set('search', params.search)
    return api<Paginated<Employee>>(`/employees?${qs}`)
  },
  create(input: EmployeeInput) {
    return api<Employee>('/employees', { method: 'POST', body: JSON.stringify(input) })
  },
  update(id: string, input: EmployeeInput) {
    return api<Employee>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  remove(id: string) {
    return api<void>(`/employees/${id}`, { method: 'DELETE' })
  },
}
