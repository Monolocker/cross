import { MAX_ORDER_VALUE, MIN_ORDER_VALUE, PRICE_BAND } from '../../features/trading/ticket'
import { allInCost } from '../../features/markets/crossVenue'
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import { formatAsk } from '../market/askFormat'

// The ticket prices Hyperliquid even when another venue is being inspected.
export interface TicketEstimate {
  // Hyperliquid's row, or null while it loads or when it failed.
  row: VenueCost | null
  warnings: string[]
  // A venue that breaks even lower for the same full fill, and by how
  // much per contract; null when Hyperliquid is cheapest, when either
  // side is incomplete, or when Hyperliquid's book has no reliable price
  // and is excluded from ranking.
  cheaper: { venue: ExecutionVenue; saving: number } | null
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

export function ticketEstimate(hyperliquid: VenueCost | null, cheapest: VenueCost | null, unreliable: boolean): TicketEstimate {
  const row = hyperliquid !== null && hyperliquid.error === null ? hyperliquid : null
  if (row === null) return { row: null, warnings: [], cheaper: null }

  const warnings: string[] = []
  const size = row.filled + row.unfilled
  const breakEven = allInCost(row)
  if (row.unfilled > 0) {
    warnings.push(`The book can fill only ${contracts(row.filled)} of ${contracts(size)} contracts right now.`)
  }

  let cheaper: TicketEstimate['cheaper'] = null
  const otherBreakEven = cheapest === null ? null : allInCost(cheapest)
  if (
    !unreliable &&
    cheapest !== null &&
    cheapest.venue !== 'hyperliquid' &&
    breakEven !== null &&
    otherBreakEven !== null &&
    otherBreakEven < breakEven
  ) {
    cheaper = { venue: cheapest.venue, saving: breakEven - otherBreakEven }
  }
  return { row, warnings, cheaper }
}

// The contracts box's text as a size, by the rule the page uses to ask
// for an estimate (EventPage: a number above 0, at most 1,000,000); null
// for anything else.
export const MAX_CONTRACTS = 1_000_000

export function typedContracts(text: string): number | null {
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text.trim())) return null
  const value = Number(text)
  return Number.isFinite(value) && value > 0 && value <= MAX_CONTRACTS ? value : null
}

// Whether the estimate on screen is for the size in the box (M4 audit
// P1): the box can hold an invalid size, or a new one whose estimate is
// still on its way (debounce, then the request), while the last estimate
// is kept for continuity.
export type EstimateState = { kind: 'invalid' } | { kind: 'updating'; size: number } | { kind: 'current'; size: number }

export function estimateState(sizeText: string, estimateSize: number | null, loading: boolean): EstimateState {
  const size = typedContracts(sizeText)
  if (size === null) return { kind: 'invalid' }
  return loading || estimateSize !== size ? { kind: 'updating', size } : { kind: 'current', size }
}

// This walk has no limit price. These are indicative conflicts, never an
// order check. costPerContract already includes the opening fee.
export function estimatedAmounts(cost: VenueCost, binary: boolean) {
  const principal = cost.averagePrice === null ? null : cost.averagePrice * cost.filled
  const warnings: string[] = []
  if (principal !== null && principal > MAX_ORDER_VALUE)
    warnings.push('Estimated principal exceeds the ' + MAX_ORDER_VALUE + ' USDC Testnet buy cap.')
  if (principal !== null && principal < MIN_ORDER_VALUE && cost.unfilled === 0)
    warnings.push('Estimated principal is below the ' + MIN_ORDER_VALUE + ' USDC Testnet minimum.')
  if (cost.averagePrice !== null && cost.bestAsk !== null && cost.averagePrice - cost.bestAsk > PRICE_BAND + 1e-9)
    warnings.push('Average fill exceeds the ask by more than the ' + Math.round(100 * PRICE_BAND) + '¢ Testnet band.')
  const total =
    cost.costPerContract !== null && !cost.error && cost.unfilled === 0 && cost.filled > 0
      ? cost.costPerContract * cost.filled
      : null
  const net = total === null || !binary ? null : cost.filled - total - cost.feeIfWins
  return { warnings, total, net }
}

// Event is a buy estimate. The execution API's slippage is the dollar
// difference from the top ask. The ticket compares the walk to the mid.
export function estimatedSlippage(cost: VenueCost | null): number | null {
  if (!cost || cost.venue !== 'hyperliquid' || cost.error || cost.unfilled !== 0 || !(cost.filled > 0)) return null
  const { mid, averagePrice } = cost
  if (mid === null || averagePrice === null || !(mid > 0) || !Number.isFinite(averagePrice) || averagePrice < mid) return null
  return ((averagePrice - mid) / mid) * 100
}

export function parseMaxSlippage(text: string): number | null {
  if (!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(text.trim())) return null
  const percent = Number(text)
  return percent <= 100 ? percent : null
}

export function spreadDetail(cost: VenueCost): string {
  if (cost.bestAsk === null || cost.averagePrice === null || !cost.filled) return 'The bid and ask are far apart.'
  return `Filling ${contracts(cost.filled)} contracts walks the book from ${formatAsk(cost.bestAsk)} to a ${formatAsk(cost.averagePrice)} average.`
}
