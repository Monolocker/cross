import { hyperliquidQuote, type QuoteVenue } from '../../features/markets/crossVenue'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'

// When an ask was read (M3d, critique D-F1): Hyperliquid's from the
// background book check, a linked venue's from its last quote. Null when
// the venue has no time for it. Pure, tested in askTime.test.ts.
export function askTime(market: OutcomeMarket, elsewhere: ElsewhereEntry[] | undefined, venue: QuoteVenue): string | null {
  if (venue === 'hyperliquid') return market.book?.checkedAt ?? null
  return elsewhere?.find((entry) => entry.link.venue === venue)?.quote?.fetchedAt ?? null
}

// The oldest of every ask these markets put on screen: Hyperliquid's
// when its book is usable, and each linked venue's that has an ask. A
// time that doesn't parse is skipped. Null when no ask carries a time.
export function oldestAskTime(markets: OutcomeMarket[], elsewhereByMarket: Map<string, ElsewhereEntry[]>): string | null {
  const times: (string | null | undefined)[] = []
  for (const market of markets) {
    if (hyperliquidQuote(market).ask !== null) times.push(market.book?.checkedAt)
    for (const entry of elsewhereByMarket.get(market.id) ?? []) {
      if (entry.quote !== null && entry.quote.ask !== null) times.push(entry.quote.fetchedAt)
    }
  }
  let oldest: string | null = null
  let oldestTime = Infinity
  for (const at of times) {
    const time = at === null || at === undefined ? NaN : Date.parse(at)
    if (Number.isFinite(time) && time < oldestTime) {
      oldest = at ?? null
      oldestTime = time
    }
  }
  return oldest
}
