import { describe, expect, it } from 'vitest'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { askTime, oldestAskTime } from './askTime'

function market(id: string, checkedAt: string | null, quality: 'tight' | 'unreliable' = 'tight'): OutcomeMarket {
  return {
    id,
    sides: [{ index: 0, label: 'Yes', coin: '#0', price: 0.5 }],
    book: { quality, source: 'sweep', bid: 0.49, ask: 0.51, spread: 0.02, checkedAt },
  } as unknown as OutcomeMarket
}

function linked(marketId: string, venue: 'polymarket' | 'kalshi', fetchedAt: string, ask: number | null = 0.5): ElsewhereEntry {
  return {
    link: { id: 1, marketId, venue, externalId: 'x', matchLevel: 'identical', note: '', createdAt: '' },
    quote: { venue, externalId: 'x', title: '', sideLabel: 'Yes', bid: 0.48, ask, price: 0.5, status: 'open', closesAt: null, rules: '', fetchedAt },
    error: null,
  }
}

describe('askTime', () => {
  const m = market('1', '2026-12-04T21:35:10Z')
  const elsewhere = [linked('1', 'polymarket', '2026-12-04T21:37:04Z')]

  it('reads Hyperliquid from the book check and a linked venue from its quote', () => {
    expect(askTime(m, elsewhere, 'hyperliquid')).toBe('2026-12-04T21:35:10Z')
    expect(askTime(m, elsewhere, 'polymarket')).toBe('2026-12-04T21:37:04Z')
    expect(askTime(m, elsewhere, 'kalshi')).toBeNull()
  })
})

describe('oldestAskTime', () => {
  it('picks the oldest ask on screen across venues', () => {
    const markets = [market('1', '2026-12-04T21:35:10Z'), market('2', '2026-12-04T21:30:00Z')]
    const byMarket = new Map([['1', [linked('1', 'kalshi', '2026-12-04T21:20:00Z')]]])
    expect(oldestAskTime(markets, byMarket)).toBe('2026-12-04T21:20:00Z')
  })

  it('skips asks that are not shown: an unreliable book, a quote with no ask', () => {
    const markets = [market('1', '2026-12-04T21:00:00Z', 'unreliable'), market('2', '2026-12-04T21:35:10Z')]
    const byMarket = new Map([['2', [linked('2', 'kalshi', '2026-12-04T20:00:00Z', null)]]])
    expect(oldestAskTime(markets, byMarket)).toBe('2026-12-04T21:35:10Z')
  })

  it('is null with no timed ask', () => {
    expect(oldestAskTime([market('1', null)], new Map())).toBeNull()
    expect(oldestAskTime([], new Map())).toBeNull()
  })
})
