import { bestNoAsk, crossVenueView, type CrossVenueView, type QuoteVenue } from '../../features/markets/crossVenue'
import { sortEntries } from '../../features/markets/discovery'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'
import { isPriceUnreliable, visibleChange } from '../../features/markets/pricing'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { MAX_SERIES } from '../charts/series'
import { askTime } from '../market/askTime'

// Discover's featured chart panel (M2b): which markets it pages through
// and which outcomes it shows. Pure functions, tested in featured.test.ts.

export const FEATURED_COUNT = 5

// One question appears once, even on the Price gaps tab where its
// outcomes are listed as separate rows.
function questionKey(entry: ListEntry): string {
  if (entry.kind === 'question') return `q:${entry.id}`
  return entry.market.parent !== null ? `q:${entry.market.parent.id}` : `m:${entry.market.id}`
}

// The entries the list below the panel shows: everything except the
// featured ones (M2c decision 1), so no market is listed twice. Matched
// by question, so a question featured whole also drops its outcomes
// where they are listed flat.
export function withoutFeatured(entries: ListEntry[], featured: ListEntry[]): ListEntry[] {
  if (featured.length === 0) return entries
  const keys = new Set(featured.map(questionKey))
  return entries.filter((entry) => !keys.has(questionKey(entry)))
}

// The busiest entries (24h volume) among those the table shows, with the
// current tab and filters already applied. Reuses the table's own
// "trending" order, so the two never disagree.
export function featuredCandidates(entries: ListEntry[], now: number): ListEntry[] {
  const seen = new Set<string>()
  const picks: ListEntry[] = []
  for (const entry of sortEntries(entries, 'trending', now)) {
    const key = questionKey(entry)
    if (seen.has(key) || !entryMembers(entry).some((market) => market.status === 'open')) continue
    seen.add(key)
    picks.push(entry)
    if (picks.length === FEATURED_COUNT) break
  }
  return picks
}

export interface FeaturedOutcome {
  key: string
  label: string
  // The market whose (side-0) history is charted, and that opens on click.
  marketId: string
  // Side 1 of a binary: its price is 1 − side 0's.
  mirrored: boolean
  // Cheapest ask across linked venues; null with no usable book.
  ask: number | null
  // The venue that ask is on, and the link's note when that venue's
  // market is only comparable (null for Hyperliquid and identical links).
  venue: QuoteVenue | null
  comparableNote: string | null
  // Other venues are linked, so the ask won a comparison: it names its
  // venue even when that is Hyperliquid ("HL 69.23¢"). Without links a
  // Hyperliquid ask stays plain (owner, 2026-12-11).
  compared: boolean
  // When that ask was read (askTime); null without one.
  askAt: string | null
  // Dearest minus cheapest Yes ask across venues; null below 2 asks.
  gap: number | null
  // Hyperliquid's book has no reliable price (isPriceUnreliable).
  unreliable: boolean
  change: number | null
  // Drawn as a line (only the first MAX_SERIES outcomes are).
  charted: boolean
}

// Where an ask comes from, for the venue badge beside it.
function askSource(
  view: CrossVenueView,
  venue: QuoteVenue | null,
  market: OutcomeMarket,
  elsewhere: ElsewhereEntry[] | undefined,
): Pick<FeaturedOutcome, 'venue' | 'comparableNote' | 'askAt' | 'compared'> {
  const compared = view.linked > 0
  if (venue === null) return { venue: null, comparableNote: null, askAt: null, compared }
  const quote = view.quotes.find((candidate) => candidate.venue === venue)
  return {
    venue,
    comparableNote: quote?.matchLevel === 'comparable' ? quote.note : null,
    askAt: askTime(market, elsewhere, venue),
    compared,
  }
}

export interface FeaturedOutcomes {
  outcomes: FeaturedOutcome[]
  // Named outcomes of a question left out of the panel.
  hidden: number
}

function isYesNo(market: OutcomeMarket): boolean {
  return market.sides[0]?.label.toLowerCase() === 'yes'
}

