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
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { formatMoney, formatTime } from '../../utils/format'
import LinkTypeBadge from '../market/LinkTypeBadge'
import VenueBadge from '../market/VenueBadge'
import { firstSentence } from './eventText'
import { isUnavailableRow } from './venueRows'

const QUICK_SIZES = [100, 500, 1000, 5000]
const COLUMNS = 10

// Costs differ by fractions of a cent, so two decimals: 38.81¢ vs 39.34¢
// is the whole story here.
function cents(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(2)}¢`
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// One sentence on what the table says, so nobody has to read every
// column to find the answer.
function verdict(venues: VenueCost[], size: number, sideLabel: string): string {
  const hl = venues.find((cost) => cost.venue === 'hyperliquid') ?? null
  const cheapest = cheapestCost(venues)
  const amount = `${contracts(size)} ${sideLabel}`

  if (venues.length === 1) {
    return 'Only Hyperliquid quotes this market so far. Link it to Polymarket or Kalshi under Venue links to compare costs.'
  }
  if (cheapest === null) {
    return `No two venues can fill all ${amount} right now, so there is no like-for-like winner. Partial fills are shown below.`
  }
  const best = allInCost(cheapest)
  if (cheapest.venue === 'hyperliquid' || best === null) {
    return `Hyperliquid is cheapest for ${amount} at ${cents(best)} all-in.`
  }

  let sentence = `${VENUE_FULL[cheapest.venue]} is cheapest for ${amount} at ${cents(best)} all-in`
  const hlCost = hl !== null && hl.error === null && hl.unfilled === 0 ? allInCost(hl) : null
  if (hlCost !== null) {
    sentence += `, ${cents(hlCost - best)} per contract (${formatMoney((hlCost - best) * size)}) less than Hyperliquid`
  }
  sentence += '.'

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
}

function VenueName({ cost, note, isCheapest }: { cost: VenueCost; note: string; isCheapest: boolean }) {
  const lead = firstSentence(note)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center gap-2">
        <VenueBadge venue={cost.venue} />
        <span className="font-medium text-fg">{VENUE_FULL[cost.venue]}</span>
        {isCheapest && <Badge variant="selected">Cheapest</Badge>}
        {cost.warnings.length > 0 && (
          <Tooltip content={cost.warnings.join(' ')}>
            <span tabIndex={0} className="inline-flex rounded-control text-warn outline-none focus-visible:outline-2 focus-visible:outline-primary">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Warnings: {cost.warnings.join('; ')}</span>
            </span>
          </Tooltip>
        )}
      </div>
      {/* The note's first sentence stays visible; the rest is on the
          Comparable badge. */}
      {lead !== '' && <p className="max-w-[44ch] text-sm text-fg-3">{lead}</p>}
    </div>
  )
}

function VenueRow({ cost, size, note, isCheapest }: VenueRowProps) {
  if (cost.error !== null) {
    return (
      <TableRow>
        <TableCell>
          <VenueName cost={cost} note={note} isCheapest={false} />
        </TableCell>
        {/* A venue that does not price this side is muted; a request
            that failed reads as an error. */}
        <TableCell colSpan={COLUMNS - 1} className={cn('text-sm', isUnavailableRow(cost) ? 'text-fg-3' : 'text-down-text')}>
          {cost.error}
        </TableCell>
      </TableRow>
    )
  }

  const allIn = allInCost(cost)
  const fees = cost.feeNow + cost.feeIfWins
  const feeTitle = [
    cost.feeBasis,
    cost.feeIfWins > 0 ? `${formatMoney(cost.feeNow)} now, ${formatMoney(cost.feeIfWins)} if it wins` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <TableRow
      className={cn(
        'hover:bg-row-hover',
        // Cheapest: a Signal Blue outline and the badge, no fill (DESIGN.md).
        isCheapest && 'outline-1 -outline-offset-1 outline-primary',
      )}
    >
      <TableCell className="py-2">
        <VenueName cost={cost} note={note} isCheapest={isCheapest} />
      </TableCell>
      <TableCell>
        <LinkTypeBadge matchLevel={cost.matchLevel} note={note} />
      </TableCell>
      <TableCell numeric>{cents(cost.bestAsk)}</TableCell>
      <TableCell numeric>{cents(cost.averagePrice)}</TableCell>
      <TableCell numeric className="text-fg-3">
        {cost.slippage === null ? '—' : `+${cents(cost.slippage)}`}
      </TableCell>
      <TableCell numeric className="text-fg-3" title={feeTitle}>
        {formatMoney(fees)}
      </TableCell>
      <TableCell numeric className={cn('font-semibold', isCheapest ? 'text-primary-text' : 'text-fg')} title="Break-even price per $1 contract after every fee">
        {cents(allIn)}
      </TableCell>
      <TableCell numeric>{cost.costPerContract === null ? '—' : formatMoney(cost.costPerContract * cost.filled)}</TableCell>
      <TableCell numeric className={cost.unfilled > 0 ? 'text-warn-text' : undefined}>
        {cost.unfilled > 0 ? `${contracts(cost.filled)} of ${contracts(size)}` : contracts(cost.filled)}
      </TableCell>
      <TableCell className="text-right">
        {cost.venue === 'hyperliquid' ? (
          <Button asChild variant="primary" size="sm">
            <a href="#trade-panel">Ticket</a>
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
  { label: 'Fees', numeric: true },
  { label: 'All-in', numeric: true },
  { label: 'Cost now', numeric: true },
  { label: 'Filled', numeric: true },
]

// "Compare venues" (redesign of 22.4's "Cost to buy"): what buying the
// chosen size costs on Hyperliquid and every confirmed link, all fees
// included, with the cheapest complete fill outlined.
function VenueComparison({ market, sizeText, onSizeText, size, execution, notes, side }: VenueComparisonProps) {
  const sideLabel = market.sides[side]?.label ?? (side === 0 ? 'Yes' : 'No')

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
    const cheapest = cheapestCost(estimate.venues)
    summary = verdict(estimate.venues, estimate.size, sideLabel)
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
              />
            ))}
          </TableBody>
        </Table>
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
          <p className="text-sm text-fg-3">All-in cost to buy {sideLabel} at current books, every fee included</p>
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
          <Callout variant="info" role="status">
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
