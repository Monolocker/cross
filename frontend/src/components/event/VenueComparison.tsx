import { Ellipsis, Search, TriangleAlert } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { HelpTip } from '@/components/ui/help-tip'
import { Input } from '@/components/ui/input'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { allInCost, cheapestCost, VENUE_FULL } from '../../features/markets/crossVenue'
import { isPriceUnreliable } from '../../features/markets/pricing'
import { useNow } from '../../hooks/useNow'
import type { ExecutionEstimate, ExecutionVenue, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry, Venue } from '../../types/venue'
import { formatMoney, formatTime } from '../../utils/format'
import { LOWEST_BREAK_EVEN, lowestBreakEvens } from '../market/breakEven'
import { clockTime } from '../market/clock'
import LinkTypeBadge from '../market/LinkTypeBadge'
import VenueLogo from '../market/VenueLogo'
import { VENUES_HEADING_ID } from './focusVenues'
import { comparableRows, isHighSlippage, isOldBook, isUnavailableRow, perContract } from './venueRows'
import { venueVerdict, type Verdict } from './venueVerdict'
import { focusTicket, TICKET_ID } from '../ticket/focusTicket'
import VenueSiteLink from '../links/VenueSiteLink'
import CloseGapNote from '../links/CloseGapNote'
import { closeGap } from '../links/linking'

const QUICK_SIZES = [100, 500, 1000, 5000]

// How the columns add up (critique E-F3), behind a "?" beside the
// verdict's "break-even per $1 contract" (owner's call after M4: it was a
// footnote under the table).
const FORMULA =
  'Per $1 contract: break-even = (avg fill + fee now) ÷ (1 − fee if wins). Cost now = (avg fill + fee now) × filled; a fee if it wins is taken from the payout at settlement.'
const FORMULA_LABEL = 'How break-even is worked out'
const COLUMNS = 11
const LINKABLE: Venue[] = ['polymarket', 'kalshi']

