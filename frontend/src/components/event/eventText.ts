// Small text helpers for the Event page (M3). Pure, so they are tested.

import type { QuoteVenue } from '../../features/markets/crossVenue'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'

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

// When each venue's quote in the stat strip was taken (M3c decision 1a,
// critique E-F1): Hyperliquid's from its background book check, a linked
// venue's from its last quote fetch. The strip shows these snapshots
// while the order book below streams live, so the time is what makes a
// difference between the two explainable. One entry per venue, in the
// order given; null when the time is unknown.
export function quoteTimes(
  market: OutcomeMarket,
  elsewhere: ElsewhereEntry[] | undefined,
  venues: QuoteVenue[],
): { venue: QuoteVenue; at: string | null }[] {
  const seen = new Set<QuoteVenue>()
  const times: { venue: QuoteVenue; at: string | null }[] = []
  for (const venue of venues) {
    if (seen.has(venue)) continue
    seen.add(venue)
    const at =
      venue === 'hyperliquid'
        ? (market.book?.checkedAt ?? null)
        : (elsewhere?.find((entry) => entry.link.venue === venue)?.quote?.fetchedAt ?? null)
    times.push({ venue, at })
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
