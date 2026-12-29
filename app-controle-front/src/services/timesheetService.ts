import { api } from './api.ts'
import type { Timesheet } from '../types/timesheet.ts'

export const timesheetService = {
  get(month: string) {
    return api<Timesheet>(`/timesheets/${month}`)
  },
  /** Replaces the days of one employee in the month. Returns the updated month. */
  saveDays(month: string, employeeId: string, days: { date: string; minutes: number }[]) {
    return api<Timesheet>(`/timesheets/${month}/employees/${employeeId}`, { method: 'PUT', body: JSON.stringify({ days }) })
  },
}
