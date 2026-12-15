import { hyperliquidQuote } from '../../features/markets/crossVenue'
import type { CategoryFilter } from '../../features/markets/discoverView'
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

// Operate on filtered outcomes before grouping. Never pin a stale market
// object across polls, and never query costs to select the lead.
export function chooseLead(markets: OutcomeMarket[], links: LinkMap, heldId: string | null, category: CategoryFilter = 'all') {
  const allowSingle = category === 'crypto' || category === 'econ' || category === 'tradfi'
  let best: OutcomeMarket | null = null
  let bestPriority = -1
  for (const market of markets) {
    if (!openBinary(market)) continue
    const priced = hyperliquidQuote(market).ask !== null
    const linked = priced && links.get(market.id)?.some(({ quote, error }) => !error && quote?.ask != null)
    if (!linked && !allowSingle) continue
    // A linked comparison always supersedes a single-venue preview. Keep
    // the same outcome through volume changes within each group.
    const priority = linked ? 2 : priced ? 1 : 0
    if (priority < bestPriority) continue
    if (priority === bestPriority && best?.id === heldId) continue
    const volume = market.volume24h ?? -1
    if (
      !best ||
      priority > bestPriority ||
      market.id === heldId ||
      volume > (best.volume24h ?? -1) ||
      (volume === (best.volume24h ?? -1) && market.id < best.id)
    ) {
      best = market
      bestPriority = priority
    }
  }
  return best
}

export function currentEstimate(data: ExecutionEstimate | undefined, id: string) {
  return data?.size === COMPARISON_SIZE ? estimateForSide(data, id, 0) : undefined
}
