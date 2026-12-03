import type { OutcomeMarket } from '../../types/market'
import type { VenueCost } from '../../types/execution'
import type { ElsewhereEntry, MatchLevel, Venue } from '../../types/venue'

// Cross-venue reading of one outcome (redesign): its Yes-side ask on
// Hyperliquid and on every confirmed link, the cheapest of them, and the
// gap between the cheapest and the dearest. Pure functions only, like
// discovery.ts: no React, no fetching.
//
// All prices are dollars per $1 contract for the outcome resolving Yes
// (side 0), which is what both the HL book check and VenueQuote describe.

export type QuoteVenue = 'hyperliquid' | Venue

export const VENUE_SHORT: Record<QuoteVenue, string> = {
  hyperliquid: 'HL',
  polymarket: 'PM',
  kalshi: 'KS',
}

export const VENUE_FULL: Record<QuoteVenue, string> = {
  hyperliquid: 'Hyperliquid',
  polymarket: 'Polymarket',
  kalshi: 'Kalshi',
}

export interface VenueQuoteView {
  venue: QuoteVenue
  ask: number | null // best ask; null = none, or no usable book
  bid: number | null // best bid; null = none, or no usable book
  price: number | null // the venue's reference price (HL: side price)
  matchLevel: MatchLevel | null // null for Hyperliquid itself
  note: string // the link's note ("" for HL and identical links)
  error: string | null // why a linked venue has no quote
}

export interface CrossVenueView {
  quotes: VenueQuoteView[] // Hyperliquid first, then linked venues
  best: VenueQuoteView | null // lowest ask among venues that have one
  gap: number | null // dearest minus cheapest ask; null below 2 asks
  linked: number // confirmed links (with or without a quote)
}

// Links arrive as one flat list (GET /elsewhere); rows look them up by
// market id.
export function groupByMarket(entries: ElsewhereEntry[]): Map<string, ElsewhereEntry[]> {
  const byMarket = new Map<string, ElsewhereEntry[]>()
  for (const entry of entries) {
    const list = byMarket.get(entry.link.marketId)
    if (list === undefined) {
      byMarket.set(entry.link.marketId, [entry])
    } else {
      list.push(entry)
    }
  }
  return byMarket
}

// Hyperliquid's ask and bid come from the background book check (display
// only, minutes old). An unreliable book (empty, one-sided, very wide)
// has no ask or bid worth comparing, same rule as isPriceUnreliable.
export function hyperliquidQuote(market: OutcomeMarket): VenueQuoteView {
  const book = market.book
  const usable = book !== null && book.quality !== 'unreliable'
  return {
    venue: 'hyperliquid',
    ask: usable ? book.ask : null,
    bid: usable ? book.bid : null,
    price: market.sides[0]?.price ?? null,
    matchLevel: null,
    note: '',
    error: null,
  }
}

export function linkedQuote(entry: ElsewhereEntry): VenueQuoteView {
  const { link, quote, error } = entry
  return {
    venue: link.venue,
    ask: quote?.ask ?? null,
    bid: quote?.bid ?? null,
    price: quote?.price ?? null,
    matchLevel: link.matchLevel,
    note: link.note,
    error: quote === null ? (error ?? 'No quote available') : null,
  }
}

export function crossVenueView(
  market: OutcomeMarket,
  entries: ElsewhereEntry[] | undefined,
): CrossVenueView {
  const linked = entries ?? []
  const quotes = [hyperliquidQuote(market), ...linked.map(linkedQuote)]
  const priced = quotes.filter((quote): quote is VenueQuoteView & { ask: number } => quote.ask !== null)

  let best: VenueQuoteView | null = null
  for (const quote of priced) {
    if (best === null || best.ask === null || quote.ask < best.ask) {
      best = quote
    }
  }

  const asks = priced.map((quote) => quote.ask)
  const gap = asks.length >= 2 ? Math.max(...asks) - Math.min(...asks) : null

  return { quotes, best, gap, linked: linked.length }
}

// The cheapest way to buy the OTHER side (No) of a binary outcome: on
// every venue, buying No costs 1 − the best Yes bid. Null when no venue
// has a Yes bid.
export function bestNoAsk(view: CrossVenueView): { venue: QuoteVenue; ask: number } | null {
  let best: { venue: QuoteVenue; ask: number } | null = null
  for (const quote of view.quotes) {
    if (quote.bid === null) {
      continue
    }
    const ask = 1 - quote.bid
    if (best === null || ask < best.ask) {
      best = { venue: quote.venue, ask }
    }
  }
  return best
}

// The dearest venue, for "KS 37¢ → HL 39¢" labels next to a gap.
export function dearestQuote(view: CrossVenueView): VenueQuoteView | null {
  let dearest: VenueQuoteView | null = null
  for (const quote of view.quotes) {
    if (quote.ask !== null && (dearest === null || dearest.ask === null || quote.ask > dearest.ask)) {
      dearest = quote
    }
  }
  return dearest
}

// How loud a gap is: 3¢ or more is worth a look, 1.5¢ or more is
// notable, anything smaller is noise next to fees.
export type GapTone = 'large' | 'notable' | 'small'

export function gapTone(gap: number): GapTone {
  if (gap >= 0.03) return 'large'
  if (gap >= 0.015) return 'notable'
  return 'small'
}

// 0.02 -> "2.0¢". A gap is a price difference, so it is always shown in
// cents, even for markets whose prices read as probabilities.
export function formatGap(gap: number): string {
  return `${(gap * 100).toFixed(1)}¢`
}

// --- Execution costs (GET /markets/{id}/execution) -------------------

// The one number venues are ranked by: the break-even probability when
// the backend has one (it folds in fees charged now AND at settlement),
// else the cost per contract. Lower is cheaper.
export function allInCost(cost: VenueCost): number | null {
  return cost.breakEven ?? cost.costPerContract
}

// The cheapest COMPLETE fill (same rule as 22.4's "Cost to buy"): a row
// that cannot fill the whole size is not comparable, however good its
// partial price looks. Null unless at least two venues can compete.
export function cheapestCost(venues: VenueCost[]): VenueCost | null {
  const complete = venues.filter((cost) => cost.error === null && cost.unfilled === 0 && allInCost(cost) !== null)
  if (complete.length < 2) {
    return null
  }
  return complete.reduce((best, cost) => ((allInCost(cost) ?? Infinity) < (allInCost(best) ?? Infinity) ? cost : best))
}