import { hyperliquidQuote } from '../../features/markets/crossVenue'
import type { ExecutionEstimate, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { isHighSlippage, isOldBook } from '../event/venueRows'
import { formatAsk } from './askFormat'

const ORDER = ['hyperliquid', 'polymarket', 'kalshi'] as const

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
export function comparisonRows(
  market: OutcomeMarket,
  links: ElsewhereEntry[],
  data: ExecutionEstimate,
  now: number,
  display: 'discover' | 'event' = 'discover',
) {
  if (market.id !== data.marketId || !(data.size > 0) || !Number.isFinite(data.size)) return []
  return ORDER.flatMap((venue) => {
    const entry = links.find((e) => e.link.venue === venue && e.link.marketId === market.id)
    const link = entry?.link
    if (venue !== 'hyperliquid' && !link) return []
    const row = data.venues.find((r) => r.venue === venue && r.externalId === (link?.externalId ?? null))
    const quality = row && !row.error ? executionQuality(row) : null
    const book = hyperliquidQuote(market)
    const unavailable = data.side === 1 ? book.bid === null : book.ask === null
    const unreliable = quality === 'unreliable' || (venue === 'hyperliquid' && unavailable)
    // Event can display a walk from a suspect book. A displayed fill
    // remains ineligible for a savings claim, even with a complete size.
    const cost = row && !row.error && (!unreliable || display === 'event') ? row : null
    const age = cost && bookAge(cost, now)
    const complete = cost?.filled === data.size && cost.unfilled === 0
    let problem: string | null = null
    if (unreliable) problem = 'Unreliable book'
    else if (!cost) problem = 'Estimate unavailable'
    else if (!complete) problem = 'Partial fill'
    else if (cost.breakEven === null) problem = 'No break-even'
    else if (cost.averagePrice === null || cost.costPerContract === null) problem = 'Incomplete estimate'
    else if (entry && (entry.error || (data.side === 1 ? entry.quote?.bid : entry.quote?.ask) == null))
      problem = 'Quote unavailable'
    else if (link && (cost.matchLevel !== link.matchLevel || entry?.quote?.externalId !== link.externalId))
      problem = 'Link changed'
    const auto = link?.source === 'auto'
    const comparable = link?.matchLevel === 'comparable'
    const total = complete && cost.costPerContract !== null ? cost.costPerContract * cost.filled : null
    const rank = cost && !problem && !age && !auto ? cost.breakEven : null
    return [
      {
        venue,
        entry,
        error: row?.error ?? null,
        link,
        cost,
        quality,
        unreliable,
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
  if (rows.length === 1) return { reason: 'Only Hyperliquid is linked. Add a venue to compare costs.' }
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

export type ComparisonRow = ReturnType<typeof comparisonRows>[number]
