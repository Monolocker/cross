// The open market lives in the URL (redesign): ?market=<id>. Same
// approach as the trader dashboard (features/trader/url.ts): no router
// library, just the History API, so an Event page can be shared and
// Back returns to Discover.

// Outcome ids are plain integers (see watchlist.ts).
const MARKET_ID = /^\d+$/

// The market the current URL names; null when it names none (or junk).
export function readMarketLocation(search: string = window.location.search): string | null {
  const id = new URLSearchParams(search).get('market')
  return id !== null && MARKET_ID.test(id) ? id : null
}

// The URL for a market's Event page, or the plain app URL for null.
export function marketHref(marketId: string | null): string {
  if (marketId === null) {
    return window.location.pathname
  }
  const params = new URLSearchParams({ market: marketId })
  return `${window.location.pathname}?${params.toString()}`
}