// A standalone binary shows both sides. Named sides (a game: CHI / JAX)
// get a line each, side 1 mirrored from side 0's history; a Yes/No
// market charts Yes only, since No is the same line flipped. A question
// shows its named outcomes by price, the first three charted.
export function featuredOutcomes(
  entry: ListEntry,
  elsewhereByMarket: Map<string, ElsewhereEntry[]>,
): FeaturedOutcomes {
  if (entry.kind === 'market') {
    const market = entry.market
    const elsewhere = elsewhereByMarket.get(market.id)
    const view = crossVenueView(market, elsewhere)
    const change = visibleChange(market)
    const [first, second] = market.sides
    const outcomes: FeaturedOutcome[] = [
      {
        key: `${market.id}:0`,
        label: first?.label ?? 'Yes',
        marketId: market.id,
        mirrored: false,
        ask: view.best?.ask ?? null,
        ...askSource(view, view.best?.venue ?? null, market, elsewhere),
        gap: view.gap,
        unreliable: isPriceUnreliable(market),
        change,
        charted: true,
      },
    ]
    if (second !== undefined) {
      const noAsk = bestNoAsk(view)
      outcomes.push({
        key: `${market.id}:1`,
        label: second.label,
        marketId: market.id,
        mirrored: true,
        ask: noAsk?.ask ?? null,
        ...askSource(view, noAsk?.venue ?? null, market, elsewhere),
        // The gap compares Yes asks; the side-0 row carries it.
        gap: null,
        unreliable: isPriceUnreliable(market),
        // 0 - x, not -x: an unchanged price must not read as "−0.0".
        change: change === null ? null : 0 - change,
        charted: !isYesNo(market),
      })
    }
    return { outcomes, hidden: 0 }
  }

  // Usable prices first, then by price: an outcome with no usable book
  // has no ask to show, so it never leads.
  const byPrice = [...entry.named].sort(
    (a, b) =>
      Number(isPriceUnreliable(a)) - Number(isPriceUnreliable(b)) || (b.sides[0]?.price ?? -1) - (a.sides[0]?.price ?? -1),
  )
  const shown = byPrice.slice(0, MAX_SERIES)
  return {
    outcomes: shown.map((market) => {
      const elsewhere = elsewhereByMarket.get(market.id)
      const view = crossVenueView(market, elsewhere)
      return {
        key: market.id,
        label: market.parent?.outcomeLabel ?? market.question,
        marketId: market.id,
        mirrored: false,
        ask: view.best?.ask ?? null,
        ...askSource(view, view.best?.venue ?? null, market, elsewhere),
        gap: view.gap,
        unreliable: isPriceUnreliable(market),
        change: visibleChange(market),
        charted: true,
      }
    }),
    hidden: entry.totalNamed - shown.length,
  }
}

// The largest price gap among the outcomes shown (cards and the featured
// panel flag it); null when none is quoted on two venues.
export function largestGap(outcomes: FeaturedOutcome[]): number | null {
  const gaps = outcomes.map((outcome) => outcome.gap).filter((gap): gap is number => gap !== null)
  return gaps.length > 0 ? Math.max(...gaps) : null
}

// What one contract returns per dollar if the outcome wins, before
// fees: 1 ÷ the ask. Null with no ask (or a 0 ask, which is no ask).
export function payoutMultiple(ask: number | null): number | null {
  return ask === null || ask <= 0 ? null : 1 / ask
}

// 1.6543 -> "1.65×", 12.3 -> "12.3×", 250 -> "250×".
export function formatMultiple(multiple: number): string {
  const digits = multiple >= 100 ? 0 : multiple >= 10 ? 1 : 2
  return `${multiple.toFixed(digits)}×`
}

export function entryTitle(entry: ListEntry): string {
  return entry.kind === 'question' ? entry.title : entry.market.question
}

// Summed 24h volume of the entry's named outcomes, as the table shows it.
export function entryVolume(entry: ListEntry): number | null {
  const members = entry.kind === 'question' ? entry.named : [entry.market]
  const volumes = members.map((market) => market.volume24h).filter((volume): volume is number => volume !== null)
  return volumes.length > 0 ? volumes.reduce((total, volume) => total + volume, 0) : null
}
