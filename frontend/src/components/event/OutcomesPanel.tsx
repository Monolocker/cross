import { useId, useState, type MouseEvent } from 'react'
import { ArrowUp, ChevronRight, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { usePriceHistories, useVenueOutcomes } from '../../api/queries'
import { useAllElsewhere } from '../../api/allElsewhere'
import { VENUE_FULL } from '../../features/markets/crossVenue'
import { toPoints } from '../../features/markets/chart'
import { formatUsdVolume } from '../../features/markets/discoverView'
import { formatProbability, isPriceUnreliable, pricesAreProbabilities, visibleChange } from '../../features/markets/pricing'
import type { CandleRange } from '../../types/candle'
import type { OutcomeMarket } from '../../types/market'
import type { Venue, VenueOutcome } from '../../types/venue'
import { focusVenues } from './focusVenues'
import { clockTime } from '../market/clock'
import { formatPrice, formatTime } from '../../utils/format'
import LineChart, { type LineSeries } from '../charts/LineChart'
import { MAX_SERIES, SERIES_COLORS } from '../charts/series'
import { isSurfaceClick } from '../discover/panelClick'
import { formatAsk } from '../market/askFormat'
import ChangeValue from '../market/ChangeValue'
import VenueBadge from '../market/VenueBadge'
import VenueSiteLink from '../links/VenueSiteLink'
import { EmbeddedOrderBook } from '../OrderBookPanel'
import { CHART_RANGES, PriceHistoryBody } from '../PriceChart'
import { FINEST_UNIT, type GroupingUnit } from '../bookGrouping'
import { assignColors, defaultCharted, outcomeLabel, sideAsks, toggleCharted, withCurrent, type SideIndex } from './outcomes'
import { cheapestQuote, linkedVenuesById, outcomeMid, outcomeVolume, venueSourcesText } from './venueOutcomes'

const CHART_HEIGHT = 240
// Venue-only participants shown before "Show all" (M5 extension, 5a).
const VENUE_ONLY_SHOWN = 6

// One column grid for the table's header and every row, so each heading
// sits over what it names: the price right-aligned over the prices, the
// 24h change left-aligned over the changes, Buy centered over the two
// fixed-width buttons (2 × 96px + 8px gap).
const TABLE_GRID = 'grid grid-cols-[minmax(0,1fr)_160px_88px_200px] items-center gap-4 px-4'

// The swatch beside an outcome: its series color while charted, a
// hollow ring when not. Identity is never color alone: the name is
// always beside it.
function Swatch({ color }: { color: string | null }) {
  return color === null ? (
    <span className="size-2 shrink-0 rounded-full border border-fg-4" aria-hidden="true" />
  ) : (
    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
  )
}

// Where an outcome trades (M5 extension, owner's reference: small venue
// marks under the name). Hyperliquid first when it lists the outcome,
// then each venue it's linked to or listed on.
function VenueMarks({ venues }: { venues: ('hyperliquid' | Venue)[] }) {
  return (
    <span className="inline-flex items-center gap-1">
      {venues.map((venue) => (
        <VenueBadge key={venue} venue={venue} className="px-1 py-0 text-xs" />
      ))}
    </span>
  )
}

interface QuestionChartProps {
  outcomes: OutcomeMarket[]
  charted: string[]
  colors: Map<string, number>
  range: CandleRange
}

// Up to three outcomes on one chart, in table order, each in the color
// it keeps while it stays on.
function QuestionChart({ outcomes, charted, colors, range }: QuestionChartProps) {
  const shown = outcomes.filter((outcome) => charted.includes(outcome.id))
  const ids = shown.map((outcome) => outcome.id)
  const { histories, pending, error } = usePriceHistories(ids, range)

  if (pending) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading price history…</span>
        <Skeleton className="h-5 w-64" />
        <Skeleton style={{ height: CHART_HEIGHT }} />
      </div>
    )
  }

  const series: LineSeries[] = shown.map((outcome, index) => ({
    key: outcome.id,
    label: outcomeLabel(outcome),
    color: SERIES_COLORS[colors.get(outcome.id) ?? 0],
    points: toPoints(histories[index]?.candles ?? []),
  }))
  const drawable = series.filter((one) => one.points.length >= 2)
  const missing = series.filter((one) => one.points.length < 2).map((one) => one.label)
  const interval = histories.find((history) => history !== undefined)?.interval ?? '1h'

  if (drawable.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-control border border-dashed border-line px-6 text-center text-sm text-fg-3"
        style={{ height: CHART_HEIGHT + 28 }}
      >
        {error !== null
          ? `Price history unavailable: ${error.message}. It retries on its own.`
          : 'Not enough price history to chart yet.'}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <LineChart series={drawable} interval={interval} height={CHART_HEIGHT} label={`Price history, ${range.toUpperCase()}`} />
      {missing.length > 0 && (
        <p className="text-sm text-fg-3">
          No price history to draw for {missing.join(', ')}
          {error !== null ? ` (${error.message})` : ''}.
        </p>
      )}
    </div>
  )
}

