import { describe, expect, it } from 'vitest'
import type { OutcomeMarket } from '../../types/market'
import { eventCrumbs } from './crumbs'
import type { ElsewhereEntry } from '../../types/venue'
import { firstSentence, isOldQuote, quoteTimes } from './eventText'

describe('firstSentence', () => {
  it('keeps the first sentence of a link note', () => {
    expect(
      firstSentence(
        'Same 2026-27 season championship (Kalshi KXSB-27, expected to settle Feb 14, 2027). Edge cases differ: Kalshi resolves on the declared title holder.',
      ),
    ).toBe('Same 2026-27 season championship (Kalshi KXSB-27, expected to settle Feb 14, 2027).')
  })

  it('does not cut at a period inside a number', () => {
    expect(firstSentence('Settles at 2026.5 points. Then more.')).toBe('Settles at 2026.5 points.')
  })

  it('returns a one-sentence or unpunctuated note whole, and "" for none', () => {
    expect(firstSentence('Same market.')).toBe('Same market.')
    expect(firstSentence('no period here')).toBe('no period here')
    expect(firstSentence('  ')).toBe('')
  })
})

function market(overrides: Partial<OutcomeMarket>): OutcomeMarket {
  return { category: null, underlying: null, sport: null, ...overrides } as OutcomeMarket
}

describe('eventCrumbs', () => {
  it('leads a sports market to its category, then its sport', () => {
    const crumbs = eventCrumbs(market({ category: 'sports', sport: 'football/soccer' }))
    expect(crumbs.map((crumb) => crumb.label)).toEqual(['Sports', 'Soccer'])
    expect(crumbs[0].filters).toMatchObject({ category: 'sports', sport: null, asset: null })
    expect(crumbs[1].filters).toMatchObject({ category: 'sports', sport: 'soccer' })
  })

  it('leads a price market to Crypto or Tradfi, then its asset', () => {
    expect(eventCrumbs(market({ category: 'price', underlying: 'BTC' })).map((crumb) => crumb.label)).toEqual([
      'Crypto',
      'BTC',
    ])
    const tradfi = eventCrumbs(market({ category: 'price', underlying: 'xyz:GOLD' }))
    expect(tradfi.map((crumb) => crumb.label)).toEqual(['Tradfi', 'GOLD'])
    expect(tradfi[1].filters).toMatchObject({ category: 'tradfi', asset: 'xyz:GOLD' })
  })

  it('gives Econ no second crumb', () => {
    expect(eventCrumbs(market({ category: 'economics' })).map((crumb) => crumb.label)).toEqual(['Econ'])
  })

  it('labels a market in no category without a link', () => {
    expect(eventCrumbs(market({ category: null }))).toEqual([{ label: 'Uncategorized', filters: null }])
  })
})

describe('quoteTimes', () => {
  const hl = market({ book: { quality: 'tight', source: 'sweep', bid: 0.2, ask: 0.21, spread: 0.01, checkedAt: '2026-12-04T21:38:00Z' } })
  const pm = {
    link: { venue: 'polymarket' },
    quote: { fetchedAt: '2026-12-04T21:39:30Z' },
  } as ElsewhereEntry

  it('takes Hyperliquid from its book check and a linked venue from its quote', () => {
    expect(quoteTimes(hl, [pm], ['polymarket', 'hyperliquid', 'polymarket'])).toEqual([
      { venue: 'polymarket', at: '2026-12-04T21:39:30Z' },
      { venue: 'hyperliquid', at: '2026-12-04T21:38:00Z' },
    ])
  })

  it('is null for a venue with no quote or book check', () => {
    expect(quoteTimes(market({ book: null }), undefined, ['hyperliquid', 'kalshi'])).toEqual([
      { venue: 'hyperliquid', at: null },
      { venue: 'kalshi', at: null },
    ])
  })
})

describe('isOldQuote', () => {
  const now = Date.parse('2026-12-04T21:50:00Z')
  it('flags quotes over 10 minutes old', () => {
    expect(isOldQuote('2026-12-04T21:39:59Z', now)).toBe(true)
    expect(isOldQuote('2026-12-04T21:41:00Z', now)).toBe(false)
    expect(isOldQuote(null, now)).toBe(false)
    expect(isOldQuote('garbage', now)).toBe(false)
  })
})
