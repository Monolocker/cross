import type { ExecutionEstimate } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { estimateForSide } from '../event/latestAsk'
export const COMPARISON_SIZE = 500
type LinkMap = ReadonlyMap<string, ElsewhereEntry[]>

// The link index includes settled markets. Count each displayed outcome once,
// even with several links. An unavailable quote still counts as a link.
export function coverage(markets: OutcomeMarket[], links: LinkMap) {
  let linked = 0
  let missing = 0
  for (const market of markets) {
    const entries = links.get(market.id)
    if (!entries?.length) continue
    linked++
    missing += entries.filter((entry) => entry.error !== null || entry.quote?.ask == null).length
  }
  return { linked, missing }
}

function openBinary(market: OutcomeMarket) {
  return (
    market.status === 'open' && market.payout === 'binary' && market.parent?.role !== 'fallback' && market.sides[0]?.index === 0
  )
}

// The comparison prices an individual contract. Rank by that contract's
// displayed volume, even when its siblings share a row in the list.
export function featuredMarkets(markets: OutcomeMarket[]) {
  return markets
    .filter(openBinary)
    .sort((a, b) => (b.volume24h ?? -1) - (a.volume24h ?? -1) || a.id.localeCompare(b.id))
    .slice(0, 5)
}

export function currentEstimate(data: ExecutionEstimate | undefined, id: string) {
  return data?.size === COMPARISON_SIZE ? estimateForSide(data, id, 0) : undefined
}
