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
import { chooseLead, coverage, currentEstimate } from './comparison'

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
    expect(chooseLead(markets, links, null)).toBe(buffalo)
    expect(
      chooseLead(
        markets.filter((m) => m.id !== buffalo.id),
        links,
        buffalo.id,
      ),
    ).toBeNull()
  })
  it('counts links with missing quotes but does not choose them', () => {
    const failed = groupByMarket(pair.map((e) => ({ ...e, quote: null, error: 'down' })))
    expect(coverage(markets, failed)).toEqual({ linked: 1, missing: 2 })
    expect(chooseLead(markets, failed, buffalo.id)).toBeNull()
  })
  it('honors filters, volume, stable ties and an eligible held ID even when siblings reorder', () => {
    const sibling = { ...buffalo, id: '1489', volume24h: 999999 }
    const both = new Map(links).set(
      sibling.id,
      pair.map((e) => ({ ...e, link: { ...e.link, marketId: sibling.id } })),
    )
    expect(chooseLead([buffalo, sibling], both, null)).toBe(sibling)
    expect(chooseLead([buffalo, sibling], both, buffalo.id)).toBe(buffalo)
    expect(chooseLead([sibling], both, buffalo.id)).toBe(sibling)
    expect(chooseLead([{ ...sibling, volume24h: buffalo.volume24h }, buffalo], both, null)).toBe(buffalo)
    expect(chooseLead([{ ...sibling, volume24h: null }, buffalo], both, null)).toBe(buffalo)
  })
  it.each([
    ['crypto', '58044'],
    ['econ', '19988'],
    ['tradfi', '58075'],
  ] as const)('keeps the comparison scoped to %s without external links', (category, id) => {
    const visible = filterByTab(markets, category)
    const lead = chooseLead(visible, links, buffalo.id, category)
    expect(lead?.id).toBe(id)
    expect(chooseLead([], links, id, category)).toBeNull()
    expect(chooseLead(visible.filter((m) => m.id !== id), links, id, category)?.id).not.toBe(id)
  })
  it('holds a single venue through volume changes until a linked ask becomes available', () => {
    const [first, second] = filterByTab(markets, 'crypto').filter((m) => m.book?.quality === 'tight' && m.book.ask !== null)
    const visible = [{ ...first, volume24h: 1 }, { ...second, volume24h: 2 }]
    expect(chooseLead(visible, links, first.id, 'crypto')?.id).toBe(first.id)
    const linked = new Map([[first.id, pair.map((e) => ({ ...e, link: { ...e.link, marketId: first.id } }))]])
    expect(chooseLead(visible, linked, second.id, 'crypto')?.id).toBe(first.id)
    expect(chooseLead(visible, links, null, 'sports')).toBeNull()
  })
  it('prefers usable asks and only previews unpriced open binary outcomes as a last resort', () => {
    const unpriced = { ...buffalo, id: 'no-ask', book: null }
    expect(chooseLead([unpriced], links, null, 'econ')).toBe(unpriced)
    expect(chooseLead([unpriced, buffalo], new Map(), unpriced.id, 'econ')).toBe(buffalo)
    expect(chooseLead([{ ...buffalo, status: 'settled' }, { ...buffalo, payout: 'scalar' }], links, null, 'econ')).toBeNull()
  })
  it('rejects closed, scalar and unpriced markets for the linked-only view', () => {
    for (const override of [
      { status: 'settled' },
      { payout: 'scalar' },
      { book: null },
      { book: { ...buffalo.book!, quality: 'unreliable' } },
    ] as const)
      expect(chooseLead([{ ...buffalo, ...override }], links, null)).toBeNull()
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
    const partial = pair.map((entry) => entry.link.venue === 'polymarket' ? { ...entry, error: 'down', quote: null } : entry)
    const result = rows({}, partial)
    expect(coverage([buffalo], new Map([[buffalo.id, partial]]))).toEqual({ linked: 1, missing: 1 })
    expect(result[1].problem).toBe('Quote unavailable')
    expect(rankComparison(result, false).runner).toBe('kalshi')
    expect(rankComparison(rows({}, partial.map((entry) => ({ ...entry, error: 'down' }))), false).best).toBeUndefined()
  })
  it('does not rank unreviewed matches or reuse a replaced external ID', () => {
    for (const change of [{ source: 'auto' }, { externalId: 'another' }] as const) {
      const adjusted = pair.map((e) => ({ ...e, link: { ...e.link, ...change } }))
      expect(rankComparison(rows({}, adjusted), false).best).toBeUndefined()
    }
    expect(rankComparison(rows({}, []), false).best).toBeUndefined()
  })
})
