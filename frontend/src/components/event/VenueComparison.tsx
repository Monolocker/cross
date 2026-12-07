import { TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { useExecution } from '../../api/queries'
import { allInCost, cheapestCost, VENUE_FULL } from '../../features/markets/crossVenue'
import { isPriceUnreliable } from '../../features/markets/pricing'
import { useNow } from '../../hooks/useNow'
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { formatMoney, formatTime } from '../../utils/format'
import { clockTime } from '../market/clock'
import LinkTypeBadge from '../market/LinkTypeBadge'
import VenueBadge from '../market/VenueBadge'
import { firstSentence } from './eventText'
import { comparableRows, isHighSlippage, isOldBook, isUnavailableRow, perContract } from './venueRows'
import { focusTicket, TICKET_ID } from '../ticket/focusTicket'

const QUICK_SIZES = [100, 500, 1000, 5000]
const COLUMNS = 11

// Costs differ by fractions of a cent, so two decimals: 38.81¢ vs 39.34¢
// is the whole story here.
function cents(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(2)}¢`
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// " Filling 500 Yes walks the book from 7.69¢ to a 9.66¢ average." when
// the winning row's slippage is high (M3d, E-F4); empty otherwise.
function walkClause(cost: VenueCost | null, amount: string): string {
  if (cost === null || !isHighSlippage(cost) || cost.bestAsk === null || cost.averagePrice === null) return ''
  const where = cost.venue === 'hyperliquid' ? 'the book' : `${VENUE_FULL[cost.venue]}'s book`
  return ` Filling ${amount} walks ${where} from ${cents(cost.bestAsk)} to a ${cents(cost.averagePrice)} average.`
}

// One sentence on what the table says, so nobody has to read every
// column to find the answer.
function verdict(venues: VenueCost[], size: number, sideLabel: string, hlUnreliable: boolean): string {
  const amount = `${contracts(size)} ${sideLabel}`
  // A Hyperliquid book with no reliable price is named, with what a fill
  // would actually average, and left out of the comparison (E-F4).
  if (hlUnreliable) {
    const hl = venues.find((cost) => cost.venue === 'hyperliquid') ?? null
    const hlAllIn = hl !== null && hl.error === null ? allInCost(hl) : null
    const warning =
      hl !== null && hl.averagePrice !== null && hlAllIn !== null
        ? `Hyperliquid's book has no reliable price: filling ${amount} there would average ${cents(hl.averagePrice)} and break even at ${cents(hlAllIn)}.`
        : "Hyperliquid's book has no reliable price."
    const others = comparableRows(venues, true)
    if (others.length === 0) {
      return `${warning} Link it to Polymarket or Kalshi under Venue links to compare costs.`
    }
    const best = cheapestCost(others)
    const bestAllIn = best === null ? null : allInCost(best)
    return best === null || bestAllIn === null
      ? `${warning} No other venue can fill all ${amount} right now.`
      : `${warning} ${VENUE_FULL[best.venue]} fills it, breaking even at ${cents(bestAllIn)}.`
  }

  const hl = venues.find((cost) => cost.venue === 'hyperliquid') ?? null
  const cheapest = cheapestCost(venues)

  if (venues.length === 1) {
    return `Only Hyperliquid quotes this market so far.${walkClause(hl, amount)} Link it to Polymarket or Kalshi under Venue links to compare costs.`
  }
  if (cheapest === null) {
    return `No two venues can fill all ${amount} right now, so there is no like-for-like winner. Partial fills are shown below.`
  }
  const best = allInCost(cheapest)
  if (cheapest.venue === 'hyperliquid' || best === null) {
    return `Hyperliquid is cheapest for ${amount}, breaking even at ${cents(best)}.${walkClause(cheapest, amount)}`
  }

  let sentence = `${VENUE_FULL[cheapest.venue]} is cheapest for ${amount}, breaking even at ${cents(best)}`
  const hlCost = hl !== null && hl.error === null && hl.unfilled === 0 ? allInCost(hl) : null
  if (hlCost !== null) {
    sentence += `, ${cents(hlCost - best)} per contract (${formatMoney((hlCost - best) * size)}) less than Hyperliquid`
  }
  sentence += '.'
  sentence += walkClause(cheapest, amount)

  // The trap the table exists to show: the lowest ask is not always the
  // cheapest fill once depth and fees are counted.
  const quoted = venues.filter((cost) => cost.error === null && cost.bestAsk !== null)
  const lowestAsk = quoted.reduce<VenueCost | null>(
    (low, cost) => (low === null || (cost.bestAsk ?? Infinity) < (low.bestAsk ?? Infinity) ? cost : low),
    null,
  )
  if (lowestAsk !== null && lowestAsk.venue !== cheapest.venue) {
    sentence += ` ${VENUE_FULL[lowestAsk.venue]} shows the lowest ask, but fees and depth erase it at this size.`
  }
  return sentence
}

