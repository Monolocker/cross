import type { ElsewhereEntry, Venue, VenueOutcome, VenueQuote } from '../../types/venue'

// Pure helpers for the Outcomes table's venue-only rows (M5 extension,
// decision 5a) and the venue marks on every row.

// Where a mid can be read: both sides of the book, else the last price.
// The widest spread whose mid still reads as an implied probability: the
// backend's line between a wide and an unreliable Hyperliquid book
// (WIDE_MAX_SPREAD in backend/app/services/normalize.py).
export const VENUE_MID_MAX_SPREAD = 0.1

// A venue quote's mid, only on a usable book: both sides, at most 10¢
// apart. A one-sided book's last price isn't an implied probability
// (Event critique 2026-12-10: a Polymarket book with no bid and a 0.2¢
// ask read as a clean 0.1%).
export function quoteMid(quote: VenueQuote): number | null {
  if (quote.bid === null || quote.ask === null) return null
  if (quote.ask - quote.bid > VENUE_MID_MAX_SPREAD + 1e-9) return null
  return (quote.bid + quote.ask) / 2
}

// The quote a venue-only row leads with: the lowest ask (what buying
// costs), ties and missing asks falling back to the venue order.
export function cheapestQuote(outcome: VenueOutcome): VenueQuote | null {
  let best: VenueQuote | null = null
  for (const quote of outcome.quotes) {
    if (quote.ask === null) continue
    if (best === null || best.ask === null || quote.ask < best.ask) best = quote
  }
  return best ?? outcome.quotes[0] ?? null
}

// The implied probability a venue-only row shows, and whose mid it is:
// the first venue that has one (Polymarket before Kalshi, as sent).
export function outcomeMid(outcome: VenueOutcome): { mid: number; venue: Venue } | null {
  for (const quote of outcome.quotes) {
    const mid = quoteMid(quote)
    if (mid !== null) return { mid, venue: quote.venue }
  }
  return null
}

// Dollar volume over 24h, where a venue gives one (Polymarket only).
export function outcomeVolume(outcome: VenueOutcome): number | null {
  const volumes = outcome.quotes.map((quote) => quote.volume24h ?? null).filter((v): v is number => v !== null)
  return volumes.length === 0 ? null : volumes.reduce((sum, v) => sum + v, 0)
}

// Which other venues each Hyperliquid outcome is linked to, for the marks
// under its name: market id -> venues, Polymarket before Kalshi.
export function linkedVenuesById(entries: ElsewhereEntry[] | undefined): Map<string, Venue[]> {
  const byId = new Map<string, Venue[]>()
  for (const entry of entries ?? []) {
    const venues = byId.get(entry.link.marketId) ?? []
    if (!venues.includes(entry.link.venue)) venues.push(entry.link.venue)
    byId.set(entry.link.marketId, venues)
  }
  for (const venues of byId.values()) venues.sort((a, b) => (a === b ? 0 : a === 'polymarket' ? -1 : 1))
  return byId
}

// "on Polymarket and Kalshi" for a header count.
export function venueSourcesText(outcomes: VenueOutcome[]): string {
  const venues = new Set(outcomes.flatMap((outcome) => outcome.quotes.map((quote) => quote.venue)))
  if (venues.has('polymarket') && venues.has('kalshi')) return 'on Polymarket and Kalshi'
  return venues.has('kalshi') ? 'on Kalshi' : 'on Polymarket'
}
