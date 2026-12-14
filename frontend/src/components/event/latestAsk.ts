import type { ExecutionEstimate } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'

// When each side's Hyperliquid ask on the page was read.
export interface SideTimes {
  yes: string | null
  no: string | null
}

// A query can keep the previous response during a change. Only a change
// of size can safely keep its labelled estimate under the current side.
export function estimateForSide(estimate: ExecutionEstimate | undefined, marketId: string, side: 0 | 1) {
  return estimate?.marketId === marketId && (estimate.side ?? 0) === side ? estimate : undefined
}

// One Hyperliquid ask per side on the Event page (critique E-F3, owner's
// priority after M4). The strip, the outcome rows and the ticket's side
// buttons used the background book check, Compare venues and the
// ticket's estimate the execution walk, so one side could read 15.99¢,
// 16.00¢ and 15.983¢ at once. The walk is the fresher reading (it polls),
// so for the side it priced it replaces the book check's ask wherever the
// page shows one: Yes from its best ask, No as 1 − the Yes bid, which is
// how the book check derives it. The other side keeps the book check,
// with its own time. The order book still streams live and says so.
//
// Returns the market to read asks from (only the book's ask, bid and
// spread change; quality is the book check's, so an unreliable book
// still shows no ask) and each side's time. The walk is used only when
// it is for this market and side (a placeholder from the previous side
// is not), has no error, and is newer than the book check.
export function withLatestWalk(
  market: OutcomeMarket,
  estimate: ExecutionEstimate | undefined,
  side: 0 | 1,
): { market: OutcomeMarket; times: SideTimes } {
  const book = market.book
  const checkedAt = book?.checkedAt ?? null
  const unchanged = { market, times: { yes: checkedAt, no: checkedAt } }
  if (book === null) return unchanged

  const row = estimateForSide(estimate, market.id, side)?.venues.find((cost) => cost.venue === 'hyperliquid')
  if (row === undefined || row.error !== null || row.bookTime === null) return unchanged
  const walkedAt = Date.parse(row.bookTime)
  if (!Number.isFinite(walkedAt)) return unchanged
  if (checkedAt !== null && Number.isFinite(Date.parse(checkedAt)) && walkedAt <= Date.parse(checkedAt)) return unchanged

  const ask = side === 0 ? row.bestAsk : book.ask
  const bid = side === 1 ? (row.bestAsk === null ? null : 1 - row.bestAsk) : book.bid
  const spread = ask !== null && bid !== null ? ask - bid : book.spread
  return {
    market: { ...market, book: { ...book, ask, bid, spread } },
    times: side === 0 ? { yes: row.bookTime, no: checkedAt } : { yes: checkedAt, no: row.bookTime },
  }
}