// Costs differ by fractions of a cent, so two decimals: 38.81¢ vs 39.34¢
// is the whole story here.
function cents(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(2)}¢`
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// What a linked row can do with its link (M5 extension, decision 4a).
interface LinkActions {
  onReview: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  onRemove: (entry: ElsewhereEntry, trigger: HTMLElement) => void
}

interface VenueRowProps extends LinkActions {
  cost: VenueCost
  size: number
  note: string
  // The link behind a Polymarket or Kalshi row; undefined for Hyperliquid
  // (or while the links load).
  entry: ElsewhereEntry | undefined
  market: OutcomeMarket
  // The linked market's page on its venue, when the backend sent one.
  url: string | undefined
  isCheapest: boolean
  lowestDisplayed: boolean
  // Hyperliquid's book has no reliable price (isPriceUnreliable).
  unreliable: boolean
  now: number
}

interface VenueNameProps {
  cost: VenueCost
  entry: ElsewhereEntry | undefined
  isCheapest: boolean
  unreliable: boolean
  now: number
}

// V-F8: three lines at most (name, the venue's market, book time). The
// close-date warning sits in the Match cell as two words and the link's
// note on its Comparable badge.
function VenueName({ cost, entry, isCheapest, unreliable, now }: VenueNameProps) {
  const quote = entry?.quote ?? null
  // When the book this row walked was read (E-F2): UTC, then local; amber
  // past a minute, since the estimate may no longer hold.
  const time = clockTime(cost.bookTime)
  const old = isOldBook(cost.bookTime, now)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {/* Wraps (the Cheapest badge under the name) only when the window
          is too narrow for every column. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-medium text-fg">
          <VenueLogo venue={cost.venue} />
          {VENUE_FULL[cost.venue]}
        </span>
        {isCheapest && <Badge variant="selected">Cheapest</Badge>}
        {cost.warnings.length > 0 && (
          <Tooltip content={cost.warnings.join(' ')}>
            <span
              tabIndex={0}
              className="inline-flex rounded-control text-warn outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary"
            >
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Warnings: {cost.warnings.join('; ')}</span>
            </span>
          </Tooltip>
        )}
      </div>
      {/* Which market on that venue the row prices (it was a fold at the
          bottom of the page before the M5 extension). */}
      {quote !== null && <p className="line-clamp-1 max-w-[44ch] text-sm text-fg-2" title={quote.title}>{quote.title}</p>}
      {unreliable && (
        <p className="flex items-center gap-1 text-sm text-warn-text">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          No reliable price: left out of the comparison
        </p>
      )}
      {time !== null && (
        <p
          className={cn('text-sm', old ? 'text-warn-text' : 'text-fg-3')}
          title={old ? 'Read over a minute ago: the estimate may have moved' : undefined}
        >
          Book <span className="font-mono whitespace-nowrap tabular-nums">{time.utc}</span>{' '}
          <span className="whitespace-nowrap">
            <span className="font-mono tabular-nums">({time.local})</span>
            {old && ' · old'}
          </span>
          {old && (
            <>
              <span className="sr-only">: read over a minute ago</span>
            </>
          )}
        </p>
      )}
    </div>
  )
}

// Review (automatic links only) and Remove, behind one quiet button so
// the row's weight stays on its price and Open action.
function LinkMenu({ entry, onReview, onRemove }: LinkActions & { entry: ElsewhereEntry }) {
  const name = VENUE_FULL[entry.link.venue]
  // Focus comes back here after the dialog or sheet: the menu item that
  // opened it is gone by then.
  const trigger = useRef<HTMLButtonElement>(null)
  const from = (event: Event) => trigger.current ?? (event.currentTarget as HTMLElement)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="ghost" size="icon-sm" aria-label={`More for the ${name} link`}>
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {entry.link.source === 'auto' && (
          <DropdownMenuItem onSelect={(event) => onReview(entry, from(event))}>Review link…</DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={(event) => onRemove(entry, from(event))}>Remove link…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function VenueRow({ cost, size, note, entry, market, url, isCheapest, lowestDisplayed, unreliable, now, onReview, onRemove }: VenueRowProps) {
  const menu = entry !== undefined ? <LinkMenu entry={entry} onReview={onReview} onRemove={onRemove} /> : null
  if (cost.error !== null) {
    return (
      <TableRow>
        <TableCell>
          <VenueName cost={cost} entry={entry} isCheapest={false} unreliable={unreliable} now={now} />
        </TableCell>
        {/* A venue that does not price this side is muted; a request
            that failed reads as an error. */}
        <TableCell colSpan={COLUMNS - 2} className={cn('text-sm', isUnavailableRow(cost) ? 'text-fg-3' : 'text-down-text')}>
          {cost.error}
        </TableCell>
        <TableCell className="text-right">{menu}</TableCell>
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
  const quote = entry?.quote ?? null
  const gap = quote !== null ? closeGap(market, quote.closesAt) : null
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
        <VenueName cost={cost} entry={entry} isCheapest={isCheapest} unreliable={unreliable} now={now} />
      </TableCell>
      {/* The link's status and what can be done with it, side by side. */}
      <TableCell>
        <div className="flex flex-col items-start gap-1">
          <div className="flex items-center gap-1">
            <LinkTypeBadge matchLevel={cost.matchLevel} note={note} source={entry?.link.source} />
            {menu}
          </div>
          {gap !== null && <CloseGapNote gap={gap} variant="short" closesAt={entry?.quote?.closesAt ?? null} />}
        </div>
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
        className={cn(
          lowestDisplayed ? LOWEST_BREAK_EVEN : 'text-base font-medium',
          unreliable && 'text-fg-3',
        )}
        aria-description={lowestDisplayed ? 'Lowest displayed break-even' : undefined}
        title="The price per $1 contract at which this fill pays back, every fee counted"
      >
        {cents(breakEven)}
      </TableCell>
      <TableCell numeric>{cost.costPerContract === null ? '—' : formatMoney(cost.costPerContract * cost.filled)}</TableCell>
      <TableCell numeric className={cost.unfilled > 0 ? 'text-warn-text' : undefined}>
        {cost.unfilled > 0 ? `${contracts(cost.filled)} of ${contracts(size)}` : contracts(cost.filled)}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
        {cost.venue === 'hyperliquid' ? (
          // Moves focus into the ticket (E-F28). Primary only when
          // Hyperliquid is the cheapest fill: on a dearer row (or a book
          // with no reliable price, E-F9) a blue button would pull the eye
          // away from the winner (E-F5).
          <Button asChild variant={isCheapest ? 'primary' : 'secondary'} size="sm">
            <a href={`#${TICKET_ID}`} onClick={focusTicket}>
              Ticket
            </a>
          </Button>
        ) : url !== undefined ? (
          // The venue's own page (M5, decision 3b), weighted like the
          // Ticket: primary only on the cheapest row, whichever venue.
          <VenueSiteLink venue={cost.venue} url={url} variant={isCheapest ? 'primary' : 'secondary'} compact />
        ) : (
          // Linked, but the backend sent no page for it.
          <span className="text-sm whitespace-nowrap text-fg-4">No link</span>
        )}
        </div>
      </TableCell>
    </TableRow>
  )
}

