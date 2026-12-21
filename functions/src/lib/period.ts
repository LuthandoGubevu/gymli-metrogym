/**
 * Period maths for a monthly debit collection. Mirrors apps/web/src/lib/access.ts periodEnd
 * (months): add N months, clamp the day to the month end, then subtract one day (inclusive end).
 * Kept in sync with shared/test-vectors/access-rules.json.
 */
export function monthlyPeriodEnd(startISO: string, months = 1): string {
  const [y, m, d] = startISO.split('-').map(Number)
  let ny = y
  let nm = m + months
  while (nm > 12) {
    nm -= 12
    ny += 1
  }
  const daysInTargetMonth = new Date(Date.UTC(ny, nm, 0)).getUTCDate()
  const clampedDay = Math.min(d, daysInTargetMonth)
  const end = new Date(Date.UTC(ny, nm - 1, clampedDay))
  end.setUTCDate(end.getUTCDate() - 1)
  return end.toISOString().slice(0, 10)
}

/** Gym calendar date (Africa/Johannesburg, UTC+2, no DST) for an instant. */
export function gymDate(instant: Date = new Date()): string {
  const shifted = new Date(instant.getTime() + 2 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 10)
}
