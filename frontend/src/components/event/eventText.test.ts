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
  const pm = {
    link: { venue: 'polymarket' },
    quote: { fetchedAt: '2026-12-04T21:39:30Z' },
  } as ElsewhereEntry
  const labels: [string, string] = ['Yes', 'No']
  const same = { yes: '2026-12-04T21:38:00Z', no: '2026-12-04T21:38:00Z' }

  it('takes a linked venue from its quote and Hyperliquid from the side it shows', () => {
    expect(
      quoteTimes([pm], [{ venue: 'polymarket', side: 0 }, { venue: 'hyperliquid', side: 1 }, { venue: 'polymarket', side: 1 }], same, labels),
    ).toEqual([
      { key: 'polymarket', label: 'Polymarket', at: '2026-12-04T21:39:30Z' },
      { key: 'hyperliquid', label: 'Hyperliquid', at: '2026-12-04T21:38:00Z' },
    ])
  })

  it('names each Hyperliquid side when their times differ', () => {
    const walked = { yes: '2026-12-04T21:39:40Z', no: '2026-12-04T21:35:00Z' }
    expect(quoteTimes(undefined, [{ venue: 'hyperliquid', side: 0 }, { venue: 'hyperliquid', side: 1 }], walked, labels)).toEqual([
      { key: 'hyperliquid-0', label: 'Hyperliquid Yes', at: '2026-12-04T21:39:40Z' },
      { key: 'hyperliquid-1', label: 'Hyperliquid No', at: '2026-12-04T21:35:00Z' },
    ])
    expect(quoteTimes(undefined, [{ venue: 'hyperliquid', side: 1 }], walked, labels)).toEqual([
      { key: 'hyperliquid', label: 'Hyperliquid', at: '2026-12-04T21:35:00Z' },
    ])
  })

  it('is null for a venue with no quote or book check', () => {
    expect(quoteTimes(undefined, [{ venue: 'hyperliquid', side: 0 }, { venue: 'kalshi', side: 0 }], { yes: null, no: null }, labels)).toEqual([
      { key: 'hyperliquid', label: 'Hyperliquid', at: null },
      { key: 'kalshi', label: 'Kalshi', at: null },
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
