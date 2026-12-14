import { hyperliquidQuote } from '../../features/markets/crossVenue'
import type { CategoryFilter } from '../../features/markets/discoverView'
import type { ExecutionEstimate, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { estimateForSide } from '../event/latestAsk'
import { isHighSlippage, isOldBook } from '../event/venueRows'
import { formatAsk } from '../market/askFormat'

export const COMPARISON_SIZE = 500
const ORDER = ['hyperliquid', 'polymarket', 'kalshi'] as const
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

// The execution response computes mid from both best levels. An absent
// mid means a one-sided book. Round away floating noise at the 2¢/10¢ cuts.
export function executionQuality({ mid, bestAsk }: Pick<VenueCost, 'mid' | 'bestAsk'>) {
  if (mid === null || bestAsk === null) return 'unreliable'
  const spread = 2 * (bestAsk - mid)
  if (!Number.isFinite(spread) || spread < 0 || spread > 0.1 + 1e-9) return 'unreliable'
  return spread > 0.02 + 1e-9 ? 'wide' : 'tight'
}

function bookAge(cost: VenueCost, now: number) {
  if (!cost.bookTime || !Number.isFinite(Date.parse(cost.bookTime))) return 'Time unavailable'
  if (Date.parse(cost.bookTime) > now) return 'Future timestamp'
  return isOldBook(cost.bookTime, now) ? 'Old book' : null
}

// Resolve the exact venue link again on refresh. A replacement link on
// the same venue must not inherit the previous contract's estimate.
export function comparisonRows(market: OutcomeMarket, links: ElsewhereEntry[], data: ExecutionEstimate, now: number) {
  return ORDER.flatMap((venue) => {
    const entry = links.find((e) => e.link.venue === venue && e.link.marketId === market.id)
    const link = entry?.link
    if (venue !== 'hyperliquid' && !link) return []
    const row = data.venues.find((r) => r.venue === venue && r.externalId === (link?.externalId ?? null))
    const quality = row && !row.error ? executionQuality(row) : null
    const unreliable = quality === 'unreliable' || (venue === 'hyperliquid' && hyperliquidQuote(market).ask === null)
    const cost = row && !row.error && !unreliable ? row : null
    const age = cost && bookAge(cost, now)
    const complete = cost?.filled === COMPARISON_SIZE && cost.unfilled === 0
    let problem: string | null = null
    if (unreliable) problem = 'Unreliable book'
    else if (!cost) problem = 'Estimate unavailable'
    else if (!complete) problem = 'Partial fill'
    else if (cost.breakEven === null) problem = 'No break-even'
    else if (cost.averagePrice === null || cost.costPerContract === null) problem = 'Incomplete estimate'
    else if (entry && (entry.error || entry.quote?.ask == null)) problem = 'Quote unavailable'
    else if (link && cost.matchLevel !== link.matchLevel) problem = 'Link changed'
    const auto = link?.source === 'auto'
    const comparable = link?.matchLevel === 'comparable'
    const total = complete && cost.costPerContract !== null ? cost.costPerContract * cost.filled : null
    const rank = cost && !problem && !age && !auto ? cost.breakEven : null
    return [
      {
        venue,
        link,
        cost,
        quality,
        age,
        problem,
        auto,
        comparable,
        total,
        rank,
        complete,
        highSlippage: cost !== null && isHighSlippage(cost),
      },
    ]
  })
}

export function rankComparison(rows: ReturnType<typeof comparisonRows>, stale: boolean) {
  if (stale) return { reason: 'Snapshot stale. Ranking paused.' }
  const eligible = rows.filter((row): row is typeof row & { rank: number } => row.rank !== null).sort((a, b) => a.rank - b.rank)
  if (rows.length && rows.every((row) => row.age === 'Old book'))
    return { reason: 'No ranking. All books are over 60 seconds old.' }
  if (eligible.length < 2 || !eligible.some((row) => row.venue === 'hyperliquid')) {
    return { reason: 'Ranking needs current full fills on Hyperliquid and a reviewed linked venue.' }
  }
  const [first, next] = eligible
  if (formatAsk(first.rank) === formatAsk(next.rank)) return { reason: 'Lowest break-evens tied at displayed precision.' }
  const delta = formatAsk(next.rank - first.rank)
  return { best: first.venue, runner: next.venue, saving: delta === '0.00¢' ? '<0.01¢' : delta }
}
