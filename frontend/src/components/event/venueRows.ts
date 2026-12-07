import type { VenueCost } from '../../types/execution'

// The backend's row error for a venue that cannot price the No side
// (NO_SIDE_UNAVAILABLE in backend/app/main.py): a Polymarket link that
// is comparable to a market whose outcomes are not literally Yes/No. It
// sends no error code, so the text is matched exactly.
export const NO_SIDE_UNAVAILABLE = 'No-side estimates not available for this venue yet'

// A row the venue simply does not offer (shown muted), as opposed to a
// request that failed (shown as an error).
export function isUnavailableRow(cost: VenueCost): boolean {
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
