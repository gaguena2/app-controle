export type EmployeeRate = { id?: string; startDate: string; hourlyRate: number } // startDate: YYYY-MM-DD

export type Employee = {
  id: string
  name: string
  active: boolean
  dailyMinutes: number // usual working time, prefills the timesheet
  rates: EmployeeRate[] // newest first
  createdAt: string
  updatedAt: string
}

export type EmployeeInput = { name: string; active: boolean; dailyMinutes: number; rates: EmployeeRate[] }
