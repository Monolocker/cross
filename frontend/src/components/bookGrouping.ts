import type { BookLevel } from '../types/book'

// Order book price grouping, in cents. The finest unit (0.001¢) shows the
// book as Hyperliquid sends it, every level on its own row, printed to
// 0.001¢ as the book always was.
export type GroupingUnit = '0.001' | '0.01' | '0.1' | '1'

export const GROUPING_UNITS: { value: GroupingUnit; label: string; title: string }[] = [
  { value: '0.001', label: '0.001¢', title: 'Every price level, as Hyperliquid sends it' },
  { value: '0.01', label: '0.01¢', title: 'Group prices into 0.01¢ steps' },
  { value: '0.1', label: '0.1¢', title: 'Group prices into 0.1¢ steps' },
  { value: '1', label: '1¢', title: 'Group prices into 1¢ steps' },
]

export const FINEST_UNIT: GroupingUnit = '0.001'

// Prices are dollars per contract. Bucketing works in whole $1e-8 steps,
// far finer than any Hyperliquid price (5 significant digits), so float
// noise (0.17925 * 1e8 = 17924999.99…) never moves a level across a
// bucket edge.
const STEPS_PER_DOLLAR = 100_000_000
const UNIT_STEPS: Record<GroupingUnit, number> = { '0.001': 1_000, '0.01': 10_000, '0.1': 100_000, '1': 1_000_000 }
const UNIT_DECIMALS: Record<GroupingUnit, number> = { '0.001': 3, '0.01': 2, '0.1': 1, '1': 0 }

// Merge levels into buckets of `unit` cents. Bids round DOWN and asks
// round UP, so a grouped price is never better than the orders in it:
// a bid shown at 17.9¢ holds bids from 17.9¢ up to 17.999¢. Sizes and
// order counts add up; the best-first order is kept.
export function groupLevels(levels: BookLevel[], side: 'bid' | 'ask', unit: GroupingUnit): BookLevel[] {
  if (unit === FINEST_UNIT) return levels
  const step = UNIT_STEPS[unit]
  const grouped: BookLevel[] = []
  let lastBucket: number | null = null
  for (const level of levels) {
    const steps = Math.round(level.price * STEPS_PER_DOLLAR)
    const bucket = (side === 'bid' ? Math.floor(steps / step) : Math.ceil(steps / step)) * step
    if (bucket === lastBucket) {
      const last = grouped[grouped.length - 1]
      last.size += level.size
      last.orders += level.orders
    } else {
      grouped.push({ price: bucket / STEPS_PER_DOLLAR, size: level.size, orders: level.orders })
      lastBucket = bucket
    }
  }
  return grouped
}

// A book price with the unit's decimals, always all of them, so a column
// lines up: 0.001¢ reads "99.100¢", 0.1¢ "17.9¢", 1¢ "17¢".
export function formatGroupedPrice(price: number | null, unit: GroupingUnit): string {
  if (price === null) return '—'
  return `${(price * 100).toFixed(UNIT_DECIMALS[unit])}¢`
}
