import { describe, expect, it } from 'vitest'
import sports from '../../../tests/fixtures/backend/markets_53183_execution__size-500.json'
import crypto from '../../../tests/fixtures/backend/markets_53902_execution__size-500.json'
import type { VenueCost } from '../../types/execution'
import { lowestBreakEvens } from './breakEven'

const hl = sports.venues[0] as VenueCost
const pm: VenueCost = { ...hl, venue: 'polymarket', breakEven: 0.21 }
const ks: VenueCost = { ...hl, venue: 'kalshi', breakEven: 0.19 }

describe('displayed break-even emphasis', () => {
  it('highlights a single full-size quote on non-Buffalo markets without requiring a ranked winner', () => {
    for (const estimate of [sports, crypto]) {
      expect([...lowestBreakEvens(estimate.venues as VenueCost[], estimate.size)]).toEqual(['hyperliquid'])
    }
  })

  it('follows the displayed minimum across venues and sizes, including an older estimate', () => {
    expect([...lowestBreakEvens([pm, ks, hl], 500)]).toEqual(['kalshi'])
    expect([...lowestBreakEvens([hl, pm], 500)]).toEqual(['polymarket'])
    expect([...lowestBreakEvens([{ ...ks, filled: 100 }, { ...pm, filled: 100, breakEven: 0.12 }], 100)]).toEqual(['polymarket'])
  })

  it('highlights both prices when they match at displayed precision', () => {
    expect([...lowestBreakEvens([hl, pm, { ...ks, breakEven: 0.210001 }], 500)]).toEqual(['polymarket', 'kalshi'])
  })

  it('ignores partial, failed, missing and nonfinite numbers and uses the Event fallback when displayed', () => {
    const invalid = [
      { ...ks, filled: 250, unfilled: 250 },
      { ...pm, error: 'failed' },
      { ...hl, breakEven: null, costPerContract: null },
      { ...hl, breakEven: NaN },
    ]
    expect(lowestBreakEvens(invalid, 500).size).toBe(0)
    expect([...lowestBreakEvens([...invalid, { ...hl, breakEven: null }], 500)]).toEqual(['hyperliquid'])
  })
})
