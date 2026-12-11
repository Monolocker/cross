import { describe, expect, it } from 'vitest'
import type { ListEntry, QuestionEntry } from '../../features/markets/grouping'
import type { BookSummary, OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import {
  entryVolume,
  featuredCandidates,
  featuredOutcomes,
  formatMultiple,
  payoutMultiple,
  withoutFeatured,
} from './featured'

function book(bid: number, ask: number): BookSummary {
  return { quality: 'tight', source: 'sweep', bid, ask, spread: ask - bid, checkedAt: null }
}

function market(id: string, overrides: Partial<OutcomeMarket> = {}): OutcomeMarket {
  return {
    id,
    name: id,
    question: `Market ${id}`,
    status: 'open',
    eventAt: '2026-12-10T00:00:00Z',
    resolvesBy: '2026-12-10T00:00:00Z',
    sides: [
      { index: 0, label: 'Yes', coin: `#${id}0`, price: 0.4 },
      { index: 1, label: 'No', coin: `#${id}1`, price: 0.6 },
    ],
    volume24h: 100,
    change24h: 0.02,
    book: book(0.39, 0.41),
    parent: null,
    lookalikes: [],
    ...overrides,
  } as OutcomeMarket
}

function single(m: OutcomeMarket): ListEntry {
  return { kind: 'market', key: m.id, market: m }
}

function question(id: string, named: OutcomeMarket[]): QuestionEntry {
  return { kind: 'question', key: `q${id}`, id, title: `Question ${id}`, named, fallback: null, totalNamed: named.length }
}

const now = Date.parse('2026-12-04T00:00:00Z')

describe('featuredCandidates', () => {
  it('takes the five busiest entries', () => {
    const entries = [10, 50, 30, 70, 20, 60].map((volume, i) => single(market(String(i), { volume24h: volume })))
    expect(featuredCandidates(entries, now).map((entry) => (entry.kind === 'market' ? entry.market.id : ''))).toEqual([
      '3',
      '5',
      '1',
      '2',
      '4',
    ])
  })

  it('lists a question once when its outcomes are separate rows', () => {
    const parent = { id: '200', title: 'Q', role: 'named' as const, outcomeLabel: 'A' }
    const entries = [
      single(market('1', { parent, volume24h: 90 })),
      single(market('2', { parent: { ...parent, outcomeLabel: 'B' }, volume24h: 80 })),
      single(market('3', { volume24h: 10 })),
    ]
    expect(featuredCandidates(entries, now)).toHaveLength(2)
  })

  it('skips entries with nothing open', () => {
    expect(featuredCandidates([single(market('1', { status: 'settled' }))], now)).toEqual([])
  })
})

describe('withoutFeatured', () => {
  it('drops featured entries, and a featured question’s flat outcomes', () => {
    const parent = { id: '300', title: 'Q', role: 'named' as const, outcomeLabel: 'A' }
    const featuredQuestion = question('300', [market('31', { parent })])
    const rest = [single(market('31', { parent })), single(market('40')), single(market('41'))]
    const kept = withoutFeatured([...rest, featuredQuestion], [featuredQuestion, single(market('41'))])
    expect(kept.map((entry) => entry.key)).toEqual(['40'])
  })
})

describe('featuredOutcomes', () => {
  it('charts both named sides of a game, the second mirrored', () => {
    const game = market('7', {
      sides: [
        { index: 0, label: 'CHI', coin: '#70', price: 0.6 },
        { index: 1, label: 'JAX', coin: '#71', price: 0.4 },
      ],
      book: book(0.6, 0.61),
      change24h: 0.03,
    })
    const { outcomes } = featuredOutcomes(single(game), new Map())
    expect(outcomes.map((o) => [o.label, o.charted, o.mirrored])).toEqual([
      ['CHI', true, false],
      ['JAX', true, true],
    ])
    expect(outcomes[0].ask).toBeCloseTo(0.61)
    // JAX's ask is 1 − CHI's bid.
    expect(outcomes[1].ask).toBeCloseTo(0.4)
    expect(outcomes[1].change).toBeCloseTo(-0.03)
  })

  it('mirrors an unchanged price as +0, not −0', () => {
    const { outcomes } = featuredOutcomes(single(market('6', { change24h: 0 })), new Map())
    expect(Object.is(outcomes[1].change, -0)).toBe(false)
  })

  it('charts only Yes for a Yes/No market', () => {
    const { outcomes } = featuredOutcomes(single(market('8')), new Map())
    expect(outcomes.map((o) => o.charted)).toEqual([true, false])
  })

  it('shows a question by price, three outcomes, and counts the rest', () => {
    const named = [0.1, 0.5, 0.3, 0.05, 0.2].map((price, i) =>
      market(String(i), {
        sides: [{ index: 0, label: 'Yes', coin: `#${i}0`, price }],
        parent: { id: '9', title: 'Q', role: 'named', outcomeLabel: `Team ${i}` },
      }),
    )
    const result = featuredOutcomes(question('9', named), new Map())
    expect(result.outcomes.map((o) => o.label)).toEqual(['Team 1', 'Team 2', 'Team 4'])
    expect(result.hidden).toBe(2)
  })

  it('puts an outcome with no usable book after the priced ones', () => {
    const parent = (label: string) => ({ id: '9', title: 'Q', role: 'named' as const, outcomeLabel: label })
    const named = [
      market('1', { sides: [{ index: 0, label: 'Yes', coin: '#10', price: 0.6 }], parent: parent('Shaky'), book: { ...book(0.1, 0.9), quality: 'unreliable' } }),
      market('2', { sides: [{ index: 0, label: 'Yes', coin: '#20', price: 0.2 }], parent: parent('Priced') }),
    ]
    expect(featuredOutcomes(question('9', named), new Map()).outcomes.map((o) => o.label)).toEqual(['Priced', 'Shaky'])
  })

  it('has no ask for an unreliable book, and says so', () => {
    const shaky = market('5', { book: { ...book(0.1, 0.9), quality: 'unreliable' } })
    const [yes] = featuredOutcomes(single(shaky), new Map()).outcomes
    expect(yes.ask).toBeNull()
    expect(yes.unreliable).toBe(true)
    expect(yes.venue).toBeNull()
  })

  it('names the venue of the cheapest ask, its comparable note and the gap', () => {
    const linked: ElsewhereEntry = {
      link: { id: 1, marketId: '7', venue: 'polymarket', externalId: 'x', matchLevel: 'comparable', note: 'Settles a week later.', createdAt: '' },
      quote: {
        venue: 'polymarket',
        externalId: 'x',
        title: 'X',
        sideLabel: 'Yes',
        bid: 0.36,
        ask: 0.37,
        price: 0.365,
        status: 'open',
        closesAt: null,
        rules: '',
        fetchedAt: '',
      },
      error: null,
    }
    const [yes, no] = featuredOutcomes(single(market('7')), new Map([['7', [linked]]])).outcomes
    expect(yes.ask).toBe(0.37)
    expect(yes.venue).toBe('polymarket')
    expect(yes.comparableNote).toBe('Settles a week later.')
    expect(yes.gap).toBeCloseTo(0.04, 6)
    expect(yes.unreliable).toBe(false)
    expect(no.gap).toBeNull()
  })

  it('marks an ask as compared only when the market has linked venues', () => {
    const linked: ElsewhereEntry = {
      link: { id: 2, marketId: '9', venue: 'kalshi', externalId: 'k', matchLevel: 'comparable', note: 'Auto.', createdAt: '' },
      quote: {
        venue: 'kalshi',
        externalId: 'k',
        title: 'K',
        sideLabel: 'Yes',
        bid: 0.9,
        ask: 0.95,
        price: 0.925,
        status: 'open',
        closesAt: null,
        rules: '',
        fetchedAt: '',
      },
      error: null,
    }
    // Hyperliquid's ask is cheaper here, and it still names its venue.
    const [won] = featuredOutcomes(single(market('9')), new Map([['9', [linked]]])).outcomes
    expect(won.venue).toBe('hyperliquid')
    expect(won.compared).toBe(true)
    const [alone] = featuredOutcomes(single(market('8')), new Map()).outcomes
    expect(alone.compared).toBe(false)
  })

  it('leaves Hyperliquid asks without a comparable note', () => {
    const [yes] = featuredOutcomes(single(market('8')), new Map()).outcomes
    expect(yes.venue).toBe('hyperliquid')
    expect(yes.comparableNote).toBeNull()
    expect(yes.gap).toBeNull()
  })
})

describe('payout', () => {
  it('is 1 ÷ the ask', () => {
    expect(payoutMultiple(0.607)).toBeCloseTo(1.647, 3)
    expect(payoutMultiple(null)).toBeNull()
    expect(payoutMultiple(0)).toBeNull()
  })

  it('formats with fewer decimals as it grows', () => {
    expect(formatMultiple(1.6543)).toBe('1.65×')
    expect(formatMultiple(12.34)).toBe('12.3×')
    expect(formatMultiple(250.4)).toBe('250×')
  })
})

describe('entryVolume', () => {
  it('sums named outcomes and ignores unknowns', () => {
    const q = question('1', [market('a', { volume24h: 5 }), market('b', { volume24h: null }), market('c', { volume24h: 7 })])
    expect(entryVolume(q)).toBe(12)
    expect(entryVolume(single(market('d', { volume24h: null })))).toBeNull()
  })
})
