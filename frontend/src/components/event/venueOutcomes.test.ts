import { describe, expect, it } from 'vitest'
import type { ElsewhereEntry, VenueOutcome, VenueQuote } from '../../types/venue'
import { cheapestQuote, linkedVenuesById, outcomeMid, outcomeVolume, quoteMid, venueSourcesText } from './venueOutcomes'

function quote(venue: 'polymarket' | 'kalshi', bid: number | null, ask: number | null, extra: Partial<VenueQuote> = {}): VenueQuote {
  return {
    venue,
    externalId: `${venue}-1`,
    title: 'Will the San Francisco 49ers win?',
    sideLabel: 'Yes',
    bid,
    ask,
    price: null,
    status: 'active',
    closesAt: null,
    rules: '',
    fetchedAt: '2026-12-09T12:00:00Z',
    ...extra,
  }
}

const niners: VenueOutcome = {
  label: 'San Francisco 49ers',
  quotes: [quote('polymarket', 0.241, 0.242, { volume24h: 1493.88 }), quote('kalshi', 0.24, 0.25, { volume24h: null })],
}

describe('venue-only outcomes', () => {
  it('reads a mid only from a usable book: both sides, at most 10¢ apart', () => {
    expect(quoteMid(quote('kalshi', 0.24, 0.25))).toBeCloseTo(0.245)
    expect(quoteMid(quote('kalshi', 0.2, 0.3))).toBeCloseTo(0.25)
    // One-sided: the last price is not an implied probability.
    expect(quoteMid(quote('polymarket', null, 0.002, { price: 0.001 }))).toBeNull()
    expect(quoteMid(quote('kalshi', 0.01, null, { price: 0.02 }))).toBeNull()
    // Wider than 10¢: unreliable, as on Hyperliquid.
    expect(quoteMid(quote('kalshi', 0.1, 0.31))).toBeNull()
  })

  it('skips a venue whose book is not usable', () => {
    const oneSided: VenueOutcome = { label: 'x', quotes: [quote('polymarket', null, 0.002, { price: 0.001 }), quote('kalshi', 0.01, 0.02)] }
    expect(outcomeMid(oneSided)).toEqual({ mid: expect.closeTo(0.015) as number, venue: 'kalshi' })
    expect(outcomeMid({ label: 'x', quotes: [quote('polymarket', null, 0.002, { price: 0.001 })] })).toBeNull()
  })

  it('leads with the lowest ask', () => {
    expect(cheapestQuote(niners)?.venue).toBe('polymarket')
    const kalshiCheaper: VenueOutcome = { label: 'x', quotes: [quote('polymarket', 0.1, 0.13), quote('kalshi', 0.1, 0.12)] }
    expect(cheapestQuote(kalshiCheaper)?.venue).toBe('kalshi')
    expect(cheapestQuote({ label: 'x', quotes: [quote('kalshi', null, null)] })?.venue).toBe('kalshi')
  })

  it('takes the first venue with a mid, and Polymarket dollar volume only', () => {
    expect(outcomeMid(niners)).toEqual({ mid: expect.closeTo(0.2415) as number, venue: 'polymarket' })
    expect(outcomeVolume(niners)).toBeCloseTo(1493.88)
    expect(outcomeVolume({ label: 'x', quotes: [quote('kalshi', 0.1, 0.2)] })).toBeNull()
  })

  it('lists each outcome’s linked venues, Polymarket first', () => {
    const entry = (marketId: string, venue: 'polymarket' | 'kalshi') =>
      ({ link: { id: 1, marketId, venue, externalId: 'x', matchLevel: 'comparable', note: 'n', createdAt: '' }, quote: null, error: null }) as ElsewhereEntry
    const byId = linkedVenuesById([entry('1488', 'kalshi'), entry('1488', 'polymarket'), entry('1489', 'kalshi')])
    expect(byId.get('1488')).toEqual(['polymarket', 'kalshi'])
    expect(byId.get('1489')).toEqual(['kalshi'])
    expect(byId.get('1490')).toBeUndefined()
  })

  it('names the venues in a header count', () => {
    expect(venueSourcesText([niners])).toBe('on Polymarket and Kalshi')
    expect(venueSourcesText([{ label: 'x', quotes: [quote('kalshi', 0.1, 0.2)] }])).toBe('on Kalshi')
  })
})