// A venue with no link to this outcome (M5 extension, decision 4a): said
// in its row, with the tool to find one on that venue.
function UnlinkedRow({ venue, onFind }: { venue: Venue; onFind: (venue: Venue) => void }) {
  const name = VENUE_FULL[venue]
  // The note sits under the name and the way to link in the Match column,
  // so both stay in view when a phone scrolls the table sideways.
  return (
    <TableRow>
      <TableCell className="py-2">
        <div className="flex items-center gap-2">
          <VenueLogo venue={venue} />
          <span className="font-medium text-fg-2">{name}</span>
        </div>
        <p className="max-w-[44ch] text-sm text-fg-3">Not linked: no {name} market is compared for this outcome.</p>
      </TableCell>
      {/* Spans the rest of the row, so the button doesn't widen the
          Match column for every other row. */}
      <TableCell colSpan={COLUMNS - 1}>
        <Button variant="secondary" size="sm" onClick={() => onFind(venue)}>
          <Search aria-hidden="true" />
          Find on {name}
        </Button>
      </TableCell>
    </TableRow>
  )
}

// The comparison's answer as the page's headline (critique E-F5): the
// venue and its break-even in Title-size mono, then one sentence on why.
// A hairline separates the headline from the table.
interface VerdictHeroProps {
  verdict: Verdict
  // The lead venue's link was matched automatically (M5 extension, 1a):
  // the answer says so, with the way to review it.
  autoLead: ElsewhereEntry | null
  onReview: (entry: ElsewhereEntry, trigger: HTMLElement) => void
}

function VerdictHero({ verdict, autoLead, onReview }: VerdictHeroProps) {
  const { lead } = verdict
  return (
    <div className="flex flex-col gap-2 border-b border-line px-4 py-4">
      {/* The live region is the answer only, not the button under it. */}
      <div role="status" className="flex flex-col gap-2">
        {lead !== null && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium tracking-[0.04em] text-fg-3">{lead.label}</span>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="flex items-center gap-2 self-center">
                <VenueLogo venue={lead.venue} />
                <span className="text-lg font-semibold text-fg">{VENUE_FULL[lead.venue]}</span>
              </span>
              <span className="font-mono text-xl font-semibold tabular-nums text-primary-text">
                {cents(lead.breakEven)}
              </span>
              <span className="inline-flex items-center gap-1 text-sm text-fg-3">
                break-even per $1 contract
                <HelpTip label={FORMULA_LABEL}>{FORMULA}</HelpTip>
              </span>
            </div>
          </div>
        )}
        {verdict.sentence !== '' && (
          <p className={cn('flex max-w-[80ch] gap-2 text-base', verdict.warn ? 'text-warn-text' : 'text-fg-2')}>
            {verdict.warn && <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
            <span>{verdict.sentence}</span>
          </p>
        )}
      </div>
      {autoLead !== null && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-2">
          <span>
            {VENUE_FULL[autoLead.link.venue]}'s market was matched automatically. No one has compared its rules with this market's yet.
          </span>
          <Button variant="ghost" size="sm" onClick={(event) => onReview(autoLead, event.currentTarget)}>
            Review the link
          </Button>
        </p>
      )}
    </div>
  )
}

