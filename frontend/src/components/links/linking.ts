import type { OutcomeMarket, OutcomeMarketDetail } from '../../types/market'
import type { LinkReview, MatchLevel, VenueLink, VenueQuote } from '../../types/venue'
import { outcomeLabel } from '../event/outcomes'

// Pure helpers for venue links and the linking tools (M5). Tested in
// linking.test.ts.

// The two linking tools: suggestions for football matches, and pasting
// a market by hand for everything else.
export type LinkTool = 'suggestions' | 'manual'

// Suggestions cover Hyperliquid's football match questions only (22.2,
// decision 3): "Competition: Team A v Team B". Every other market is
// linked by hand (22.5).
export function canSuggest(market: OutcomeMarket): boolean {
  return market.parent !== null && market.category === 'sports' && (market.parent.title ?? '').includes(' v ')
}

// The tool a "link a venue" button opens: suggestions where they exist.
export function defaultTool(market: OutcomeMarket): LinkTool {
  return canSuggest(market) ? 'suggestions' : 'manual'
}

// This market's resolution rules as one text, for the side-by-side
// comparison in the linking sheet: its own rules, then the question's.
// Null while the detail loads or when it has none.
export function ourRules(detail: OutcomeMarketDetail | null): string | null {
  if (detail === null) return null
  const parts = [detail.rules, detail.questionGroup?.rules ?? null].filter(
    (part): part is string => part !== null && part.trim() !== '',
  )
  return parts.length === 0 ? null : parts.join('\n\n')
}

// Who listed a lookalike market (critique E-F38): a deployer's dex code
// alone ("xyz") reads as noise, so it is named as a deployer.
export function lookalikeSource(venue: string): string {
  return venue === '' ? 'Hyperliquid' : `Deployer ${venue}`
}

// A venue market that no longer trades (critique F3): its own status
// word, as the venue sends it. Unknown words count as open, so nothing
// is flagged on a guess.
const CLOSED_STATUSES = new Set(['closed', 'settled', 'finalized', 'resolved', 'determined'])

export function isClosedQuote(quote: Pick<VenueQuote, 'status'>): boolean {
  return CLOSED_STATUSES.has(quote.status.trim().toLowerCase())
}

// Lookup results with the markets still trading first, otherwise in the
// order the venue sent them.
export function byOpenFirst<T extends Pick<VenueQuote, 'status'>>(quotes: T[]): T[] {
  return [...quotes.filter((quote) => !isClosedQuote(quote)), ...quotes.filter(isClosedQuote)]
}

// "Open on …" goes only to the venue's own site over https (audit
// M5-9): the backend builds these, but a link that leaves Cross is
// checked where it's rendered too.
const VENUE_HOSTS = new Set(['polymarket.com', 'www.polymarket.com', 'kalshi.com', 'www.kalshi.com'])

export function safeVenueUrl(url: string | null | undefined): string | null {
  if (url == null) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && VENUE_HOSTS.has(parsed.hostname) ? parsed.href : null
  } catch {
    return null
  }
}

// Which Hyperliquid side a link compares with which side of the venue's
// market (critique F1). The backend prices our first side against the
// venue market's first outcome (its Yes) and our second against the
// other one, or the other way round on a flipped link (main.py,
// polymarket_execution and kalshi_execution); either way the quote's
// `sideLabel` names the outcome paired with our first side. A question's outcome reads "Yes on Buffalo Bills";
// a two-sided market uses its own side names ("ATL", "DET").
export interface HyperliquidSides {
  first: string
  second: string
}

export function hyperliquidSides(market: Pick<OutcomeMarket, 'sides' | 'parent' | 'question'>): HyperliquidSides {
  const [a, b] = market.sides
  const yesNo = a === undefined || b === undefined || a.label.trim().toLowerCase() === 'yes'
  if (market.parent !== null) return { first: `Yes on ${outcomeLabel(market as OutcomeMarket)}`, second: 'No' }
  if (yesNo) return { first: 'Yes', second: 'No' }
  return { first: a.label, second: b.label }
}

// When a linked market closes far from when this one is decided
// (critique F2): one game linked to a season-long market, or a market
// closing two years after ours resolves. The check is on close times
// only; the rules still decide whether a link is right.
//   - before-event: it closes more than a day before our event;
//   - after-event: more than 30 days after our event;
//   - after-deadline: more than 14 days after our resolve-by (used when
//     there is no event time, or the event check passed).
const DAY_MS = 86_400_000
export const CLOSE_GAP_DAYS = { beforeEvent: 1, afterEvent: 30, afterDeadline: 14 }

export interface CloseGap {
  relation: 'before-event' | 'after-event' | 'after-deadline'
  days: number
  // Our time it was measured against (eventAt or resolvesBy).
  against: string
}

function parse(at: string | null): number | null {
  if (at === null) return null
  const ms = Date.parse(at)
  return Number.isNaN(ms) ? null : ms
}

export function closeGap(ours: Pick<OutcomeMarket, 'eventAt' | 'resolvesBy'>, closesAt: string | null): CloseGap | null {
  const close = parse(closesAt)
  if (close === null) return null
  const event = parse(ours.eventAt)
  const deadline = parse(ours.resolvesBy)
  const days = (ms: number) => Math.max(1, Math.round(ms / DAY_MS))
  if (event !== null && ours.eventAt !== null) {
    if (close < event - CLOSE_GAP_DAYS.beforeEvent * DAY_MS) return { relation: 'before-event', days: days(event - close), against: ours.eventAt }
    if (close > event + CLOSE_GAP_DAYS.afterEvent * DAY_MS) return { relation: 'after-event', days: days(close - event), against: ours.eventAt }
  }
  if (deadline !== null && ours.resolvesBy !== null && close > deadline + CLOSE_GAP_DAYS.afterDeadline * DAY_MS) {
    return { relation: 'after-deadline', days: days(close - deadline), against: ours.resolvesBy }
  }
  return null
}

// "Closes 115 days after this market's event": the short line under a
// lookup result or a link.
export function closeGapText(gap: CloseGap): string {
  const span = `${gap.days} ${gap.days === 1 ? 'day' : 'days'}`
  switch (gap.relation) {
    case 'before-event':
      return `Closes ${span} before this market's event`
    case 'after-event':
      return `Closes ${span} after this market's event`
    case 'after-deadline':
      return `Closes ${span} after this market's resolve-by date`
  }
}

// The API requires a note on Comparable links. Keep the person's detail
// on repeat review, but never carry an auto-linker's "unreviewed" claim
// or a description of a different match level into the new judgement.
export function reviewPayload(
  link: Pick<VenueLink, 'source' | 'note' | 'matchLevel'>,
  matchLevel: MatchLevel,
  gap: CloseGap | null,
): LinkReview {
  if (link.source !== 'auto' && matchLevel === link.matchLevel && link.note.trim()) {
    return { matchLevel, note: link.note }
  }
  if (matchLevel === 'identical') return { matchLevel, note: '' }
  const note = gap ? closeGapText(gap) + '.' : 'Payouts match in the normal case but may differ in edge cases.'
  return { matchLevel, note }
}
