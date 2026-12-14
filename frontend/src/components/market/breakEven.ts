import { allInCost } from '../../features/markets/crossVenue'
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import { formatAsk } from './askFormat'

// Visual comparison of the full-size figures on screen. A lone quote or
// an unreviewed link can have the lowest number without earning a verdict.
export function lowestBreakEvens(costs: readonly VenueCost[], size: number): Set<ExecutionVenue> {
  const prices = costs.flatMap((cost) => {
    if (cost.error !== null || cost.filled !== size || cost.unfilled !== 0) return []
    const value = allInCost(cost)
    return value !== null && Number.isFinite(value) ? [{ venue: cost.venue, value }] : []
  })
  const lowest = new Set<ExecutionVenue>()
  if (!prices.length) return lowest
  const minimum = formatAsk(Math.min(...prices.map(({ value }) => value)))
  for (const { venue, value } of prices) {
    if (formatAsk(value) === minimum) lowest.add(venue)
  }
  return lowest
}

export const LOWEST_BREAK_EVEN = 'text-lg font-semibold text-primary-text'
