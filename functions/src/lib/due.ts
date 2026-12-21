/**
 * Pure helpers for debit-order collection runs. No Firebase imports, so they are easy to test.
 */

export interface MandateLike {
  memberId: string
  branchId: string | null
  reference: string
  amountCents: number
  /** Day of the month the collection runs (1–28). */
  dayOfMonth: number
  active: boolean
}

/** Day-of-month (1–31) for a gym date "YYYY-MM-DD". */
export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10))
}

/**
 * Active mandates that should be collected on `date`. Mandates are capped at day 28 when they
 * are created, so every month has the day and there is no month-end ambiguity.
 */
export function mandatesDue(mandates: readonly MandateLike[], date: string): MandateLike[] {
  const day = dayOfMonth(date)
  return mandates.filter((m) => m.active && m.dayOfMonth === day)
}