interface VenueComparisonProps {
  market: OutcomeMarket
  sizeText: string
  onSizeText: (text: string) => void
  size: number | null
  estimate: ExecutionEstimate | undefined
  estimateError: string | null
  // Each confirmed link's note, by venue ("" for identical links).
  notes: Map<ExecutionVenue, string>
  // The side being priced, as the ticket has it (M3b): 0 Yes, 1 No.
  side: 0 | 1
  // Each linked market's page on its venue (M5, decision 3b).
  urls: Map<ExecutionVenue, string>
  // This outcome's links by venue (M5 extension, decision 4a), and
  // whether that list can be trusted yet.
  entries: Map<Venue, ElsewhereEntry>
  linksLoading: boolean
  linksError: string | null
  onRetryLinks: () => void
  // "Find on …" for a venue with no link, and a link's Review and Remove.
  onFindVenue: (venue: Venue) => void
  onReview: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  onRemove: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  // The status line of the last removal, kept in the panel it happened in.
  removalStatus: ReactNode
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
function VenueComparison({
  market,
  sizeText,
  onSizeText,
  size,
  estimate,
  estimateError,
  notes,
  side,
  urls,
  entries,
  linksLoading,
  linksError,
  onRetryLinks,
  onFindVenue,
  onReview,
  onRemove,
  removalStatus,
}: VenueComparisonProps) {
  const sideLabel = market.sides[side]?.label ?? (side === 0 ? 'Yes' : 'No')
  const hlUnreliable = isPriceUnreliable(market)
  const now = useNow(15_000)

  let verdict: Verdict | null = null
  let body
  if (size === null) {
    body = (
      <div className="p-4">
        <Callout variant="info">Enter a number of contracts between 1 and 1,000,000.</Callout>
      </div>
    )
  } else if (estimateError !== null) {
    body = (
      <div className="p-4">
        <Callout variant="error" role="alert">
          Could not estimate costs: {estimateError}
        </Callout>
      </div>
    )
  } else if (estimate === undefined) {
    body = (
      <div role="status" className="flex flex-col gap-2 p-4">
        <span className="sr-only">Walking the order books…</span>
        <Skeleton className="h-9 w-full" />
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    )
  } else {
    const comparable = comparableRows(estimate.venues, hlUnreliable)
    const cheapest = cheapestCost(comparable)
    const lowest = lowestBreakEvens(comparable, estimate.size)
    verdict = venueVerdict(estimate.venues, estimate.size, sideLabel, hlUnreliable)
    const hasLead = verdict.lead !== null
    const leadVenue = verdict.lead?.venue
    const leadEntry = leadVenue !== undefined && leadVenue !== 'hyperliquid' ? entries.get(leadVenue) : undefined
    const autoLead = leadEntry?.link.source === 'auto' ? leadEntry : null
    const priced = new Set(estimate.venues.map((cost) => cost.venue))
    // Venues with no link at all; while the links load (or failed) the
    // rows can't say "not linked", so none are added.
    const unlinked = linksLoading || linksError !== null ? [] : LINKABLE.filter((venue) => !entries.has(venue) && !priced.has(venue))
    body = (
      <div className={cn('transition-opacity duration-100', estimate.size !== size && 'opacity-stale')}>
        {estimate.size !== size && (
          <p className="px-4 pt-3 text-sm text-fg-2">
            Updating… Showing costs for <span className="font-mono tabular-nums">{estimate.size.toLocaleString('en-US')}</span> contracts.
          </p>
        )}
        <VerdictHero verdict={verdict} autoLead={autoLead} onReview={onReview} />
        {/* Too narrow for every column (a narrow window, a phone), the
            table scrolls sideways instead of the panel clipping its
            actions. Cells sit 8px apart, so the eleven columns, with every
            head on one line, fit a 1280px window. */}
        <div className="overflow-x-auto">
        <Table className="min-w-[820px] [&_td]:px-1 [&_th]:px-1">
          <TableHeader>
            <TableRow>
              {HEADS.map((head) => (
                // One line each (owner, 2026-12-11): wrapped two-word
                // heads ("Best / ask") beside one-word ones looked ragged.
                // No letter-spacing here, the one exception to the Label
                // style, so eleven one-line heads fit a 1280px window.
                <TableHead
                  key={head.label}
                  numeric={head.numeric}
                  // Below 1024px the name column keeps 176px (VA-4): on a
                  // phone it was squeezed to 130px while the table
                  // scrolled anyway. Wider, it takes what is left.
                  className={cn('tracking-normal', head.label === 'Venue' && 'max-lg:min-w-44')}
                >
                  {/* With no verdict lead, the formula's "?" sits on the
                      column it explains. */}
                  {head.label === 'Break-even' && !hasLead ? (
                    <span className="inline-flex items-center gap-0.5">
                      <HelpTip label={FORMULA_LABEL}>{FORMULA}</HelpTip>
                      {head.label}
                    </span>
                  ) : (
                    head.label
                  )}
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
                entry={cost.venue === 'hyperliquid' ? undefined : entries.get(cost.venue)}
                market={market}
                onReview={onReview}
                onRemove={onRemove}
                url={urls.get(cost.venue)}
                isCheapest={cheapest !== null && cost.venue === cheapest.venue}
                lowestDisplayed={lowest.has(cost.venue)}
                unreliable={hlUnreliable && cost.venue === 'hyperliquid'}
                now={now}
              />
            ))}
            {unlinked.map((venue) => (
              <UnlinkedRow key={venue} venue={venue} onFind={onFindVenue} />
            ))}
          </TableBody>
        </Table>
        </div>
      </div>
    )
  }

  const settlesAt = estimate?.settlesAt ?? null
  const assumptions = [
    estimate?.assumptions.join(' ') ?? `Buying the ${sideLabel} side by crossing each book now, at base fee rates.`,
    settlesAt !== null ? `Capital is held until settlement: ${formatTime(settlesAt)?.utc}.` : '',
    'Polymarket and Kalshi orders are placed on their own sites for now.',
    'Auto-matched links were paired by Cross on team names and dates; no one has compared their rules yet.',
  ]
    .filter((part) => part !== '')
    .join(' ')
  const preset = QUICK_SIZES.find((quick) => sizeText === String(quick))

  return (
    <Panel aria-labelledby={VENUES_HEADING_ID} className="overflow-clip">
      <PanelHeader className="flex-wrap">
        <div className="min-w-0">
          <PanelTitle id={VENUES_HEADING_ID}>Venues</PanelTitle>
          <p className="flex items-center gap-1 text-sm text-fg-3">
            What buying {sideLabel} costs on each venue at current books, every fee included
            {/* The estimate's assumptions (owner's call after M4: they were
                a footnote under the panel). */}
            <HelpTip label="What these estimates assume" side="bottom">
              {assumptions}
            </HelpTip>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={side === 0 ? 'up' : 'down'}>Buy {sideLabel}</Badge>
          <SegmentedControl
            aria-label="Quick sizes"
            value={preset === undefined ? '' : String(preset)}
            options={QUICK_SIZES.map((quick) => ({
              value: String(quick),
              label: quick.toLocaleString('en-US'),
            }))}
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

      {linksError !== null && (
        <div className="border-b border-line p-4">
          <Callout variant="error" role="alert">
            <p>Could not load this outcome's venue links, so the rows can't say which venues are linked: {linksError}</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={onRetryLinks}>
              Try again
            </Button>
          </Callout>
        </div>
      )}
      <div className="px-4 pt-3 has-[>p:empty]:hidden">{removalStatus}</div>
      {body}
    </Panel>
  )
}

export default VenueComparison
