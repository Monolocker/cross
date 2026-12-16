import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'

// Only send public venue IDs. Gather them before applying any personal
// watchlist, category or deployer filters.
export function liveCandidates(markets: OutcomeMarket[], links: ReadonlyMap<string, ElsewhereEntry[]>, now: number) {
  const candidates = new Map<string, string>()
  for (const market of markets) {
    if (market.status !== 'open' || !market.eventAt || !(Date.parse(market.eventAt) <= now)) continue
    if (market.resolvesBy && !(Date.parse(market.resolvesBy) > now)) continue
    const entry = links.get(market.id)?.find(({ link }) => link.venue === 'polymarket' && link.marketId === market.id)
    if (entry && /^\d+$/.test(entry.link.externalId)) candidates.set(market.id, entry.link.externalId)
  }
  return candidates
}
