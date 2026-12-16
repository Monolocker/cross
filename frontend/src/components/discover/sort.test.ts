import { describe, expect, it } from 'vitest'
import recorded from '../../../tests/fixtures/backend/markets_1488.json'
import type { OutcomeMarket } from '../../types/market'
import type { ListEntry } from '../../features/markets/grouping'
import { SORT_MODES, SORT_MODE_LABELS, sortEntries } from './sort'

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

  it('prioritizes started events, newest start first, and uses volume to break ties', () => {
    const rows = [
      row('1', 10),
      row('2', 5, { eventAt: new Date(now).toISOString() }),
      row('3', 20),
      row('4', 100, { eventAt: future }),
    ]
    expect(sortEntries(rows, 'live', now).map((entry) => entry.key)).toEqual(['2', '3', '1', '4'])
    expect(sortEntries(rows, 'live', now + 60000).map((entry) => entry.key)).toEqual(['4', '3', '1', '2'])
  })

  it('does not infer live status from a resolution date, past observation, or settled contract', () => {
    const rows = [
      row('1', 100, { eventAt: null }),
      row('2', 80, { resolvesBy: start }),
      row('3', 20, { status: 'settled' }),
      row('4', 1),
    ]
    expect(sortEntries(rows, 'live', now).map((entry) => entry.key)).toEqual(['4', '1', '2', '3'])
  })
})
