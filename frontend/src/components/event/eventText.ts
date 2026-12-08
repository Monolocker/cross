// Small text helpers for the Event page (M3). Pure, so they are tested.

import { VENUE_FULL, type QuoteVenue } from '../../features/markets/crossVenue'
import type { ElsewhereEntry } from '../../types/venue'
import type { SideTimes } from './latestAsk'

// The first sentence of a link note, kept visible under the venue name
// while the whole note sits on the Comparable badge. A sentence ends at
// ".", "!" or "?" followed by a space and a capital letter, or at the end
// of the text, so "KXSB-27" or "2026.5" never cut it short.
export function firstSentence(note: string): string {
  const text = note.trim()
  const match = /^.*?[.!?](?=\s+[A-Z]|$)/s.exec(text)
  return match === null ? text : match[0]
}

// Rules text runs long; the preview shows this many lines with a fade
// and a "Show full rules" button (M3 decision 3).
export const RULES_PREVIEW_LINES = 6

// When each ask in the stat strip was read (M3c decision 1a, critique
// E-F1): a linked venue's from its last quote fetch, Hyperliquid's from
// the reading the page shows for that side (withLatestWalk: the
// execution walk for the priced side, else the background book check).
// The strip shows these readings while the order book below streams
// live, so the time is what makes a difference between the two
// explainable. One entry per venue, in the order given; Hyperliquid is
// split into "Hyperliquid Yes" and "Hyperliquid No" only when both sides
// are on the strip with different times. At is null when unknown.
export interface StripAsk {
  venue: QuoteVenue
  side: 0 | 1
}

export function quoteTimes(
  elsewhere: ElsewhereEntry[] | undefined,
  asks: StripAsk[],
  hyperliquid: SideTimes,
  sideLabels: [string, string],
): { key: string; label: string; at: string | null }[] {
  const hlTime = (side: 0 | 1) => (side === 0 ? hyperliquid.yes : hyperliquid.no)
  const hlSides = new Set(asks.filter((ask) => ask.venue === 'hyperliquid').map((ask) => ask.side))
  const split = hlSides.size === 2 && hlTime(0) !== hlTime(1)
  const seen = new Set<string>()
  const times: { key: string; label: string; at: string | null }[] = []
  for (const { venue, side } of asks) {
    const key = venue === 'hyperliquid' && split ? `hyperliquid-${side}` : venue
    if (seen.has(key)) continue
    seen.add(key)
    if (venue === 'hyperliquid') {
      times.push({ key, label: split ? `${VENUE_FULL.hyperliquid} ${sideLabels[side]}` : VENUE_FULL.hyperliquid, at: hlTime(side) })
    } else {
      const at = elsewhere?.find((entry) => entry.link.venue === venue)?.quote?.fetchedAt ?? null
      times.push({ key, label: VENUE_FULL[venue], at })
    }
  }
  return times
}

// A quote older than this is called out next to its time.
export const OLD_QUOTE_MS = 10 * 60_000

export function isOldQuote(at: string | null, now: number): boolean {
  if (at === null) return false
  const time = Date.parse(at)
  return Number.isFinite(time) && now - time > OLD_QUOTE_MS
}
