import { comparisonRows, rankComparison, executionQuality } from '../market/venueEstimate'
import { describe, expect, it } from 'vitest'
import recorded from '../../../tests/fixtures/backend/markets.json'
import elsewhere from '../../../tests/fixtures/backend/elsewhere.json'
import execution from '../../../tests/fixtures/backend/markets_1488_execution__size-500.json'
import { groupByMarket } from '../../features/markets/crossVenue'
import { filterByTab } from '../../features/markets/tabs'
import type { OutcomeMarket } from '../../types/market'
import type { ExecutionEstimate, VenueCost } from '../../types/execution'
import type { ElsewhereEntry } from '../../types/venue'
import { withoutFallbacks } from '../market/fallback'
import { featuredMarkets, coverage, currentEstimate } from './comparison'

const markets = withoutFallbacks(recorded as OutcomeMarket[])
const links = groupByMarket(elsewhere as ElsewhereEntry[])
const buffalo = markets.find((m) => m.id === '1488')!
const pair = links.get(buffalo.id)!
const now = Date.parse('2026-12-04T21:39:51.904Z')
const data = execution as ExecutionEstimate
const fresh = new Date(now - 20000).toISOString()

describe('Discover coverage and featured outcome', () => {
  it('counts displayed markets once, excluding settled and fallback IDs', () => {
    expect(markets).toHaveLength(287)
    expect(coverage(markets, links)).toEqual({ linked: 1, missing: 0 })
  })

  it('orders the five highest-volume markets independently of links and returns fresh objects', () => {
    const ids = ['53189', '53179', '11492', '53191', '1488']
    const input = [...markets].reverse()
    expect(featuredMarkets(input).map((m) => m.id)).toEqual(ids)
    const refreshed = { ...buffalo, volume24h: 3000000 }
    expect(featuredMarkets(input.map((m) => (m.id === buffalo.id ? refreshed : m)))[0]).toBe(refreshed)
    expect(coverage([buffalo], groupByMarket(pair.map((e) => ({ ...e, quote: null, error: 'down' }))))).toEqual({
      linked: 1,
      missing: 2,
    })
  })

  it('excludes settled, scalar and fallback outcomes, keeps real zero ahead of unknown and makes ties stable', () => {
    const input: OutcomeMarket[] = [
      { ...buffalo, id: '1', status: 'settled' },
      { ...buffalo, id: '2', payout: 'scalar' },
      { ...buffalo, id: '3', parent: { ...buffalo.parent!, role: 'fallback' } },
      { ...buffalo, id: '4', volume24h: null },
      { ...buffalo, id: '6', volume24h: 0 },
      { ...buffalo, id: '5', volume24h: 0 },
    ]
    expect(featuredMarkets(input).map((m) => m.id)).toEqual(['5', '6', '4'])
    expect(featuredMarkets([])).toEqual([])
  })

  it.each(['sports', 'crypto', 'econ', 'tradfi'] as const)('scopes the top five to %s', (category) => {
    const visible = filterByTab(markets, category)
    const picks = featuredMarkets(visible)
    expect(picks).toHaveLength(Math.min(5, visible.length))
    expect(picks.every((m) => visible.includes(m))).toBe(true)
    expect(picks[0].volume24h).toBe(Math.max(...visible.map((m) => m.volume24h ?? -1)))
  })
})

function rows(override: Partial<VenueCost> = {}, entries = pair) {
  return comparisonRows(
    buffalo,
    entries,
    {
      ...data,
      venues: data.venues.map((row) => ({
        ...row,
        bookTime: fresh,
        ...(row.venue === 'hyperliquid' ? override : {}),
      })),
    },
    now,
  )
}

describe('Discover execution comparison', () => {
  it('rejects placeholder estimates of another size, market or side and accepts legacy first-side data', () => {
    expect(currentEstimate(data, '1488')).toBe(data)
    for (const change of [{ side: 1 }, { marketId: '1489' }, { size: 40 }] as const)
      expect(currentEstimate({ ...data, ...change }, '1488')).toBeUndefined()
  })
  it('keeps the original snapshot unranked and uses full precision on fresh, complete books', () => {
    expect(rankComparison(comparisonRows(buffalo, pair, data, now), false).best).toBeUndefined()
    expect(rows().map((r) => r.venue)).toEqual(['hyperliquid', 'polymarket', 'kalshi'])
    expect(rankComparison(rows(), false)).toEqual({ best: 'hyperliquid', runner: 'polymarket', saving: '0.78¢' })
    expect(rankComparison(rows(), true).best).toBeUndefined()
    expect(rankComparison(rows({ breakEven: 0.187381 }), false).reason).toMatch(/tied/)
  })
  it('excludes missing, suspect, partial or failed HL books even with two external fills', () => {
    for (const change of [
      { bookTime: null },
      { bookTime: 'bad' },
      { bookTime: new Date(now + 1).toISOString() },
      { error: 'down' },
      { filled: 499, unfilled: 1 },
      { breakEven: null },
      { averagePrice: null },
      { costPerContract: null },
      { bestAsk: null },
    ])
      expect(rankComparison(rows(change), false).best).toBeUndefined()
    expect(rows({ filled: 200, unfilled: 300 })[0].total).toBeNull()
    expect(rows({ slippage: 0.02 })[0].highSlippage).toBe(true)
  })
  it('checks both sides of each execution book even with a tight list price', () => {
    expect(executionQuality({ bestAsk: 0.18, mid: 0.17 })).toBe('tight')
    expect(executionQuality({ bestAsk: 0.18, mid: 0.13 })).toBe('wide')
    expect(executionQuality({ bestAsk: 0.18, mid: 0.129 })).toBe('unreliable')
    for (const mid of [null, 0.1, 0.25]) {
      expect(rankComparison(rows({ mid }), false).best).toBeUndefined()
      const linked = comparisonRows(
        buffalo,
        pair,
        {
          ...data,
          venues: data.venues.map((row) => ({ ...row, bookTime: fresh, mid: row.venue === 'hyperliquid' ? row.mid : mid })),
        },
        now,
      )
      expect(rankComparison(linked, false).best).toBeUndefined()
      expect(linked[1].total).toBeNull()
    }
  })
  it('excludes a failed link while still comparing the remaining reviewed books', () => {
    const partial = pair.map((entry) => (entry.link.venue === 'polymarket' ? { ...entry, error: 'down', quote: null } : entry))
    const result = rows({}, partial)
    expect(coverage([buffalo], new Map([[buffalo.id, partial]]))).toEqual({ linked: 1, missing: 1 })
    expect(result[1].problem).toBe('Quote unavailable')
    expect(rankComparison(result, false).runner).toBe('kalshi')
    expect(
      rankComparison(
        rows(
          {},
          partial.map((entry) => ({ ...entry, error: 'down' })),
        ),
        false,
      ).best,
    ).toBeUndefined()
  })
  it('does not rank unreviewed matches or reuse a replaced external ID', () => {
    for (const change of [{ source: 'auto' }, { externalId: 'another' }] as const) {
      const adjusted = pair.map((e) => ({ ...e, link: { ...e.link, ...change } }))
      expect(rankComparison(rows({}, adjusted), false).best).toBeUndefined()
    }
    expect(rankComparison(rows({}, []), false).best).toBeUndefined()
  })
})
