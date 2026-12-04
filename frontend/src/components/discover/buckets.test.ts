import { describe, expect, it } from 'vitest'
import type { ListEntry } from '../../features/markets/grouping'
import type { OutcomeMarket } from '../../types/market'
import { bucketEntries } from './buckets'

function entry(id: string, overrides: Partial<OutcomeMarket>): ListEntry {
  const market = { id, question: id, category: null, underlying: null, parent: null, ...overrides } as OutcomeMarket
  return { kind: 'market', key: id, market }
}

describe('bucketEntries', () => {
  it('groups in the fixed category order and keeps input order inside', () => {
    const entries = [
      entry('gold', { underlying: 'xyz:GOLD' }),
      entry('nfl1', { category: 'sports' }),
      entry('btc', { underlying: 'BTC' }),
      entry('nfl2', { category: 'sports' }),
      entry('fomc', { category: 'economics' }),
    ]
    const buckets = bucketEntries(entries)
    expect(buckets.map((bucket) => bucket.category)).toEqual(['sports', 'crypto', 'econ', 'tradfi'])
    expect(buckets[0].entries.map((one) => one.key)).toEqual(['nfl1', 'nfl2'])
  })

  it('puts entries in no category last, without a category page', () => {
    const buckets = bucketEntries([entry('x', { category: 'weather' }), entry('nfl', { category: 'sports' })])
    expect(buckets.map((bucket) => [bucket.category, bucket.label])).toEqual([
      ['sports', 'Sports'],
      [null, 'Other'],
    ])
  })

  it('leaves out empty buckets', () => {
    expect(bucketEntries([])).toEqual([])
  })
})
