import type { VenueCost } from '../../types/execution'

// The backend's row error for a venue that cannot price the No side
// (NO_SIDE_UNAVAILABLE in backend/app/main.py): a Polymarket link that
// is comparable to a market whose outcomes are not literally Yes/No. It
// sends no error code, so the text is matched exactly.
export const NO_SIDE_UNAVAILABLE = 'No-side estimates not available for this venue yet'

// A row the venue simply does not offer (shown muted), as opposed to a
// request that failed (shown as an error).
export function isUnavailableRow(cost: Pick<VenueCost, 'error'>): boolean {
  return cost.error === NO_SIDE_UNAVAILABLE
}

// A venue's book older than this is called out in amber next to its
// time (M3c, critique E-F2): the estimate walks a book that may have
// moved since.
export const OLD_BOOK_MS = 60_000

export function isOldBook(bookTime: string | null, now: number): boolean {
  if (bookTime === null) return false
  const time = Date.parse(bookTime)
  return Number.isFinite(time) && now - time > OLD_BOOK_MS
}

// The rows that can be called cheapest: every venue but a Hyperliquid
// book with no reliable price (critique E-F4), whose average fill is an
// artifact of a one-sided or very wide book, not a price to compare.
export function comparableRows(venues: VenueCost[], hyperliquidUnreliable: boolean): VenueCost[] {
  return hyperliquidUnreliable ? venues.filter((cost) => cost.venue !== 'hyperliquid') : venues
}

// Slippage worth calling out (M3d decision 4a, critique E-F4): at least
// 1¢, or at least 10% of the best ask. Thin HIP-4 books move a lot when
// a fill walks them, and the break-even already counts it, but a trader
// sizing up needs to see that the average is far from the top of book.
export const HIGH_SLIPPAGE = 0.01
export const HIGH_SLIPPAGE_SHARE = 0.1

export function isHighSlippage(cost: VenueCost): boolean {
  if (cost.error !== null || cost.slippage === null) return false
  // A hair of tolerance: 1¢ computed from two prices can land at 0.00999…
  const slip = cost.slippage + 1e-9
  return slip >= HIGH_SLIPPAGE || (cost.bestAsk !== null && cost.bestAsk > 0 && slip >= HIGH_SLIPPAGE_SHARE * cost.bestAsk)
}

// A row's fees per $1 contract, so they sit in the same unit as the
// prices beside them (critique E-F3): the backend sends dollar totals
// for the whole fill. Null when nothing filled.
export function perContract(dollars: number, filled: number): number | null {
  return filled > 0 ? dollars / filled : null
}
