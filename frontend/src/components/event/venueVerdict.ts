import { allInCost, cheapestCost, VENUE_FULL } from '../../features/markets/crossVenue'
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import { formatAsk } from '../market/askFormat'
import { comparableRows, isHighSlippage } from './venueRows'

// Compare venues' answer, set as the page's headline (critique E-F5,
// owner's priority after M4): the venue to buy on and its break-even
// in large type, then one sentence on why. Pure, tested in
// venueVerdict.test.ts.
export interface VerdictLead {
  venue: ExecutionVenue
  // "Cheapest for 500 Yes"; "Only venue quoting 500 Yes" for a lone
  // Hyperliquid; "Fills all 500 Yes" for the one venue that fills when
  // Hyperliquid's book is unreliable.
  label: string
  breakEven: number
  // The table's cheapest row (Signal Blue): false for a lone venue.
  cheapest: boolean
}

export interface Verdict {
  lead: VerdictLead | null
  sentence: string
  // Hyperliquid's book has no reliable price: the sentence is a warning.
  warn: boolean
  // No other venue is linked: offer "Link a venue" (M5).
  invite?: boolean
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// "Filling 500 Yes walks the book from 7.69¢ to a 9.66¢ average." when
// the row's slippage is high (M3d, E-F4); "" otherwise.
function walkClause(cost: VenueCost | null, amount: string): string {
  if (cost === null || !isHighSlippage(cost) || cost.bestAsk === null || cost.averagePrice === null) return ''
  const where = cost.venue === 'hyperliquid' ? 'the book' : `${VENUE_FULL[cost.venue]}'s book`
  return `Filling ${amount} walks ${where} from ${formatAsk(cost.bestAsk)} to a ${formatAsk(cost.averagePrice)} average.`
}

// Rows that fill the whole size with a break-even, cheapest first.
function completeRows(venues: VenueCost[]): VenueCost[] {
  return venues
    .filter((cost) => cost.error === null && cost.unfilled === 0 && allInCost(cost) !== null)
    .sort((a, b) => (allInCost(a) ?? Infinity) - (allInCost(b) ?? Infinity))
}

function join(...parts: string[]): string {
  return parts.filter((part) => part !== '').join(' ')
}

export function venueVerdict(venues: VenueCost[], size: number, sideLabel: string, hlUnreliable: boolean): Verdict {
  const amount = `${contracts(size)} ${sideLabel}`
  const hl = venues.find((cost) => cost.venue === 'hyperliquid') ?? null

  // A Hyperliquid book with no reliable price is named, with what a fill
  // would actually average, and left out of the comparison (E-F4).
  if (hlUnreliable) {
    const hlAllIn = hl !== null && hl.error === null ? allInCost(hl) : null
    const warning =
      hl !== null && hl.averagePrice !== null && hlAllIn !== null
        ? `Hyperliquid's book has no reliable price: filling ${amount} there would average ${formatAsk(hl.averagePrice)} and break even at ${formatAsk(hlAllIn)}.`
        : "Hyperliquid's book has no reliable price."
    const others = comparableRows(venues, true)
    if (others.length === 0) {
      return { lead: null, sentence: `${warning} Link it to Polymarket or Kalshi to compare costs.`, warn: true, invite: true }
    }
    const best = completeRows(others)[0] ?? null
    const bestAllIn = best === null ? null : allInCost(best)
    if (best === null || bestAllIn === null) {
      return { lead: null, sentence: `${warning} No other venue can fill all ${amount} right now.`, warn: true }
    }
    const cheapest = cheapestCost(others) !== null
    return {
      lead: { venue: best.venue, label: cheapest ? `Cheapest for ${amount}` : `Fills all ${amount}`, breakEven: bestAllIn, cheapest },
      sentence: join(warning, walkClause(best, amount)),
      warn: true,
    }
  }

  if (venues.length === 1) {
    const hlAllIn = hl !== null && hl.error === null && hl.unfilled === 0 ? allInCost(hl) : null
    return {
      lead: hl === null || hlAllIn === null ? null : { venue: 'hyperliquid', label: `Only venue quoting ${amount}`, breakEven: hlAllIn, cheapest: false },
      // The lead already says Hyperliquid is alone; without one, the
      // sentence says it.
      sentence: join(
        hlAllIn === null ? 'Only Hyperliquid quotes this market so far.' : '',
        walkClause(hl, amount),
        'Link it to Polymarket or Kalshi to compare costs.',
      ),
      warn: false,
      invite: true,
    }
  }

  const cheapest = cheapestCost(venues)
  const best = cheapest === null ? null : allInCost(cheapest)
  if (cheapest === null || best === null) {
    return {
      lead: null,
      sentence: `No two venues can fill all ${amount} right now, so there is no like-for-like winner. Partial fills are shown below.`,
      warn: false,
    }
  }
  const lead: VerdictLead = { venue: cheapest.venue, label: `Cheapest for ${amount}`, breakEven: best, cheapest: true }
  const saving = (other: VenueCost, name: string) => {
    const cost = allInCost(other)
    return cost === null ? '' : `${formatAsk(cost - best)} less than ${name} per contract.`
  }

  if (cheapest.venue === 'hyperliquid') {
    const next = completeRows(venues).find((cost) => cost.venue !== 'hyperliquid') ?? null
    return {
      lead,
      sentence: join(next === null ? '' : saving(next, `${VENUE_FULL[next.venue]}, the next cheapest`), walkClause(cheapest, amount)),
      warn: false,
    }
  }

  const hlComplete = hl !== null && hl.error === null && hl.unfilled === 0 ? hl : null
  // The trap the table exists to show: the lowest ask is not always the
  // cheapest fill once depth and fees are counted.
  const quoted = venues.filter((cost) => cost.error === null && cost.bestAsk !== null)
  const lowestAsk = quoted.reduce<VenueCost | null>(
    (low, cost) => (low === null || (cost.bestAsk ?? Infinity) < (low.bestAsk ?? Infinity) ? cost : low),
    null,
  )
  const trap =
    lowestAsk !== null && lowestAsk.venue !== cheapest.venue
      ? `${VENUE_FULL[lowestAsk.venue]} shows the lowest ask, but fees and depth erase it at this size.`
      : ''
  return {
    lead,
    sentence: join(hlComplete === null ? '' : saving(hlComplete, 'Hyperliquid'), walkClause(cheapest, amount), trap),
    warn: false,
  }
}
