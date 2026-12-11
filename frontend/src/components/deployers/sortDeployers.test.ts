import { describe, expect, it } from 'vitest'
import type { DeployerStats } from '../../types/deployer'
import { sortDeployers } from './sortDeployers'

function stats(venue: string, marketCount: number, volume24h: number, nextEventAt: string | null): DeployerStats {
  return {
    venue,
    address: null,
    operatorCount: 1,
    marketCount,
    questionCount: 0,
    volume24h,
    bookQuality: { tight: 0, wide: 0, unreliable: 0, unknown: 0 },
    categories: {},
    nextEventAt,
    topMarketId: null,
    topMarketQuestion: null,
  }
}

const rows = [
  stats('a', 10, 500, '2026-12-06T00:00:00Z'),
  stats('b', 30, 100, null),
  stats('c', 10, 900, '2026-12-05T00:00:00Z'),
]

const venues = (list: DeployerStats[]) => list.map((row) => row.venue)

describe('sortDeployers', () => {
  it('sorts by volume and markets, ties in the original order', () => {
    expect(venues(sortDeployers(rows, { key: 'volume', descending: true }))).toEqual(['c', 'a', 'b'])
    expect(venues(sortDeployers(rows, { key: 'markets', descending: true }))).toEqual(['b', 'a', 'c'])
    expect(venues(sortDeployers(rows, { key: 'markets', descending: false }))).toEqual(['a', 'c', 'b'])
  })

  it('puts a deployer with no next event last either way', () => {
    expect(venues(sortDeployers(rows, { key: 'next', descending: false }))).toEqual(['c', 'a', 'b'])
    expect(venues(sortDeployers(rows, { key: 'next', descending: true }))).toEqual(['a', 'c', 'b'])
  })
})
