import { describe, expect, it } from 'vitest'
import { formatGroupedPrice, groupLevels } from './bookGrouping'

const bids = [
  { price: 0.17925, size: 100, orders: 2 },
  { price: 0.1791, size: 50, orders: 1 },
  { price: 0.17899, size: 10, orders: 1 },
  { price: 0.1705, size: 5, orders: 1 },
]
const asks = [
  { price: 0.18001, size: 20, orders: 1 },
  { price: 0.1805, size: 30, orders: 2 },
  { price: 0.181, size: 40, orders: 1 },
  { price: 0.19, size: 1, orders: 1 },
]

describe('groupLevels', () => {
  it('leaves the book as it is at 0.001¢', () => {
    expect(groupLevels(bids, 'bid', '0.001')).toEqual(bids)
    expect(groupLevels(asks, 'ask', '0.001')).toEqual(asks)
  })

  it('rounds bids down and adds their sizes and orders', () => {
    expect(groupLevels(bids, 'bid', '0.1')).toEqual([
      { price: 0.179, size: 150, orders: 3 },
      { price: 0.178, size: 10, orders: 1 },
      { price: 0.17, size: 5, orders: 1 },
    ])
  })

  it('rounds asks up, so no grouped price looks better than its orders', () => {
    expect(groupLevels(asks, 'ask', '0.1')).toEqual([
      { price: 0.181, size: 90, orders: 4 },
      { price: 0.19, size: 1, orders: 1 },
    ])
    expect(groupLevels(asks, 'ask', '1')).toEqual([{ price: 0.19, size: 91, orders: 5 }])
  })

  it('keeps a price already on the unit in its own bucket', () => {
    expect(groupLevels([{ price: 0.18, size: 1, orders: 1 }], 'ask', '1')).toEqual([{ price: 0.18, size: 1, orders: 1 }])
    expect(groupLevels([{ price: 0.18, size: 1, orders: 1 }], 'bid', '1')).toEqual([{ price: 0.18, size: 1, orders: 1 }])
  })

  it('never shows a bid above, or an ask below, its own price', () => {
    // Under 10¢ a 5-significant-digit price is finer than 0.001¢.
    expect(groupLevels([{ price: 0.0999996, size: 1, orders: 1 }], 'bid', '0.01')).toEqual([{ price: 0.0999, size: 1, orders: 1 }])
    expect(groupLevels([{ price: 0.0900004, size: 1, orders: 1 }], 'ask', '0.01')).toEqual([{ price: 0.0901, size: 1, orders: 1 }])
  })

  it('does not mutate the input levels', () => {
    const input = bids.map((level) => ({ ...level }))
    groupLevels(input, 'bid', '1')
    expect(input).toEqual(bids)
  })
})

describe('formatGroupedPrice', () => {
  it('shows the unit’s decimals', () => {
    expect(formatGroupedPrice(0.17, '1')).toBe('17¢')
    expect(formatGroupedPrice(0.179, '0.1')).toBe('17.9¢')
    expect(formatGroupedPrice(0.17, '0.01')).toBe('17.00¢')
    expect(formatGroupedPrice(0.17925, '0.001')).toBe('17.925¢')
    expect(formatGroupedPrice(0.991, '0.001')).toBe('99.100¢')
    expect(formatGroupedPrice(null, '0.001')).toBe('—')
  })
})
