import type { OutcomeMarket } from '../../types/market'

// A question's fallback outcome: the catch-all that pays when no named
// outcome does ("Fallback" in Hyperliquid's templates). The owner asked
// for these out of the UI (2026-12-07): they are rarely tradable and read
// as noise beside the named outcomes. Discover, search and the Outcomes
// panel leave them out; a direct link to one still opens its page, and
// Portfolio keeps showing any position held in one.
export function isFallback(market: OutcomeMarket): boolean {
  return market.parent?.role === 'fallback'
}

export function withoutFallbacks(markets: OutcomeMarket[]): OutcomeMarket[] {
  return markets.some(isFallback) ? markets.filter((market) => !isFallback(market)) : markets
}