interface VenueRowProps {
  cost: VenueCost
  size: number
  note: string
  isCheapest: boolean
  // Hyperliquid's book has no reliable price (isPriceUnreliable).
  unreliable: boolean
  now: number
}

interface VenueNameProps {
  cost: VenueCost
  note: string
  isCheapest: boolean
  unreliable: boolean
  now: number
}

function VenueName({ cost, note, isCheapest, unreliable, now }: VenueNameProps) {
  const lead = firstSentence(note)
  // When the book this row walked was read (E-F2): UTC, then local; amber
  // past a minute, since the estimate may no longer hold.
  const time = clockTime(cost.bookTime)
  const old = isOldBook(cost.bookTime, now)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center gap-2">
        <VenueBadge venue={cost.venue} />
        <span className="font-medium text-fg">{VENUE_FULL[cost.venue]}</span>
        {isCheapest && <Badge variant="selected">Cheapest</Badge>}
        {cost.warnings.length > 0 && (
          <Tooltip content={cost.warnings.join(' ')}>
            <span tabIndex={0} className="inline-flex rounded-control text-warn outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Warnings: {cost.warnings.join('; ')}</span>
            </span>
          </Tooltip>
        )}
      </div>
      {unreliable && (
        <p className="flex items-center gap-1 text-sm text-warn-text">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          No reliable price: left out of the comparison
        </p>
      )}
      {time !== null && (
        <p className={cn('text-sm', old ? 'text-warn-text' : 'text-fg-3')}>
          Book <span className="font-mono whitespace-nowrap tabular-nums">{time.utc}</span>{' '}
          <span className="font-mono whitespace-nowrap tabular-nums">({time.local})</span>
          {old && ' · over a minute old'}
        </p>
      )}
      {/* The note's first sentence stays visible; the rest is on the
          Comparable badge. */}
      {lead !== '' && <p className="max-w-[44ch] text-sm text-fg-3">{lead}</p>}
    </div>
  )
}

