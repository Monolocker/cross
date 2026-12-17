import type { CrossVenueView } from '../../features/markets/crossVenue'
import type { ExecutionEstimate, ExecutionVenue } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { lowestBreakEvens } from '../market/breakEven'
import { comparisonRows, rankComparison, type ComparisonRow } from '../market/venueEstimate'
import { estimateForSide } from './latestAsk'
import { estimateState } from './ticketEstimate'

// The table follows the displayed full-fill prices. Only rankComparison
// decides whether a saving can be claimed. Stable ties retain venue order.
function displayedBreakEven(row: ComparisonRow) {
  return row.complete && row.cost?.breakEven != null && Number.isFinite(row.cost.breakEven) ? row.cost.breakEven : Infinity
}

// The rail and the table must never disagree about which size can be ranked.
export function positionView(
  market: OutcomeMarket,
  side: 0 | 1,
  sizeText: string,
  response: ExecutionEstimate | undefined,
  links: ElsewhereEntry[],
  now: number,
  stale: boolean,
  pending: boolean,
  inspected: ExecutionVenue,
) {
  const data = estimateForSide(response, market.id, side)
  const state = estimateState(sizeText, data?.size ?? null, pending)
  const rows = data && state.kind !== 'invalid' ? comparisonRows(market, links, data, now, 'event') : []
  const active = rows.find((row) => row.venue === inspected) ?? rows.find((row) => row.venue === 'hyperliquid')
  rows.sort((a, b) => displayedBreakEven(a) - displayedBreakEven(b))
  const current = state.kind === 'current'
  const ranking = rankComparison(rows, stale || !current)
  const lowest = lowestBreakEvens(
    rows.flatMap((row) => (!row.unreliable && row.cost?.breakEven != null ? [row.cost] : [])),
    data?.size ?? 0,
  )
  const allOld = rows.length > 0 && rows.every((row) => row.age === 'Old book')
  const winner = rows.find((row) => row.venue === ranking.best)?.cost ?? null
  return { allOld, winner, data, state, rows, active, current, ranking, lowest, stale }
}

export type PositionView = ReturnType<typeof positionView>

export function sideGap(view: CrossVenueView, side: 0 | 1, binary: boolean) {
  if (side === 1 && !binary) return null
  const prices = view.quotes
    .flatMap((q) => {
      const ask = side === 0 ? q.ask : q.bid === null ? null : 1 - q.bid
      return ask === null || q.error ? [] : [{ venue: q.venue, ask }]
    })
    .sort((a, b) => a.ask - b.ask)
  if (prices.length < 2) return null
  const first = prices[0],
    last = prices[prices.length - 1]
  return { first, last, gap: last.ask - first.ask }
}
