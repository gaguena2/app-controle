import { formatMoney } from './format.ts'

/** "R$ 40,00" or, when it changed during the month, "R$ 40,00 → R$ 45,00 (dia 16)" */
export function formatRates(rates: { startDate: string; hourlyRate: number }[]) {
  if (rates.length === 0) return 'sem valor'
  return rates
    .map((r, i) => (i === 0 ? formatMoney(r.hourlyRate) : `${formatMoney(r.hourlyRate)} (dia ${Number(r.startDate.slice(8))})`))
    .join(' → ')
}

type Rate = { startDate: string; hourlyRate: number }

/** The rate in force on a date, or null if none had started yet */
export function rateOn(rates: Rate[], date: string) {
  const started = rates.filter((r) => r.startDate <= date).sort((a, b) => b.startDate.localeCompare(a.startDate))
  return started[0]?.hourlyRate ?? null
}

/** Preview of what the API calculates (utils/pay.ts), with the same rounding. In cents */
export function payInCents(minutes: number, hourlyRate: number) {
  return Math.round((minutes * Math.round(hourlyRate * 100)) / 60)
}
