import { describe, it, expect } from 'vitest'
import recorded from '../../../tests/fixtures/backend/markets.json'
import elsewhere from '../../../tests/fixtures/backend/markets_1488_elsewhere.json'
import estimate from '../../../tests/fixtures/backend/markets_1488_execution__size-500.json'
import opposite from '../../../tests/fixtures/backend/markets_1488_execution__size-500_side-1.json'
import { crossVenueView } from '../../features/markets/crossVenue'
import type { OutcomeMarket } from '../../types/market'
import type { ExecutionEstimate } from '../../types/execution'
import type { ElsewhereEntry } from '../../types/venue'
import { positionView, sideGap } from './venueVerdict'

const market = (recorded as OutcomeMarket[]).find((m) => m.id === '1488')!
const links = elsewhere as ElsewhereEntry[]
const data = estimate as ExecutionEstimate
const now = Date.parse('2026-12-04T21:39:51.904Z')
function fresh(): ExecutionEstimate {
  return { ...data, venues: data.venues.map((row) => ({ ...row, bookTime: new Date(now - 60000).toISOString() })) }
}
function view(response = fresh(), entries = links, size = '500', side: 0 | 1 = 0, stale = false) {
  return positionView(market, side, size, response, entries, now, stale, false, 'polymarket')
}

describe('Event and Discover execution policy', () => {
  it('withholds old rankings while retaining the lowest displayed full quote', () => {
    const old = view(data)
    expect(old.winner).toBeNull()
    expect(old.allOld).toBe(true)
    expect(old.lowest.has('hyperliquid')).toBe(true)
  })
  it('keeps inspection independent and ranks including a reviewed comparable link at 60 seconds', () => {
    expect(view().active?.venue).toBe('polymarket')
    expect(view().ranking).toEqual({ best: 'hyperliquid', runner: 'polymarket', saving: '0.78¢' })
    expect(view(fresh(), links, '500', 0, true).winner).toBeNull()
  })
  it('ranks by break-even regardless of the lowest ask, including a non-Hyperliquid winner', () => {
    const response = fresh()
    response.venues.find((r) => r.venue === 'kalshi')!.breakEven = 0.16
    const result = view(response)
    expect(result.ranking.best).toBe('kalshi')
    expect(result.rows.map((row) => row.venue)).toEqual(['kalshi', 'hyperliquid', 'polymarket'])
    expect(result.active?.venue).toBe('polymarket')
  })
  it('orders full prices before partials and missing values even when ranking is paused', () => {
    const response = fresh()
    const hl = response.venues.find((r) => r.venue === 'hyperliquid')!
    const pm = response.venues.find((r) => r.venue === 'polymarket')!
    hl.filled = 499
    hl.unfilled = 1
    pm.breakEven = null
    const result = view(response)
    expect(result.rows.map((row) => row.venue)).toEqual(['kalshi', 'hyperliquid', 'polymarket'])
    expect(result.winner).toBeNull()
  })
  it('keeps an unreviewed low price visible first without promoting it to winner', () => {
    const response = fresh()
    response.venues.find((r) => r.venue === 'kalshi')!.breakEven = 0.12
    const result = view(
      response,
      links.map((e) => (e.link.venue === 'kalshi' ? { ...e, link: { ...e.link, source: 'auto' } } : e)),
    )
    expect(result.rows[0].venue).toBe('kalshi')
    expect(result.ranking.best).toBe('hyperliquid')
  })
  it('does not promote a single venue, failed fill, unreliable book, automatic match or partial', () => {
    expect(view(fresh(), []).rows).toHaveLength(1)
    expect(view(fresh(), []).winner).toBeNull()
    for (const change of [
      { filled: 100, unfilled: 400 },
      { error: 'failed' },
      { mid: null },
      { bookTime: new Date(now - 60001).toISOString() },
    ]) {
      const response = fresh()
      Object.assign(response.venues[0], change)
      expect(view(response).winner).toBeNull()
    }
    expect(
      view(
        fresh(),
        links.map((e) => ({ ...e, link: { ...e.link, source: 'auto' } })),
      ).winner,
    ).toBeNull()
  })
  it('displays full unreliable execution values without treating them as a reliable winner', () => {
    const response = fresh()
    const pm = response.venues.find((row) => row.venue === 'polymarket')!
    pm.mid = null
    pm.breakEven = 0.01
    const result = view(response)
    expect(result.active?.cost).toBe(pm)
    expect(result.active?.total).toBe(pm.costPerContract! * 500)
    expect(result.active?.unreliable).toBe(true)
    expect(result.active?.rank).toBeNull()
    expect(result.lowest.has('polymarket')).toBe(false)
    expect(result.ranking.best).not.toBe('polymarket')
  })

  it('retains the automatic Polymarket link and prices the selected side on each switch', () => {
    const entries = links.map((entry) => ({
      ...entry,
      link: { ...entry.link, source: 'auto' as const },
    }))
    for (const response of [data, opposite as ExecutionEstimate, data]) {
      const { rows, active } = view(response, entries, '500', response.side)
      expect(rows).toHaveLength(3)
      expect(active?.auto).toBe(true)
      expect(active?.cost).toBe(response.venues.find((row) => row.venue === 'polymarket'))
      expect(active?.rank).toBeNull()
    }
  })

  it('never promotes stale or mismatched identities across an edit', () => {
    expect(view(fresh(), links, '501').winner).toBeNull()
    expect(view(fresh(), links, '').rows).toEqual([])
    expect(view(fresh(), links, '500', 1).rows).toEqual([])
    expect(view({ ...fresh(), marketId: 'other' }).rows).toEqual([])
    const changed = links.map((e) => ({ ...e, link: { ...e.link, externalId: 'new' } }))
    expect(view(fresh(), changed).active?.cost).toBeNull()
  })
  it('distinguishes a missing break-even from the cost now and a tie at displayed precision', () => {
    const response = fresh()
    const hl = response.venues.find((r) => r.venue === 'hyperliquid')!
    const pm = response.venues.find((r) => r.venue === 'polymarket')!
    pm.breakEven = hl.breakEven
    expect(view(response).ranking.reason).toMatch(/tied/)
    expect(view(response).lowest).toEqual(new Set(['hyperliquid', 'polymarket']))
    hl.breakEven = null
    expect(view(response).lowest).toEqual(new Set(['polymarket']))
    expect(view(response).winner).toBeNull()
  })
  it('withholds the verdict while a previous response is pending', () => {
    const pending = positionView(market, 0, '500', fresh(), links, now, false, true, 'kalshi')
    expect(pending.current).toBe(false)
    expect(pending.winner).toBeNull()
  })
  it('uses the requested size, including fractional estimates', () => {
    const response = fresh()
    response.size = 1.5
    response.venues.forEach((row) => (row.filled = 1.5))
    expect(view(response, links, '1.5').winner?.venue).toBe('hyperliquid')
  })
  it('uses the opposite bid for No and never borrows a Yes gap', () => {
    const noBids = links.map((e) => ({ ...e, quote: { ...e.quote!, bid: null } }))
    expect(view({ ...fresh(), side: 1 }, noBids, '500', 1).winner).toBeNull()
    const quotes = crossVenueView(market, noBids)
    expect(sideGap(quotes, 0, true)).not.toBeNull()
    expect(sideGap(quotes, 1, true)).toBeNull()
    expect(sideGap(crossVenueView(market, links), 1, true)?.last.ask).toBeCloseTo(0.84)
    expect(sideGap(quotes, 1, false)).toBeNull()
  })
})
