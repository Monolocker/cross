import { describe, expect, it } from 'vitest'
import type { BookSummary, OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry, Venue } from '../../types/venue'
import { bestNoAsk, crossVenueView, formatGap, gapTone, groupByMarket } from './crossVenue'

// Only the fields crossVenue reads; the rest of OutcomeMarket is irrelevant here.
function market(id: string, book: BookSummary | null, price: number | null = 0.4): OutcomeMarket {
  return { id, book, sides: [{ index: 0, label: 'Yes', coin: `#${id}0`, price }] } as OutcomeMarket
}

function book(quality: BookSummary['quality'], bid: number | null, ask: number | null): BookSummary {
  return { quality, source: 'sweep', bid, ask, spread: null, checkedAt: null }
}

function entry(marketId: string, venue: Venue, bid: number | null, ask: number | null): ElsewhereEntry {
  return {
    link: {
      id: 1,
      marketId,
      venue,
      externalId: `${venue}-${marketId}`,
      matchLevel: venue === 'kalshi' ? 'comparable' : 'identical',
      note: venue === 'kalshi' ? 'Differs at the edges' : '',
      createdAt: '2026-12-01T00:00:00Z',
    },
    quote: {
      venue,
      externalId: `${venue}-${marketId}`,
      title: 'Same event',
      sideLabel: 'Yes',
      bid,
      ask,
      price: null,
      status: 'active',
      closesAt: null,
      rules: '',
      fetchedAt: '2026-12-01T00:00:00Z',
    },
    error: null,
  }
}

describe('cross-venue view (redesign)', () => {
  it('finds the cheapest ask and the gap across venues', () => {
    const view = crossVenueView(market('7', book('tight', 0.38, 0.39)), [
      entry('7', 'polymarket', 0.375, 0.385),
      entry('7', 'kalshi', 0.36, 0.37),
    ])
    expect(view.best?.venue).toBe('kalshi')
    expect(view.gap).toBeCloseTo(0.02)
    expect(view.linked).toBe(2)
    expect(view.quotes.map((quote) => quote.venue)).toEqual(['hyperliquid', 'polymarket', 'kalshi'])
  })

  it('ignores an unreliable Hyperliquid book', () => {
    const view = crossVenueView(market('8', book('unreliable', 0.01, 0.99)), [entry('8', 'polymarket', 0.4, 0.42)])
    expect(view.quotes[0].ask).toBeNull()
    expect(view.best?.venue).toBe('polymarket')
    expect(view.gap).toBeNull() // only one usable ask
  })

  it('has no gap without links', () => {
    const view = crossVenueView(market('9', book('tight', 0.5, 0.51)), undefined)
    expect(view.best?.venue).toBe('hyperliquid')
    expect(view.gap).toBeNull()
    expect(view.linked).toBe(0)
  })

  it('prices the No side from the best Yes bid', () => {
    const view = crossVenueView(market('7', book('tight', 0.38, 0.39)), [entry('7', 'polymarket', 0.4, 0.41)])
    expect(bestNoAsk(view)).toEqual({ venue: 'polymarket', ask: 0.6 })
  })

  it('groups links by market and grades gaps', () => {
    const grouped = groupByMarket([entry('1', 'polymarket', 0.1, 0.2), entry('2', 'kalshi', 0.1, 0.2), entry('1', 'kalshi', 0.1, 0.2)])
    expect(grouped.get('1')).toHaveLength(2)
    expect(grouped.get('2')).toHaveLength(1)
    expect(gapTone(0.035)).toBe('large')
    expect(gapTone(0.02)).toBe('notable')
    expect(gapTone(0.005)).toBe('small')
    expect(formatGap(0.02)).toBe('2.0¢')
  })
})