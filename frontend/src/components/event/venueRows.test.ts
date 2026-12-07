import { describe, expect, it } from 'vitest'
import type { VenueCost } from '../../types/execution'
import { NO_SIDE_UNAVAILABLE, comparableRows, isHighSlippage, isOldBook, isUnavailableRow, perContract } from './venueRows'

const row = (error: string | null) => ({ venue: 'polymarket', error }) as VenueCost

describe('isUnavailableRow', () => {
  it('marks the backend’s No-side message as unavailable', () => {
    expect(isUnavailableRow(row(NO_SIDE_UNAVAILABLE))).toBe(true)
  })
  it('leaves real failures and priced rows alone', () => {
    expect(isUnavailableRow(row('Polymarket timed out'))).toBe(false)
    expect(isUnavailableRow(row(null))).toBe(false)
  })
})

describe('isOldBook', () => {
  const now = Date.parse('2026-12-04T21:40:00Z')
  it('flags books over a minute old', () => {
    expect(isOldBook('2026-12-04T21:38:59Z', now)).toBe(true)
    expect(isOldBook('2026-12-04T21:39:30Z', now)).toBe(false)
    expect(isOldBook(null, now)).toBe(false)
    expect(isOldBook('not a time', now)).toBe(false)
  })
})

describe('comparableRows', () => {
  const venues = [{ venue: 'hyperliquid' }, { venue: 'kalshi' }] as VenueCost[]
  it('drops Hyperliquid only when its book is unreliable', () => {
    expect(comparableRows(venues, true).map((cost) => cost.venue)).toEqual(['kalshi'])
    expect(comparableRows(venues, false)).toBe(venues)
  })
})

describe('isHighSlippage', () => {
  const fill = (bestAsk: number | null, slippage: number | null, error: string | null = null) =>
    ({ venue: 'hyperliquid', bestAsk, slippage, error }) as VenueCost

  it('flags a walk of at least 1¢', () => {
    expect(isHighSlippage(fill(0.6, 0.01))).toBe(true)
    expect(isHighSlippage(fill(0.6, 0.0099))).toBe(false)
  })
  it('flags a walk of at least 10% of the best ask on a cheap outcome', () => {
    expect(isHighSlippage(fill(0.05, 0.005))).toBe(true)
    expect(isHighSlippage(fill(0.05, 0.004))).toBe(false)
  })
  it('flags the wide-book case from the critique (7.69¢ → 9.66¢)', () => {
    expect(isHighSlippage(fill(0.0769, 0.0197))).toBe(true)
  })
  it('ignores rows with no slippage or an error', () => {
    expect(isHighSlippage(fill(0.5, null))).toBe(false)
    expect(isHighSlippage(fill(0.5, 0.05, 'timed out'))).toBe(false)
  })
})

describe('perContract', () => {
  it('spreads a dollar total over the contracts filled', () => {
    expect(perContract(5.17, 500)).toBeCloseTo(0.01034)
    expect(perContract(0, 500)).toBe(0)
  })

  it('is null when nothing filled', () => {
    expect(perContract(0.7, 0)).toBeNull()
  })
})