function VenueRow({ cost, size, note, isCheapest, unreliable, now }: VenueRowProps) {
  if (cost.error !== null) {
    return (
      <TableRow>
        <TableCell>
          <VenueName cost={cost} note={note} isCheapest={false} unreliable={unreliable} now={now} />
        </TableCell>
        {/* A venue that does not price this side is muted; a request
            that failed reads as an error. */}
        <TableCell colSpan={COLUMNS - 1} className={cn('text-sm', isUnavailableRow(cost) ? 'text-fg-3' : 'text-down-text')}>
          {cost.error}
        </TableCell>
      </TableRow>
    )
  }

  // allInCost is the backend's break-even (critique E-F3, owner's call:
  // the column is named for what it is): (avg fill + fee now) ÷ (1 − fee
  // if it wins), per $1 contract.
  const breakEven = allInCost(cost)
  const highSlippage = isHighSlippage(cost)
  // Fees per contract, in the prices' unit; the dollar totals for the
  // whole fill and the venue's fee rule are in the tooltip.
  const feeNow = perContract(cost.feeNow, cost.filled)
  const feeIfWins = perContract(cost.feeIfWins, cost.filled)
  const feeTitle = (total: number, when: string) => `${formatMoney(total)} ${when} on ${contracts(cost.filled)} · ${cost.feeBasis}`

  return (
    <TableRow
      className={cn(
        'hover:bg-row-hover',
        // Cheapest: a Signal Blue outline and the badge, no fill (DESIGN.md).
        isCheapest && 'outline-1 -outline-offset-1 outline-primary',
      )}
    >
      <TableCell className="py-2">
        <VenueName cost={cost} note={note} isCheapest={isCheapest} unreliable={unreliable} now={now} />
      </TableCell>
      <TableCell>
        <LinkTypeBadge matchLevel={cost.matchLevel} note={note} />
      </TableCell>
      <TableCell numeric>{cents(cost.bestAsk)}</TableCell>
      <TableCell numeric>{cents(cost.averagePrice)}</TableCell>
      {/* Amber when the fill walks far from the top of book (M3d, E-F4). */}
      <TableCell
        numeric
        className={highSlippage ? 'text-warn-text' : 'text-fg-3'}
        title={highSlippage ? 'At least 1¢, or 10% of the best ask, above the top of book' : undefined}
      >
        {cost.slippage === null ? '—' : `+${cents(cost.slippage)}`}
      </TableCell>
      <TableCell numeric className="text-fg-3" title={feeTitle(cost.feeNow, 'paid now')}>
        {cents(feeNow)}
      </TableCell>
      <TableCell numeric className="text-fg-3" title={feeTitle(cost.feeIfWins, 'taken at settlement if it wins')}>
        {cents(feeIfWins)}
      </TableCell>
      <TableCell
        numeric
        className={cn(unreliable ? 'text-fg-3' : 'font-semibold', isCheapest ? 'text-primary-text' : !unreliable && 'text-fg')}
        title="The price per $1 contract at which this fill pays back, every fee counted"
      >
        {cents(breakEven)}
      </TableCell>
      <TableCell numeric>{cost.costPerContract === null ? '—' : formatMoney(cost.costPerContract * cost.filled)}</TableCell>
      <TableCell numeric className={cost.unfilled > 0 ? 'text-warn-text' : undefined}>
        {cost.unfilled > 0 ? `${contracts(cost.filled)} of ${contracts(size)}` : contracts(cost.filled)}
      </TableCell>
      <TableCell className="text-right">
        {cost.venue === 'hyperliquid' ? (
          // Moves focus into the ticket (E-F28); secondary on a book with
          // no reliable price, which is not the row to act on (E-F9).
          <Button asChild variant={unreliable ? 'secondary' : 'primary'} size="sm">
            <a href={`#${TICKET_ID}`} onClick={focusTicket}>
              Ticket
            </a>
          </Button>
        ) : (
          <span className="text-sm whitespace-nowrap text-fg-4">In-app soon</span>
        )}
      </TableCell>
    </TableRow>
  )
}

interface VenueComparisonProps {
  market: OutcomeMarket
  sizeText: string
  onSizeText: (text: string) => void
  size: number | null
  execution: ReturnType<typeof useExecution>
  // Each confirmed link's note, by venue ("" for identical links).
  notes: Map<ExecutionVenue, string>
  // The side being priced, as the ticket has it (M3b): 0 Yes, 1 No.
  side: 0 | 1
}

const HEADS: { label: string; numeric: boolean }[] = [
  { label: 'Venue', numeric: false },
  { label: 'Match', numeric: false },
  { label: 'Best ask', numeric: true },
  { label: 'Avg fill', numeric: true },
  { label: 'Slippage', numeric: true },
  { label: 'Fee now', numeric: true },
  { label: 'Fee if wins', numeric: true },
  { label: 'Break-even', numeric: true },
  { label: 'Cost now', numeric: true },
  { label: 'Filled', numeric: true },
]

