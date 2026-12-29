type Rate = { startDate: string; hourlyRate: number };

/** The rate in force on a date (YYYY-MM-DD), or null if none had started yet. */
export function rateOn(rates: Rate[], date: string): number | null {
  const started = rates.filter((rate) => rate.startDate <= date).sort((a, b) => b.startDate.localeCompare(a.startDate));
  return started[0]?.hourlyRate ?? null;
}

/** In cents, so that amounts can be summed without floating point errors. */
export function payInCents(minutes: number, hourlyRate: number) {
  return Math.round((minutes * Math.round(hourlyRate * 100)) / 60);
}
