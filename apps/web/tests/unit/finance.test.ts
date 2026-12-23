import { describe, expect, it } from 'vitest'
import { incomeSummary, monthlyIncome, salesInRange, salesTotals, stockValue, type PaymentRow } from '../../src/lib/accounts'
import type { Product, Sale, ShopMethod } from '../../src/lib/types'

const sale = (id: string, date: string, totalCents: number, method: ShopMethod = 'cash', deleted = false): Sale => ({
  id, branchId: 'b1', lines: [], totalCents, method, soldBy: { uid: 'u', name: 'x' }, at: 1, date, deleted,
})
const pay = (date: string, amountCents: number | null, method: PaymentRow['method'] = 'cash'): PaymentRow => ({
  id: date + amountCents, memberId: 'm', memberName: 'M', memberNumber: 1, branchId: 'b1', date, time: '08:00', loggedAt: 1,
  loggedBy: { uid: 'u', name: 'x' }, kind: 'months', qty: 1, length: '1 month', start: date, end: date, method, amountCents, isNew: false,
})
const prod = (priceCents: number, stockQty: number): Product => ({ id: 'p', branchId: 'b1', name: 'x', sku: '', priceCents, stockQty, lowStockAt: 0, active: true, createdAt: 0 })

describe('salesTotals', () => {
  it('sums sales and splits by method, ignoring voided', () => {
    const t = salesTotals([sale('1', '2026-10-01', 1500, 'cash'), sale('2', '2026-10-01', 3500, 'card'), sale('3', '2026-10-02', 1000, 'cash', true)])
    expect(t.count).toBe(2)
    expect(t.cents).toBe(5000)
    expect(t.byMethod.cash.cents).toBe(1500)
    expect(t.byMethod.card.cents).toBe(3500)
    expect(t.byMethod.eft.cents).toBe(0)
  })
})

describe('salesInRange', () => {
  it('keeps sales within the range (inclusive) and drops voided', () => {
    const s = [sale('a', '2026-09-30', 100), sale('b', '2026-10-01', 200), sale('c', '2026-10-31', 300), sale('d', '2026-11-01', 400), sale('e', '2026-10-15', 500, 'cash', true)]
    expect(salesInRange(s, '2026-10-01', '2026-10-31').map((x) => x.id)).toEqual(['b', 'c'])
  })
})

describe('stockValue', () => {
  it('is price times quantity, summed, counting stocked lines', () => {
    const v = stockValue([prod(1500, 10), prod(3500, 0), prod(2000, 5)])
    expect(v.cents).toBe(1500 * 10 + 2000 * 5)
    expect(v.items).toBe(15)
    expect(v.lines).toBe(2)
  })
  it('excludes archived (removed) products', () => {
    const v = stockValue([prod(1500, 10), { ...prod(9900, 7), archived: true }])
    expect(v.cents).toBe(1500 * 10)
    expect(v.items).toBe(10)
    expect(v.lines).toBe(1)
  })
})

describe('incomeSummary', () => {
  it('combines memberships and merchandise by method', () => {
    const s = incomeSummary([pay('2026-10-01', 45000, 'eft'), pay('2026-10-02', 8000, 'cash'), pay('2026-10-03', null)], [sale('1', '2026-10-01', 1500, 'cash'), sale('2', '2026-10-01', 3500, 'card')])
    expect(s.membershipCents).toBe(53000)
    expect(s.merchandiseCents).toBe(5000)
    expect(s.totalCents).toBe(58000)
    expect(s.byMethod.cash).toBe(8000 + 1500)
    expect(s.byMethod.eft).toBe(45000)
    expect(s.byMethod.card).toBe(3500)
  })
})

describe('monthlyIncome', () => {
  it('buckets by month, newest first, split by stream', () => {
    const m = monthlyIncome([pay('2026-10-05', 45000), pay('2026-11-02', 45000)], [sale('1', '2026-10-06', 1500), sale('2', '2026-10-20', 2500)])
    expect(m.map((x) => x.month)).toEqual(['2026-11', '2026-10'])
    const oct = m.find((x) => x.month === '2026-10')!
    expect(oct.membershipCents).toBe(45000)
    expect(oct.merchandiseCents).toBe(4000)
    expect(oct.totalCents).toBe(49000)
  })
})
