import { describe, expect, it } from 'vitest'
import type { VenueCost } from '../../types/execution'
import { NO_SIDE_UNAVAILABLE, isUnavailableRow } from './venueRows'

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
