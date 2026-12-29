import type { TimesheetEmployee } from '../types/timesheet.ts'
import { rateOn } from './rates.ts'
import { daysOfMonth, today, weekdayOf } from './time.ts'

/** Days the employee is expected to work: Monday to Friday, up to today, once they have a rate. */
export function expectedDays(employee: TimesheetEmployee, month: string) {
  if (!employee.active || employee.dailyMinutes === 0) return []
  const limit = today()
  return daysOfMonth(month).filter(
    (date) => date <= limit && !weekdayOf(date).weekend && rateOn(employee.rates, date) !== null,
  )
}

/** Expected days with nothing saved yet. They come prefilled in the form, but only count after saving. */
export function pendingDays(employee: TimesheetEmployee, month: string) {
  return expectedDays(employee, month).filter((date) => !employee.days.some((d) => d.date === date))
}
