import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { dayOfMonth, mandatesDue, type MandateLike } from '../src/lib/due.js'
import { monthlyPeriodEnd, gymDate } from '../src/lib/period.js'
import { applyResults, type NetcashResultRow } from '../src/lib/result.js'
import { verifySignature } from '../src/lib/signature.js'

const mandate = (ref: string, day: number, active = true): MandateLike => ({ memberId: `m-${ref}`, branchId: 'b1', reference: ref, amountCents: 45000, dayOfMonth: day, active })

describe('mandatesDue', () => {
  it('picks active mandates whose collection day matches the date', () => {
    const ms = [mandate('a', 1), mandate('b', 15), mandate('c', 1, false), mandate('d', 1)]
    expect(mandatesDue(ms, '2026-10-01').map((m) => m.reference)).toEqual(['a', 'd'])
    expect(mandatesDue(ms, '2026-10-15').map((m) => m.reference)).toEqual(['b'])
    expect(mandatesDue(ms, '2026-10-20')).toEqual([])
  })
  it('reads the day of month', () => expect(dayOfMonth('2026-10-07')).toBe(7))
})

describe('verifySignature', () => {
  const secret = 'shhh'
  const body = '{"results":[]}'
  const good = createHmac('sha256', secret).update(body, 'utf8').digest('hex')
  it('accepts a correct HMAC', () => expect(verifySignature(body, good, secret)).toBe(true))
  it('is case-insensitive on the hex', () => expect(verifySignature(body, good.toUpperCase(), secret)).toBe(true))
  it('rejects a wrong signature', () => expect(verifySignature(body, 'deadbeef', secret)).toBe(false))
  it('rejects a tampered body', () => expect(verifySignature(body + ' ', good, secret)).toBe(false))
  it('rejects empty inputs', () => {
    expect(verifySignature(body, '', secret)).toBe(false)
    expect(verifySignature(body, good, '')).toBe(false)
  })
})

describe('applyResults', () => {
  const refToMember = { a: 'm1', b: 'm2' }
  it('maps paid → clear block, failed → block; drops unknown refs', () => {
    const rows: NetcashResultRow[] = [
      { reference: 'a', amountCents: 45000, outcome: 'paid' },
      { reference: 'b', amountCents: 45000, outcome: 'failed', reason: 'Insufficient funds' },
      { reference: 'z', amountCents: 45000, outcome: 'failed' },
    ]
    const applied = applyResults(rows, refToMember)
    expect(applied).toEqual([
      { memberId: 'm1', outcome: 'paid', amountCents: 45000, reason: '', block: false },
      { memberId: 'm2', outcome: 'failed', amountCents: 45000, reason: 'Insufficient funds', block: true },
    ])
  })
})

describe('monthlyPeriodEnd', () => {
  it('matches the access-rule month maths (inclusive end)', () => {
    expect(monthlyPeriodEnd('2026-10-01')).toBe('2026-10-31')
    expect(monthlyPeriodEnd('2026-10-15')).toBe('2026-11-14')
    expect(monthlyPeriodEnd('2027-01-31')).toBe('2027-02-27')
    expect(monthlyPeriodEnd('2028-01-31')).toBe('2028-02-28')
  })
})

describe('gymDate', () => {
  it('rolls over at 22:00 UTC (midnight SAST)', () => {
    expect(gymDate(new Date('2026-10-07T21:59:59Z'))).toBe('2026-10-07')
    expect(gymDate(new Date('2026-10-07T22:00:00Z'))).toBe('2026-10-08')
  })
})
