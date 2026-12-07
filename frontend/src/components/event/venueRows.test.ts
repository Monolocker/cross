import { describe, expect, it } from 'vitest'
import type { VenueCost } from '../../types/execution'
import { NO_SIDE_UNAVAILABLE, comparableRows, isOldBook, isUnavailableRow } from './venueRows'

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
