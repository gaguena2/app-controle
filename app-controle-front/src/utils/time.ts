/** 510 => "8:30" */
export function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

/**
 * Accepts "8", "8:30", "8h30" and quarter-hour decimals ("8,5", "8.25"). Returns null when invalid.
 * Other decimals are refused on purpose: "8,30" could mean 8h30 or 8.3 hours, and this is someone's pay.
 */
export function parseHours(text: string) {
  const clean = text.trim().toLowerCase()
  const time = /^(\d{1,2})(?:[:h](\d{2})?)?$/.exec(clean)
  const decimal = /^(\d{1,2})[.,](0|00|25|5|50|75)$/.exec(clean)
  let minutes: number
  if (time) {
    if (Number(time[2] ?? 0) > 59) return null
    minutes = Number(time[1]) * 60 + Number(time[2] ?? 0)
  } else if (decimal) {
    minutes = Number(`${decimal[1]}.${decimal[2]}`) * 60
  } else {
    return null
  }
  return minutes <= 24 * 60 ? minutes : null
}

/** Today as YYYY-MM-DD, in local time */
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function currentMonth() {
  return today().slice(0, 7)
}

export function addMonths(month: string, count: number) {
  const [year, number] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, number - 1 + count, 1))
  return date.toISOString().slice(0, 7)
}

/** Every date of a month, as YYYY-MM-DD */
export function daysOfMonth(month: string) {
  const [year, number] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function weekdayOf(date: string) {
  const index = new Date(`${date}T00:00:00Z`).getUTCDay()
  return { label: WEEKDAYS[index], weekend: index === 0 || index === 6 }
}
