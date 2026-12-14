import { describe, expect, it } from 'vitest'
import { positionTotals } from './positionTotals'

describe('positionTotals', () => {
  it('distinguishes an unavailable response from an empty account', () => {
    expect(positionTotals(undefined)).toEqual({ value: null, pnl: null, unpriced: 0 })
    expect(positionTotals([])).toEqual({ value: 0, pnl: null, unpriced: 0 })
  })

  it('leaves the total unknown when every mark is missing', () => {
    expect(positionTotals([{ value: null, pnl: null }])).toEqual({ value: null, pnl: null, unpriced: 1 })
  })

  it('keeps real zeros and counts the positions left out of a partial total', () => {
    expect(positionTotals([{ value: 0, pnl: 0 }])).toEqual({ value: 0, pnl: 0, unpriced: 0 })
    expect(positionTotals([
      { value: 25, pnl: -10 },
      { value: null, pnl: null },
      { value: 50, pnl: 7 },
    ])).toEqual({ value: 75, pnl: -3, unpriced: 1 })
  })
})
