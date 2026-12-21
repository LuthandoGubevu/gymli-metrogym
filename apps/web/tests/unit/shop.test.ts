import { describe, expect, it } from 'vitest'
import { isLowStock, saleItemCount, type SaleLine } from '../../src/lib/types'

const line = (qty: number, priceCents = 1500): SaleLine => ({ productId: 'p', name: 'Water', sku: 'W', priceCents, qty, lineCents: priceCents * qty })

describe('saleItemCount', () => {
  it('adds up the quantities across lines', () => {
    expect(saleItemCount({ lines: [line(1), line(3), line(2)] })).toBe(6)
  })
  it('is zero for an empty basket', () => {
    expect(saleItemCount({ lines: [] })).toBe(0)
  })
})

describe('isLowStock', () => {
  it('is true at or below the threshold', () => {
    expect(isLowStock({ stockQty: 5, lowStockAt: 5 })).toBe(true)
    expect(isLowStock({ stockQty: 2, lowStockAt: 5 })).toBe(true)
  })
  it('is false above the threshold', () => {
    expect(isLowStock({ stockQty: 6, lowStockAt: 5 })).toBe(false)
  })
  it('never warns when the threshold is 0', () => {
    expect(isLowStock({ stockQty: 0, lowStockAt: 0 })).toBe(false)
  })
})

describe('sale line maths', () => {
  it('line total is unit price times quantity', () => {
    expect(line(3, 1500).lineCents).toBe(4500)
  })
})
