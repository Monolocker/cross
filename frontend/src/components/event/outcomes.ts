import { hyperliquidQuote } from '../../features/markets/crossVenue'
import { isPriceUnreliable } from '../../features/markets/pricing'
import type { OutcomeMarket } from '../../types/market'
import { MAX_SERIES } from '../charts/series'
import { isFallback } from '../market/fallback'

// The Event page's view of a multi-outcome question (M3b). Pure, tested
// in outcomes.test.ts.

// Which side of an outcome the ticket buys: 0 is Yes, 1 is No.
export type SideIndex = 0 | 1

// Every outcome of the market's question, in table order: usable prices
// first, highest Yes price first, unreliable books after them. The
// question's fallback is left out (owner's call, see market/fallback.ts)
// unless it is the page's own market, opened from a direct link; then it
// is listed last. Empty when the market is not part of a question with
// at least two outcomes listed (then the page keeps its single chart).
export function questionOutcomes(markets: OutcomeMarket[], market: OutcomeMarket): OutcomeMarket[] {
  const parent = market.parent
  if (parent === null) return []
  const siblings = markets.filter(
    (candidate) => candidate.parent?.id === parent.id && (!isFallback(candidate) || candidate.id === market.id),
  )
  if (siblings.length < 2) return []
  const rank = (outcome: OutcomeMarket) =>
    outcome.parent?.role === 'fallback' ? 2 : isPriceUnreliable(outcome) ? 1 : 0
  return [...siblings].sort(
    (a, b) => rank(a) - rank(b) || (b.sides[0]?.price ?? -1) - (a.sides[0]?.price ?? -1) || a.id.localeCompare(b.id),
  )
}

// "Buffalo Bills": the outcome's own name within its question.
export function outcomeLabel(market: OutcomeMarket): string {
  return market.parent?.outcomeLabel ?? market.question
}

// What buying each side on Hyperliquid costs now: the Yes ask, and the
// No ask (1 − the Yes bid: the two books are one merged book). Null with
// no usable book.
export function sideAsks(market: OutcomeMarket): { yes: number | null; no: number | null } {
  const quote = hyperliquidQuote(market)
  return { yes: quote.ask, no: quote.bid === null ? null : 1 - quote.bid }
}

// The chart's first lines: the page's outcome plus the highest-priced
// others, in table order, up to the series limit.
export function defaultCharted(outcomes: OutcomeMarket[], currentId: string): string[] {
  const others = outcomes.filter((outcome) => outcome.id !== currentId && !isPriceUnreliable(outcome))
  return [currentId, ...others.slice(0, MAX_SERIES - 1).map((outcome) => outcome.id)]
}

// Turn one outcome's line on or off. At least one stays on, no more than
// the series limit, and the page's outcome cannot be turned off.
export function toggleCharted(charted: string[], id: string, currentId: string): string[] {
  if (charted.includes(id)) {
    if (id === currentId || charted.length === 1) return charted
    return charted.filter((one) => one !== id)
  }
  if (charted.length >= MAX_SERIES) return charted
  return [...charted, id]
}

// The page's outcome is always charted: when another outcome becomes the
// page's, it joins the chart, replacing the most recently added line if
// the chart is full.
export function withCurrent(charted: string[], currentId: string): string[] {
  if (charted.includes(currentId)) return charted
  if (charted.length < MAX_SERIES) return [...charted, currentId]
  return [...charted.slice(0, -1), currentId]
}

// Series color slots (0..MAX_SERIES-1) that stick to their outcome: a
// line keeps its color while it stays on, and a new line takes the
// lowest free slot, so turning one off never repaints the others
// (DESIGN.md: color follows the entity, never its rank).
export function assignColors(previous: ReadonlyMap<string, number>, charted: string[]): Map<string, number> {
  const next = new Map<string, number>()
  for (const id of charted) {
    const slot = previous.get(id)
    if (slot !== undefined) next.set(id, slot)
  }
  const used = new Set(next.values())
  for (const id of charted) {
    if (next.has(id)) continue
    let slot = 0
    while (used.has(slot)) slot += 1
    next.set(id, slot)
    used.add(slot)
  }
  return next
}