// "Compare venues" (redesign of 22.4's "Cost to buy"): what buying the
// chosen size costs on Hyperliquid and every confirmed link, all fees
// included, with the cheapest complete fill outlined.
function VenueComparison({ market, sizeText, onSizeText, size, execution, notes, side }: VenueComparisonProps) {
  const sideLabel = market.sides[side]?.label ?? (side === 0 ? 'Yes' : 'No')
  const hlUnreliable = isPriceUnreliable(market)
  const now = useNow(15_000)

  let summary: string | null = null
  let body
  if (size === null) {
    body = (
      <div className="p-4">
        <Callout variant="info">Enter a number of contracts between 1 and 1,000,000.</Callout>
      </div>
    )
  } else if (execution.isPending) {
    body = (
      <div role="status" className="flex flex-col gap-2 p-4">
        <span className="sr-only">Walking the order books…</span>
        <Skeleton className="h-9 w-full" />
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    )
  } else if (execution.isError) {
    body = (
      <div className="p-4">
        <Callout variant="error" role="alert">
          Could not estimate costs: {execution.error.message}
        </Callout>
      </div>
    )
  } else {
    const estimate = execution.data
    const cheapest = cheapestCost(comparableRows(estimate.venues, hlUnreliable))
    summary = verdict(estimate.venues, estimate.size, sideLabel, hlUnreliable)
    body = (
      <div className={cn('transition-opacity duration-100', execution.isPlaceholderData && 'opacity-80')}>
        <Table>
          <TableHeader>
            <TableRow>
              {HEADS.map((head) => (
                <TableHead key={head.label} numeric={head.numeric}>
                  {head.label}
                </TableHead>
              ))}
              <TableHead>
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estimate.venues.map((cost) => (
              <VenueRow
                key={`${cost.venue}-${cost.externalId ?? ''}`}
                cost={cost}
                size={estimate.size}
                note={notes.get(cost.venue) ?? ''}
                isCheapest={cheapest !== null && cost.venue === cheapest.venue}
                unreliable={hlUnreliable && cost.venue === 'hyperliquid'}
                now={now}
              />
            ))}
          </TableBody>
        </Table>
        {/* How the columns add up (critique E-F3). */}
        <p className="border-t border-line-soft px-4 py-2 text-sm text-fg-3">
          Per $1 contract: break-even = (avg fill + fee now) ÷ (1 − fee if wins). Cost now = (avg fill + fee now) × filled; a fee if
          it wins is taken from the payout at settlement.
        </p>
      </div>
    )
  }

  const settlesAt = execution.data?.settlesAt ?? null
  const preset = QUICK_SIZES.find((quick) => sizeText === String(quick))

  return (
    <Panel aria-labelledby="compare-heading" className="overflow-clip">
      <PanelHeader className="flex-wrap">
        <div className="min-w-0">
          <PanelTitle id="compare-heading">Compare venues</PanelTitle>
          <p className="text-sm text-fg-3">What buying {sideLabel} costs at current books, every fee included</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={side === 0 ? 'up' : 'down'}>Buy {sideLabel}</Badge>
          <SegmentedControl
            aria-label="Quick sizes"
            value={preset === undefined ? '' : String(preset)}
            options={QUICK_SIZES.map((quick) => ({ value: String(quick), label: quick.toLocaleString('en-US') }))}
            onValueChange={onSizeText}
          />
          <label className="flex items-center gap-2 text-sm text-fg-3">
            Contracts
            <Input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={sizeText}
              onChange={(event) => onSizeText(event.target.value)}
              className="w-24 text-right font-mono tabular-nums"
            />
          </label>
        </div>
      </PanelHeader>

      {summary !== null && (
        <div className="px-4 pt-4">
          <Callout variant={hlUnreliable ? 'warn' : 'info'} role="status">
            {summary}
          </Callout>
        </div>
      )}

      <div className={summary !== null ? 'pt-2' : undefined}>{body}</div>

      <p className="border-t border-line px-4 py-3 text-sm text-fg-3">
        {execution.data?.assumptions.join(' ') ?? `Buying the ${sideLabel} side by crossing each book now, at base fee rates.`}
        {settlesAt !== null && ` Capital is held until settlement: ${formatTime(settlesAt)?.utc}.`} Polymarket and Kalshi orders
        are placed on their own sites for now.
      </p>
    </Panel>
  )
}

export default VenueComparison
