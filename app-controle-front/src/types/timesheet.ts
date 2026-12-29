// 0 minutes is an absence. A day not filled in yet is not in the list
export type TimesheetDay = { date: string; minutes: number; hourlyRate: number | null; amount: number }

export type TimesheetEmployee = {
  id: string
  name: string
  active: boolean
  dailyMinutes: number
  rates: { startDate: string; hourlyRate: number }[] // in force during the month, oldest first
  days: TimesheetDay[]
  totalMinutes: number
  firstHalfAmount: number
  secondHalfAmount: number
  totalAmount: number
}

export type Timesheet = {
  month: string // YYYY-MM
  employees: TimesheetEmployee[]
  totalMinutes: number
  firstHalfAmount: number
  secondHalfAmount: number
  totalAmount: number
}