interface CompareMenuProps {
  outcomes: OutcomeMarket[]
  charted: string[]
  colors: Map<string, number>
  currentId: string
  onToggle: (id: string) => void
}

// Which outcomes the chart draws: tick up to three, at least one stays,
// and the page's own outcome stays on.
function CompareMenu({ outcomes, charted, colors, currentId, onToggle }: CompareMenuProps) {
  const full = charted.length >= MAX_SERIES
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm" aria-label={`Compare outcomes, ${charted.length} charted`}>
          <SlidersHorizontal aria-hidden="true" />
          Compare
          <span className="font-mono text-fg-3 tabular-nums">{charted.length}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-1rem)]">
        <DropdownMenuLabel>
          <span className="font-mono tabular-nums">
            {charted.length} of {outcomes.length}
          </span>{' '}
          selected · up to {MAX_SERIES}
          <span className="mt-1 block font-normal normal-case tracking-normal text-fg-2">
            The current outcome stays on the chart.{full && ' Deselect another outcome to add one.'}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {outcomes.map((outcome) => {
          const on = charted.includes(outcome.id)
          const locked = on && (outcome.id === currentId || charted.length === 1)
          const blocked = !on && full
          const slot = colors.get(outcome.id)
          return (
            <DropdownMenuCheckboxItem
              key={outcome.id}
              checked={on}
              disabled={locked || blocked}
              // Keep the menu open so several can be ticked in a row.
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={() => onToggle(outcome.id)}
              title={
                locked
                  ? outcome.id === currentId
                    ? 'The outcome this page is on stays charted'
                    : 'Keep at least one outcome charted'
                  : blocked
                    ? `Up to ${MAX_SERIES} lines at once: untick one first`
                    : undefined
              }
            >
              <Swatch color={on && slot !== undefined ? SERIES_COLORS[slot] : null} />
              <span className="min-w-0 flex-1 truncate">{outcomeLabel(outcome)}</span>
              {/* The Yes ask, as on the row's Yes button (M3d, E-F3). */}
              <span className="font-mono text-sm text-fg-3 tabular-nums">{formatAsk(sideAsks(outcome).yes)}</span>
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface SideButtonProps {
  side: SideIndex
  label: string
  // The outcome's name, so each row's buttons are told apart by name.
  outcome: string
  ask: number | null
  selected: boolean
  onClick: () => void
}

// "Yes 18.1¢" / "No 82.0¢": points the ticket at this outcome and side.
// Green and red tints as the venues show them; the side the ticket is
// on is filled.
function SideButton({ side, label, outcome, ask, selected, onClick }: SideButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Price ${label} on ${outcome}, ${formatAsk(ask)}`}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-24 cursor-pointer items-center justify-center gap-1.5 rounded-control px-2 text-sm font-medium outline-none',
        'transition-colors duration-100',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
        side === 0
          ? selected
            ? 'bg-up-soft text-up-text ring-1 ring-up'
            : 'bg-up-soft text-up-text hover:bg-up/25'
          : selected
            ? 'bg-down-soft text-down-text ring-1 ring-down'
            : 'bg-down-soft text-down-text hover:bg-down/25',
      )}
    >
      {label}
      <span className="font-mono tabular-nums">{formatAsk(ask)}</span>
    </button>
  )
}

interface OutcomeRowProps {
  outcome: OutcomeMarket
  color: string | null
  open: boolean
  onToggle: () => void
  // The side the ticket is on, when this row is the page's outcome.
  ticketSide: SideIndex | null
  onPick: (side: SideIndex) => void
  isSettled: boolean
  // This row was just picked with Yes or No: say what moved, since the
  // header, ticket and Venues it changed may be out of view.
  picked: boolean
  // The other venues this outcome is linked to (M5 extension).
  linked: Venue[]
}

function OutcomeRow({ outcome, color, open, onToggle, ticketSide, onPick, isSettled, picked, linked }: OutcomeRowProps) {
  const bodyId = useId()
  const [chartRange, setChartRange] = useState<CandleRange>('1w')
  const [bookUnit, setBookUnit] = useState<GroupingUnit>(FINEST_UNIT)
  const unreliable = isPriceUnreliable(outcome)
  const change = visibleChange(outcome)
  const asks = sideAsks(outcome)
  const yes = outcome.sides[0] ?? null
  const no = outcome.sides[1] ?? null
  const price = yes?.price ?? null
  const value =
    price === null || unreliable ? '—' : pricesAreProbabilities(outcome) ? formatProbability(price) : formatPrice(price)

  function handleSurface(event: MouseEvent<HTMLDivElement>) {
    if (isSurfaceClick(event)) onToggle()
  }

  return (
    <li className={cn('border-b border-line-soft last:border-0', open && 'bg-bg-sunk/40')}>
      <div
        className={cn(TABLE_GRID, 'cursor-pointer py-2 transition-colors duration-100 hover:bg-row-hover')}
        onClick={handleSurface}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? bodyId : undefined}
          onClick={onToggle}
          className="flex min-w-0 items-center gap-2 rounded-control text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ChevronRight
            className={cn(
              'size-4 shrink-0 text-fg-3 transition-transform duration-100 motion-reduce:transition-none',
              open && 'rotate-90',
            )}
            aria-hidden="true"
          />
          <Swatch color={color} />
          <span className="flex min-w-0 flex-col">
            <span className="line-clamp-2 font-medium break-words text-fg">{outcomeLabel(outcome)}</span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-fg-3">
              <VenueMarks venues={['hyperliquid', ...linked]} />
              {outcome.book?.quality === 'wide' && (
                <span className="text-warn-text">
                  Wide spread{' '}
                  {outcome.book.spread !== null && (
                    <span className="font-mono tabular-nums">{formatAsk(outcome.book.spread)}</span>
                  )}
                </span>
              )}
              <span className="whitespace-nowrap">
                <span className="font-mono tabular-nums">{formatUsdVolume(outcome.volume24h)}</span> vol 24h
              </span>
            </span>
          </span>
        </button>

        <div className="flex items-center justify-end gap-2 text-right">
          {unreliable && (
            <Tooltip content="Unreliable book: no reliable price">
              <span
                tabIndex={0}
                className="inline-flex rounded-control text-warn outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary"
              >
                <TriangleAlert className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Unreliable book: no reliable price</span>
              </span>
            </Tooltip>
          )}
          <span className={cn('font-mono text-lg tabular-nums', value === '—' ? 'text-fg-3' : 'text-fg')}>{value}</span>
        </div>
        <div className="min-w-0">{change !== null && value !== '—' && <ChangeValue change={change} className="text-sm" />}</div>

        <div className="flex items-center gap-2">
          <SideButton
            side={0}
            label={yes?.label ?? 'Yes'}
            outcome={outcomeLabel(outcome)}
            ask={asks.yes}
            selected={ticketSide === 0}
            onClick={() => onPick(0)}
          />
          <SideButton
            side={1}
            label={no?.label ?? 'No'}
            outcome={outcomeLabel(outcome)}
            ask={asks.no}
            selected={ticketSide === 1}
            onClick={() => onPick(1)}
          />
        </div>
      </div>

      {picked && ticketSide !== null && (
        <p className="flex flex-wrap items-center gap-x-2 px-4 pb-2 pl-14 text-sm text-fg-2">
          <span>
            Estimate and venues now show {outcomeLabel(outcome)} · Price{' '}
            {outcome.sides[ticketSide]?.label ?? (ticketSide === 0 ? 'Yes' : 'No')}
          </span>
          <Button variant="link" size="sm" className="h-auto px-0" onClick={() => focusVenues()}>
            Go to Venues <ArrowUp className="size-3.5" aria-hidden="true" />
          </Button>
        </p>
      )}

      {open && (
        <div id={bodyId} className="pb-2">
          {/* Opens on the book of the side the ticket is on, and switches
              when Yes or No is picked again (keyed by the side). */}
          <Tabs key={ticketSide ?? 'none'} defaultValue={ticketSide === 1 && no !== null ? 'no' : 'yes'} className="gap-0">
            <TabsList className="px-4" aria-label={`${outcomeLabel(outcome)}: book and chart`}>
              <TabsTrigger value="yes">Book · {yes?.label ?? 'Yes'}</TabsTrigger>
              {no !== null && <TabsTrigger value="no">Book · {no.label}</TabsTrigger>}
              <TabsTrigger value="chart">Chart</TabsTrigger>
            </TabsList>
            <TabsContent value="yes">
              {yes !== null && (
                <EmbeddedOrderBook
                  marketId={outcome.id}
                  side={yes}
                  isSettled={isSettled}
                  unit={bookUnit}
                  onUnitChange={setBookUnit}
                />
              )}
            </TabsContent>
            {no !== null && (
              <TabsContent value="no">
                <EmbeddedOrderBook
                  marketId={outcome.id}
                  side={no}
                  isSettled={isSettled}
                  unit={bookUnit}
                  onUnitChange={setBookUnit}
                />
              </TabsContent>
            )}
            <TabsContent value="chart" className="flex flex-col gap-2 px-4 pt-3">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <SegmentedControl
                  aria-label="Chart range"
                  value={chartRange}
                  options={CHART_RANGES}
                  onValueChange={setChartRange}
                />
              </div>
              <PriceHistoryBody market={outcome} range={chartRange} bothSides={no !== null} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </li>
  )
}

interface VenueOnlyRowProps {
  outcome: VenueOutcome
  open: boolean
  onToggle: () => void
  // Prices read as implied probabilities (a question), else as prices.
  probabilities: boolean
}

// A participant only Polymarket and/or Kalshi list (M5 extension, 5a):
// its venue marks, the venue mid, and in the Buy column the cheapest ask
// with the way to its venue. Nothing here trades in Cross.
function VenueOnlyRow({ outcome, open, onToggle, probabilities }: VenueOnlyRowProps) {
  const bodyId = useId()
  const lead = cheapestQuote(outcome)
  const mid = outcomeMid(outcome)
  const read = clockTime(lead?.fetchedAt ?? null)
  const volume = outcomeVolume(outcome)
  const venues = outcome.quotes.map((quote) => quote.venue)
  const value = mid === null ? '—' : probabilities ? formatProbability(mid.mid) : formatPrice(mid.mid)

  function handleSurface(event: MouseEvent<HTMLDivElement>) {
    if (isSurfaceClick(event)) onToggle()
  }

  return (
    <li className={cn('border-b border-line-soft last:border-0', open && 'bg-bg-sunk/40')}>
      <div
        className={cn(TABLE_GRID, 'cursor-pointer py-2 transition-colors duration-100 hover:bg-row-hover')}
        onClick={handleSurface}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? bodyId : undefined}
          onClick={onToggle}
          className="flex min-w-0 items-center gap-2 rounded-control text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ChevronRight
            className={cn(
              'size-4 shrink-0 text-fg-3 transition-transform duration-100 motion-reduce:transition-none',
              open && 'rotate-90',
            )}
            aria-hidden="true"
          />
          {/* Keeps the name in line with the swatched rows above. */}
          <span className="size-2 shrink-0" aria-hidden="true" />
          <span className="flex min-w-0 flex-col">
            <span className="line-clamp-2 font-medium break-words text-fg">{outcome.label}</span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-fg-3">
              <VenueMarks venues={venues} />
              {volume !== null ? (
                <span className="whitespace-nowrap">
                  <span className="font-mono tabular-nums">{formatUsdVolume(volume)}</span> vol 24h
                </span>
              ) : (
                <span>No volume data</span>
              )}
            </span>
          </span>
        </button>

        <div className="flex items-center justify-end text-right">
          {mid === null ? (
            <span className="font-mono text-lg text-fg-3">
              <span aria-hidden="true">—</span>
              <span className="sr-only">No usable book {venueSourcesText([outcome])}</span>
            </span>
          ) : (
            <span className="flex flex-col">
              <span className="font-mono text-lg text-fg tabular-nums">{value}</span>
              <span className="text-sm text-fg-3">{VENUE_FULL[mid.venue]} mid</span>
            </span>
          )}
        </div>
        <div className="text-sm text-fg-4">
          <span aria-hidden="true">—</span>
          <span className="sr-only">No 24h change from the venues</span>
        </div>

        <div className="flex items-center justify-end gap-2">
          {lead !== null && (
            <>
              <span className="flex min-w-0 flex-col items-end gap-1">
                <VenueBadge venue={lead.venue} value={`Yes ${formatAsk(lead.ask)}`} />
                <span className="text-right font-mono text-xs text-fg-3 tabular-nums">
                  {read ? `${read.utc} (${read.local})` : 'Time unavailable'}
                </span>
              </span>
              {lead.url != null && <VenueSiteLink venue={lead.venue} url={lead.url} compact />}
            </>
          )}
        </div>
      </div>

      {open && (
        <div id={bodyId} className="flex flex-col gap-3 px-4 pt-1 pb-3 pl-14">
          <p className="text-sm text-fg-3">Not listed on Hyperliquid, so it can't be traded in Cross. Each venue's market:</p>
          {outcome.quotes.map((quote) => {
            const closes = formatTime(quote.closesAt)
            const fetched = formatTime(quote.fetchedAt)
            return (
              <div key={quote.venue} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <VenueBadge venue={quote.venue} />
                  <span className="text-base text-fg-2">{quote.title}</span>
                </div>
                <p className="text-sm text-fg-3">
                  Yes ask <span className="font-mono text-fg-2 tabular-nums">{formatAsk(quote.ask)}</span> · bid{' '}
                  <span className="font-mono text-fg-2 tabular-nums">{formatAsk(quote.bid)}</span>
                  {fetched && (
                    <>
                      {' '}
                      · checked{' '}
                      <span className="font-mono tabular-nums">
                        {fetched.utc}
                        {fetched.local && ` (${fetched.local})`}
                      </span>
                    </>
                  )}
                  {closes !== null && (
                    <>
                      {' '}
                      · closes <span className="font-mono tabular-nums">{closes.utc}</span>
                      {closes.local !== null && <span className="font-mono tabular-nums"> ({closes.local})</span>}
                    </>
                  )}
                </p>
                {quote.url != null && (
                  <div>
                    <VenueSiteLink venue={quote.venue} url={quote.url} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </li>
  )
}

interface OutcomesPanelProps {
  // Every outcome of the question, in table order (questionOutcomes).
  outcomes: OutcomeMarket[]
  // The page's outcome, and the side the ticket buys.
  current: OutcomeMarket
  ticketSide: SideIndex
  isSettled: boolean
  // Yes or No on a row: the ticket (and, for another outcome, the page)
  // moves to it (M3b decision 1).
  onPick: (marketId: string, side: SideIndex) => void
}

// The whole question on an outcome's Event page (M3b): a chart of up to
// three outcomes with a Compare menu, then every outcome with its price
// and Yes/No buttons. A row opens to its Yes and No books and its own
// chart. Replaces the single-outcome Price history and Order book panels
// for markets that belong to a question.
function OutcomesPanel({ outcomes, current, ticketSide, isSettled, onPick }: OutcomesPanelProps) {
  const [range, setRange] = useState<CandleRange>('1w')
  const [chartedState, setCharted] = useState(() => defaultCharted(outcomes, current.id))
  const [colorState, setColors] = useState<Map<string, number>>(() => new Map())
  // One row open at a time, so at most one extra book streams.
  const [openId, setOpenId] = useState<string | null>(current.id)
  // The row last picked with Yes or No (critique E-F7).
  const [pickAnnouncement, setPickAnnouncement] = useState('')
  const [pickedId, setPickedId] = useState<string | null>(null)

  function pick(id: string, side: SideIndex) {
    setOpenId(id)
    setPickedId(id)
    // App announces a new destination. Only announce in-place side changes here.
    const label = current.sides[side]?.label ?? (side === 0 ? 'Yes' : 'No')
    setPickAnnouncement(id === current.id ? `Pricing ${label} on ${outcomeLabel(current)}` : '')
    onPick(id, side)
  }

  const charted = withCurrent(chartedState, current.id)
  const colors = assignColors(colorState, charted)
  const question = current.parent?.title ?? 'Outcomes'
  // M5 extension: which venues each outcome is linked to, and the
  // participants only the linked venue events list (decision 5a).
  const allLinks = useAllElsewhere()
  const linked = linkedVenuesById(allLinks.data)
  const venueOnly = useVenueOutcomes(isSettled ? null : (current.parent?.id ?? null)).data ?? []
  const [showAllVenueOnly, setShowAllVenueOnly] = useState(false)
  const shownVenueOnly = showAllVenueOnly ? venueOnly : venueOnly.slice(0, VENUE_ONLY_SHOWN)
  const probabilities = pricesAreProbabilities(current)

  function toggle(id: string) {
    const next = toggleCharted(charted, id, current.id)
    setCharted(next)
    setColors(assignColors(colors, next))
  }

  return (
    <Panel aria-labelledby="outcomes-heading" className="overflow-clip">
      <span className="sr-only" role="status">
        {pickAnnouncement}
      </span>
      <PanelHeader className="flex-wrap">
        <div className="min-w-0">
          <PanelTitle id="outcomes-heading">Outcomes</PanelTitle>
          <p className="text-sm text-pretty text-fg-3 wrap-anywhere sm:truncate">
            {question} · <span className="font-mono tabular-nums">{outcomes.length}</span> outcomes
            {venueOnly.length > 0 && (
              <>
                {' '}
                · <span className="font-mono tabular-nums">{venueOnly.length}</span> more {venueSourcesText(venueOnly)}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl aria-label="Chart range" value={range} options={CHART_RANGES} onValueChange={setRange} />
          <CompareMenu outcomes={outcomes} charted={charted} colors={colors} currentId={current.id} onToggle={toggle} />
        </div>
      </PanelHeader>

      <div className="border-b border-line p-4">
        <QuestionChart outcomes={outcomes} charted={charted} colors={colors} range={range} />
      </div>

      {/* Below 660px the table scrolls sideways rather than clipping the
          Buy buttons. 660 = the fixed columns (528 with gaps and padding)
          plus 132px for the name, which wraps to two lines: on a phone a
          name reads whole (it was cut to seven characters, VA-4) and the
          mid is still in view before scrolling. */}
      <div className="relative overflow-x-auto">
        <div className="min-w-[660px] lg:max-xl:min-w-[640px]">
          <div className={cn(TABLE_GRID, 'border-b border-line py-2 text-xs font-medium tracking-[0.04em] text-fg-3 uppercase')}>
            <span className="pl-10">Outcome</span>
            {/* A mid, beside the Yes/No asks (M3d, E-F3). */}
            <span className="text-right">{pricesAreProbabilities(current) ? 'Implied prob. (mid)' : 'Price (mid)'}</span>
            <span>24h</span>
            <span className="text-center">Price</span>
          </div>
          <ul aria-label={`${question}: outcomes`}>
            {outcomes.map((outcome) => {
              const slot = colors.get(outcome.id)
              return (
                <OutcomeRow
                  key={outcome.id}
                  outcome={outcome}
                  color={charted.includes(outcome.id) && slot !== undefined ? SERIES_COLORS[slot] : null}
                  open={openId === outcome.id}
                  onToggle={() => setOpenId((id) => (id === outcome.id ? null : outcome.id))}
                  ticketSide={outcome.id === current.id ? ticketSide : null}
                  onPick={(side) => pick(outcome.id, side)}
                  isSettled={isSettled}
                  picked={pickedId === outcome.id}
                  linked={linked.get(outcome.id) ?? []}
                />
              )
            })}
          </ul>

          {venueOnly.length > 0 && (
            <section aria-labelledby="venue-only-heading" className="border-t border-line">
              {/* Pinned to the panel's left edge, so it reads whole while
                  a phone scrolls the table sideways. */}
              <div className="sticky left-0 max-w-[calc(100vw-3rem)] px-4 pt-3 pb-2">
                <h3 id="venue-only-heading" className="text-sm font-medium text-fg-2">
                  Not on Hyperliquid · <span className="font-mono tabular-nums">{venueOnly.length}</span>{' '}
                  {venueSourcesText(venueOnly)}
                </h3>
                <p className="text-sm text-fg-3">Lowest available Yes ask before fees. Open the venue to trade.</p>
              </div>
              <ul aria-label={`${question}: only on other venues`}>
                {shownVenueOnly.map((outcome) => {
                  const id = `venue:${outcome.label}`
                  return (
                    <VenueOnlyRow
                      key={id}
                      outcome={outcome}
                      open={openId === id}
                      onToggle={() => setOpenId((open) => (open === id ? null : id))}
                      probabilities={probabilities}
                    />
                  )
                })}
              </ul>
              {venueOnly.length > VENUE_ONLY_SHOWN && (
                <div className="px-4 py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-expanded={showAllVenueOnly}
                    onClick={() => setShowAllVenueOnly((all) => !all)}
                  >
                    {showAllVenueOnly ? 'Show fewer' : `Show all ${venueOnly.length}`}
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </Panel>
  )
}

export default OutcomesPanel
