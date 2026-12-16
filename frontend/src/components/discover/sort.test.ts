import { describe, expect, it } from 'vitest'
import recorded from '../../../tests/fixtures/backend/markets_1488.json'
import type { OutcomeMarket } from '../../types/market'
import type { ListEntry } from '../../features/markets/grouping'
import elsewhere from '../../../tests/fixtures/backend/elsewhere.json'
import type { ElsewhereEntry } from '../../types/venue'
import { liveEventIds } from '../../api/liveEvents'
import { sortEntries } from '../../features/markets/discovery'
import { liveCandidates } from './live'
import { SORT_MODES, SORT_MODE_LABELS, listSort } from './sort'

const now = Date.parse('2026-12-04T20:00:00Z')
const start = new Date(now - 60000).toISOString()
const future = new Date(now + 60000).toISOString()

function row(id: string, volume24h: number | null, overrides: Partial<OutcomeMarket> = {}): ListEntry {
  const market: OutcomeMarket = {
    ...(recorded as OutcomeMarket),
    id,
    eventAt: start,
    resolvesBy: future,
    volume24h,
    ...overrides,
  }
  return { kind: 'market', key: id, market }
}

describe('Discover sorting', () => {
  it('lists the five sorts in presentation order', () => {
    expect(SORT_MODES.map((mode) => SORT_MODE_LABELS[mode])).toEqual([
      'Trending (24h volume)',
      'LIVE',
      'Newest',
      'Happening Soonest',
      'Biggest Movers (24h)',
    ])
  })

  it('puts known 24h volume first and keeps every row', () => {
    const rows = [row('1', null), row('2', 0), row('3', 10)]
    expect(sortEntries(rows, 'trending', now).map((entry) => entry.key)).toEqual(['3', '2', '1'])
    expect(rows[0].key).toBe('1')
  })

  it('uses volume within the confirmed set', () => {
    expect(listSort('live')).toBe('trending')
  })
})

describe('LIVE', () => {
  const match = { id: '1357374', active: true, closed: false }
  const inPlay = {
    active: true,
    closed: false,
    live: true,
    ended: false,
    startTime: start,
    updatedAt: new Date(now - 1000).toISOString(),
  }
  const idsFor = (patch: Record<string, unknown>, at = now) => liveEventIds([{ ...match, events: [{ ...inPlay, ...patch }] }], at)

  it('requires an exact linked Polymarket ID on an open, started contract', () => {
    const market = { ...(recorded as OutcomeMarket), eventAt: start, resolvesBy: future }
    const pair = (elsewhere as ElsewhereEntry[]).filter((entry) => entry.link.marketId === market.id)
    const links = new Map([[market.id, pair]])
    expect(liveCandidates([market], links, now).get(market.id)).toBe(match.id)
    expect(liveCandidates([market], new Map(), now).size).toBe(0)
    expect(liveCandidates([market], new Map([[market.id, pair.filter((e) => e.link.venue === 'kalshi')]]), now).size).toBe(0)
    for (const patch of [{ eventAt: future }, { eventAt: null }, { resolvesBy: start }, { status: 'settled' as const }]) {
      expect(liveCandidates([{ ...market, ...patch }], links, now).size).toBe(0)
    }
  })

  it('requires a current in-progress event even for an actively trading market', () => {
    expect([...idsFor({})]).toEqual([match.id])
    expect(liveEventIds([match, null, { ...match, closed: true, events: [inPlay] }], now).size).toBe(0)
    for (const patch of [
      { live: false },
      { live: 'true' },
      { live: undefined },
      { ended: true },
      { ended: undefined },
      { closed: true },
      { active: false },
      { finishedTimestamp: start },
      { period: 'Final' },
      { gameStatus: 'Delayed' },
      { period: 'Postponed' },
      { period: 'Suspended' },
      { startTime: future },
      { startTime: new Date(now - 2 * 86400000).toISOString() },
      { updatedAt: 'bad' },
      { updatedAt: future },
    ])
      expect(idsFor(patch).size).toBe(0)
    expect(idsFor({}, now + 60000).size).toBe(0)
  })
})
