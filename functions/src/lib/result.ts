/**
 * Map a Netcash collection result to per-member effects. Pure (no Firebase), so it is unit-tested.
 *
 * Business rule (CLAUDE.md §3, docs/debit-orders-scope.md):
 *   paid   → clear any debit block; the collected amount becomes a membership payment/period.
 *   failed → block the member at the turnstile until the arrears are cleared.
 */

export type Outcome = 'paid' | 'failed'

export interface NetcashResultRow {
  /** The mandate reference we submitted (maps back to a member). */
  reference: string
  amountCents: number
  outcome: Outcome
  reason?: string
}

export interface AppliedResult {
  memberId: string
  outcome: Outcome
  amountCents: number
  reason: string
  /** True → block the member; false → clear the block. */
  block: boolean
}

/** Resolve result rows to member effects, dropping rows whose reference we do not recognise. */
export function applyResults(rows: readonly NetcashResultRow[], refToMember: Readonly<Record<string, string>>): AppliedResult[] {
  const out: AppliedResult[] = []
  for (const r of rows) {
    const memberId = refToMember[r.reference]
    if (!memberId) continue
    out.push({
      memberId,
      outcome: r.outcome,
      amountCents: r.amountCents,
      reason: (r.reason ?? '').slice(0, 140),
      block: r.outcome === 'failed',
    })
  }
  return out
}
