import { describe, expect, it } from 'vitest'
import type { VenueCost } from '../../types/execution'
import { venueVerdict } from './venueVerdict'

function row(venue: VenueCost['venue'], breakEven: number | null, extra: Partial<VenueCost> = {}): VenueCost {
  return {
    venue,
    externalId: venue === 'hyperliquid' ? null : 'X',
    title: '',
    matchLevel: venue === 'hyperliquid' ? null : 'identical',
    filled: 500,
    unfilled: 0,
    bestAsk: 0.38,
    mid: 0.375,
    averagePrice: 0.381,
    slippage: 0.001,
    feeNow: 0,
    feeIfWins: 0,
    costPerContract: breakEven,
    breakEven,
    feeBasis: '',
    warnings: [],
    bookTime: null,
    error: null,
    ...extra,
  }
}

describe('venueVerdict', () => {
  it('leads with another venue and says what it saves against Hyperliquid, and the lowest-ask trap', () => {
    const verdict = venueVerdict(
      [row('hyperliquid', 0.3934), row('polymarket', 0.3881), row('kalshi', 0.395, { bestAsk: 0.37 })],
      500,
      'Yes',
      false,
    )
    expect(verdict.lead).toEqual({ venue: 'polymarket', label: 'Cheapest for 500 Yes', breakEven: 0.3881, cheapest: true })
    expect(verdict.sentence).toBe(
      '0.53¢ less than Hyperliquid per contract. Kalshi shows the lowest ask, but fees and depth erase it at this size.',
    )
    expect(verdict.warn).toBe(false)
  })

  it('names the next cheapest when Hyperliquid wins, with the walk when slippage is high', () => {
    const verdict = venueVerdict(
      [row('hyperliquid', 0.1, { bestAsk: 0.0769, averagePrice: 0.0966, slippage: 0.0197 }), row('polymarket', 0.12)],
      500,
      'Yes',
      false,
    )
    expect(verdict.lead?.venue).toBe('hyperliquid')
    expect(verdict.sentence).toBe(
      '2.00¢ less than Polymarket, the next cheapest per contract. Filling 500 Yes walks the book from 7.69¢ to a 9.66¢ average.',
    )
  })

  it('shows a lone Hyperliquid break-even without calling it cheapest', () => {
    const verdict = venueVerdict([row('hyperliquid', 0.16)], 500, 'No', false)
    expect(verdict.lead).toEqual({ venue: 'hyperliquid', label: 'Only venue quoting 500 No', breakEven: 0.16, cheapest: false })
    expect(verdict.sentence).toBe('Link it to Polymarket or Kalshi to compare costs.')
  })

  it('has no lead when no two venues fill the whole size', () => {
    const verdict = venueVerdict([row('hyperliquid', 0.4, { unfilled: 100 }), row('polymarket', 0.39)], 500, 'Yes', false)
    expect(verdict.lead).toBeNull()
    expect(verdict.sentence).toMatch(/^No two venues can fill all 500 Yes/)
  })

  it('warns on an unreliable Hyperliquid book and leads with a venue that fills', () => {
    const one = venueVerdict([row('hyperliquid', 0.9863, { averagePrice: 0.98 }), row('polymarket', 0.4)], 500, 'Yes', true)
    expect(one.warn).toBe(true)
    expect(one.lead).toEqual({ venue: 'polymarket', label: 'Fills all 500 Yes', breakEven: 0.4, cheapest: false })
    expect(one.sentence).toBe("Hyperliquid's book has no reliable price: filling 500 Yes there would average 98.00¢ and break even at 98.63¢.")

    const two = venueVerdict([row('hyperliquid', 0.9), row('polymarket', 0.4), row('kalshi', 0.41)], 500, 'Yes', true)
    expect(two.lead).toMatchObject({ venue: 'polymarket', label: 'Cheapest for 500 Yes', cheapest: true })

    const alone = venueVerdict([row('hyperliquid', 0.9)], 500, 'Yes', true)
    expect(alone.lead).toBeNull()
    expect(alone.sentence).toMatch(/Link it to Polymarket or Kalshi to compare costs/)
    expect(alone.invite).toBe(true)
  })
})
