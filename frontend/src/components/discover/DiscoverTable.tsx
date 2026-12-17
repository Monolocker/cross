import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import {
  crossVenueView,
  VENUE_FULL,
  type CrossVenueView,
  type QuoteVenue,
  type VenueQuoteView,
} from '../../features/markets/crossVenue'
import type { SortMode } from './sort'
import { categoryLabel, venueLabel } from '../../features/markets/discovery'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry, type QuestionEntry } from '../../features/markets/grouping'
import { isPriceUnreliable, visibleChange } from '../../features/markets/pricing'
import type { OutcomeMarket } from '../../types/market'
import type { Sparklines } from '../../types/sparkline'
import type { ElsewhereEntry } from '../../types/venue'
import { formatPrice } from '../../utils/format'
import Sparkline from '../charts/Sparkline'
import ChangeValue from '../market/ChangeValue'
import { formatAsk } from '../market/askFormat'
import { askTime } from '../market/askTime'
import { clockLabel } from '../market/clock'
import { searchIdentity } from '../shell/searchIdentity'
import MarketLink from '../market/MarketLink'
import GapBadge from '../market/GapBadge'
import VenueBadge from '../market/VenueBadge'

// A question shows this many outcomes until "Show all" is pressed.
const QUESTION_PREVIEW = 4
const COLUMNS = 8
const DASH = <span className="text-fg-4">—</span>

// --- Cells ------------------------------------------------------------

function chipValue(quote: VenueQuoteView, unreliable: boolean): string {
  if (quote.ask !== null) {
    return formatAsk(quote.ask)
  }
  // No book check yet: Hyperliquid's own price (a mid), never for an
  // unreliable book.
  if (quote.venue === 'hyperliquid' && !unreliable && quote.price !== null) {
    return formatPrice(quote.price)
  }
  return '—'
}

function chipTitle(quote: VenueQuoteView): string {
  const name = VENUE_FULL[quote.venue]
  if (quote.error !== null) {
    return `${name}: ${quote.error}`
  }
  const parts = [quote.ask !== null ? `${name} best ask` : `${name} price (no ask)`]
  if (quote.matchLevel === 'identical') {
    parts.push('identical rules')
  }
  return parts.join(' · ')
}

// A chip's tooltip plus when its ask was read (M3d, D-F1).
function withTime(title: string, at: string | null): string {
  const checked = clockLabel(at)
  return checked !== null ? `${title} · as of ${checked}` : title
}

// A link matched automatically and not yet reviewed says so (M5
// extension, decision 1a).
function withSource(title: string, auto: boolean): string {
  return auto ? `${title} · auto-matched, rules not reviewed` : title
}

interface VenueQuotesProps {
  view: CrossVenueView
  unreliable: boolean
  times: (venue: QuoteVenue) => string | null
  autoMatched: (venue: QuoteVenue) => boolean
}

function VenueQuotes({ view, unreliable, times, autoMatched }: VenueQuotesProps) {
  return (
    <div className="flex flex-wrap gap-1">
      {view.quotes.map((quote) => (
        <VenueBadge
          key={quote.venue}
          venue={quote.venue}
          value={chipValue(quote, unreliable)}
          comparableNote={quote.matchLevel === 'comparable' ? quote.note : undefined}
          title={withTime(withSource(chipTitle(quote), autoMatched(quote.venue)), quote.ask !== null ? times(quote.venue) : null)}
        />
      ))}
    </div>
  )
}

// The best-venue column: the cheapest Yes ask and where it is. Falls
// back to Hyperliquid's mid, and greys out a book with no usable price.
// A Hyperliquid-only ask needs no note: the venue column already says
// HL alone, and the header says it is an ask. Only the cases that differ
// get one: which venue is cheapest, a mid, or no usable book.
function BestCell({ market, view, times }: { market: OutcomeMarket; view: CrossVenueView; times: (venue: QuoteVenue) => string | null }) {
  const unreliable = isPriceUnreliable(market)
  const price = market.sides[0]?.price ?? null
  let value = '—'
  let note: ReactNode = 'No usable book'
  let muted = true
  let title: string | undefined

  if (view.best !== null && view.best.ask !== null) {
    value = formatAsk(view.best.ask)
    const checked = clockLabel(times(view.best.venue))
    title = checked !== null ? `Ask as of ${checked}` : undefined
    note =
      view.linked > 0 ? (
        <>
          ask on <VenueBadge venue={view.best.venue} />
        </>
      ) : null
    muted = false
  } else if (!unreliable && price !== null) {
    value = formatPrice(price)
    note = 'mid, no ask'
    muted = false
  }

  return (
    <TableCell numeric className="relative">
      <div className={cn('text-base', muted ? 'text-fg-4' : 'text-fg')} title={title}>
        {value}
        {title && <span className="sr-only"> {title}</span>}
      </div>
      {note !== null && (
        <div className="mt-0.5 flex items-center justify-end gap-1 font-sans text-sm text-fg-3">{note}</div>
      )}
    </TableCell>
  )
}

function TimeCell({ market, now, live }: { market: OutcomeMarket; now: number; live: boolean }) {
  const closes = closesLabel(market, now)
  return (
    <TableCell numeric title={closes.full ?? undefined}>
      <div className="text-sm text-fg-2">{closes.when}</div>
      <div className="mt-0.5 text-sm text-fg-3">{live ? 'In progress' : closes.relative}</div>
    </TableCell>
  )
}

// --- Rows -------------------------------------------------------------

// A 7-day sparkline, green when it ends above where it started and red
// when below, or a dash until there are 2 recordings to join.
function TrendCell({ market, sparklines }: { market: OutcomeMarket; sparklines: Sparklines | undefined }) {
  const points = sparklines?.series[market.id]
  return (
    <TableCell numeric>
      {points !== undefined && points.length >= 2 ? (
        <Sparkline
          points={points}
          width={64}
          label="7-day trend"
          tone="trend"
        />
      ) : (
        DASH
      )}
    </TableCell>
  )
}

interface RowProps {
  live: boolean
  // The row that holds the table's one tab stop (roving tabindex).
  activeKey: string | null
  onFocusRow: (key: string) => void
}

interface MarketRowProps extends RowProps {
  market: OutcomeMarket
  entries: ElsewhereEntry[] | undefined
  // Undefined while the trend data loads or when it failed.
  sparklines: Sparklines | undefined
  now: number
  // Inside a question: the outcome's own name and an indent.
  nested: boolean
  onOpenMarket: (marketId: string) => void
}

function MarketRow({ market, live, entries, sparklines, now, nested, activeKey, onFocusRow, onOpenMarket }: MarketRowProps) {
  const view = crossVenueView(market, entries)
  const times = (venue: QuoteVenue) => askTime(market, entries, venue)
  const autoMatched = (venue: QuoteVenue) => entries?.find((entry) => entry.link.venue === venue)?.link.source === 'auto'
  const unreliable = isPriceUnreliable(market)
  const change = visibleChange(market)
  const identity = searchIdentity(market)
  const title = nested ? (market.parent?.outcomeLabel ?? market.question) : identity.title
  // Outside its question (the Price gaps tab lists outcomes flat), an
  // outcome names its question in the meta line.
  const context = identity.context ?? categoryLabel(market.category ?? 'uncategorized')
  const meta = nested
    ? `#${market.id}`
    : `${context} · Deployer: ${venueLabel(market.venue)}`

  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpenMarket(market.id)
    }
  }

  return (
    // The whole row opens the market: click, or Enter / Space when it has
    // focus. Arrow keys move between rows (see DiscoverTable).
    <TableRow
      data-nav-row={market.id}
      tabIndex={activeKey === market.id ? 0 : -1}
      aria-label={`${market.question}, open market`}
      onFocus={() => onFocusRow(market.id)}
      onClick={(event) => {
        // The title link handles its own clicks (plain or new-tab).
        if (event.target instanceof Element && event.target.closest('a') !== null) return
        onOpenMarket(market.id)
      }}
      onKeyDown={handleKeyDown}
      className="cursor-pointer transition-colors duration-100 outline-none hover:bg-row-hover focus-visible:bg-row-hover focus-visible:shadow-[inset_2px_0_0_var(--color-primary)]"
    >
      <TableCell className={cn('w-[34%] max-w-0 max-lg:min-w-64', nested && 'pl-8 first:pl-8')}>
        {/* A real link for Cmd-click and "Copy link"; the row keeps the
            keyboard stop, so the link is out of the tab order. */}
        <MarketLink
          marketId={market.id}
          onOpenMarket={onOpenMarket}
          tabIndex={-1}
          className={cn('block hover:underline', nested ? 'truncate text-fg-2' : 'text-base leading-[1.5] font-bold text-pretty text-fg wrap-anywhere')}
          title={market.question}
        >
          {title}
        </MarketLink>
        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-fg-3">
          <span title={meta} className={cn('truncate', nested && 'font-mono tabular-nums')}>{meta}</span>
          {market.lookalikes.length > 0 && (
            <Badge variant="warn" title="Another market has this title with different rules">
              Lookalike
            </Badge>
          )}
          {market.book?.quality === 'wide' && (
            <Badge variant="warn" title="Bid and ask are 2–10¢ apart">
              Wide spread
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        <VenueQuotes view={view} unreliable={unreliable} times={times} autoMatched={autoMatched} />
      </TableCell>
      <BestCell market={market} view={view} times={times} />
      <TableCell numeric>{view.gap !== null ? <GapBadge gap={view.gap} /> : DASH}</TableCell>
      <TableCell numeric>{change !== null ? <ChangeValue change={change} /> : DASH}</TableCell>
      <TrendCell market={market} sparklines={sparklines} />
      <TableCell numeric>{formatUsdVolume(market.volume24h)}</TableCell>
      <TimeCell live={live} market={market} now={now} />
    </TableRow>
  )
}

interface QuestionRowsProps extends RowProps {
  entry: QuestionEntry
  expanded: boolean
  onToggle: () => void
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  sparklines: Sparklines | undefined
  now: number
  onOpenMarket: (marketId: string) => void
}

function QuestionRows({ entry, expanded, onToggle, elsewhereByMarket, sparklines, now, onOpenMarket, ...nav }: QuestionRowsProps) {
  const members = entryMembers(entry)
  const first = members[0]
  const named = expanded ? entry.named : entry.named.slice(0, QUESTION_PREVIEW)
  const hidden = entry.named.length - named.length
  const volumes = members.map((market) => market.volume24h).filter((volume): volume is number => volume !== null)
  const volume = volumes.length > 0 ? volumes.reduce((total, value) => total + value, 0) : null

  return (
    <>
      <TableRow className="border-t border-line">
        <TableCell colSpan={COLUMNS - 2} className="pt-3">
          <div className="font-semibold text-fg">{entry.title}</div>
          <div className="mt-0.5 text-sm text-fg-3">
            <span className="font-mono tabular-nums">{entry.totalNamed}</span> outcomes ·{' '}
            {categoryLabel(first.category ?? 'uncategorized')} · Deployer: {venueLabel(first.venue)}
          </div>
        </TableCell>
        <TableCell numeric className="pt-3">
          {formatUsdVolume(volume)}
        </TableCell>
        <TimeCell live={nav.live} market={first} now={now} />
      </TableRow>
      {named.map((market) => (
        <MarketRow
          key={market.id}
          market={market}
          entries={elsewhereByMarket.get(market.id)}
          sparklines={sparklines}
          now={now}
          nested
          onOpenMarket={onOpenMarket}
          {...nav}
        />
      ))}
      {entry.fallback !== null && (expanded || hidden === 0) && (
        <MarketRow
          market={entry.fallback}
          entries={elsewhereByMarket.get(entry.fallback.id)}
          sparklines={sparklines}
          now={now}
          nested
          onOpenMarket={onOpenMarket}
          {...nav}
        />
      )}
      {(hidden > 0 || (expanded && entry.named.length > QUESTION_PREVIEW)) && (
        <TableRow>
          <TableCell colSpan={COLUMNS} className="py-1 pl-8 first:pl-8">
            <Button variant="link" size="sm" onClick={onToggle} aria-expanded={expanded}>
              {expanded ? 'Show fewer' : `Show all ${entry.named.length + (entry.fallback !== null ? 1 : 0)} outcomes`}
            </Button>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

// --- Table ------------------------------------------------------------

// Column headers that sort by an existing Sort mode (M2 decision 2).
// Other columns are not sortable.
const SORT_COLUMNS: { mode: SortMode; direction: 'ascending' | 'descending'; title: string }[] = [
  { mode: 'movers', direction: 'descending', title: 'Sort by biggest move in 24h' },
  { mode: 'trending', direction: 'descending', title: 'Sort by 24h volume' },
  { mode: 'soonest', direction: 'ascending', title: 'Sort by soonest' },
]

interface DiscoverTableProps {
  entries: ListEntry[]
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  now: number
  // The Price gaps tab has a fixed sort: biggest gap first.
  gapsTab: boolean
  sparklines: Sparklines | undefined
  sort: SortMode
  onSort: (mode: SortMode) => void
  onOpenMarket: (marketId: string) => void
}

// Up/Down move focus between market rows, Home/End jump to the ends.
function moveFocus(event: KeyboardEvent<HTMLTableSectionElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (step === undefined && event.key !== 'Home' && event.key !== 'End') {
    return
  }
  const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-nav-row]'))
  const current = (event.target as HTMLElement).closest<HTMLElement>('[data-nav-row]')
  if (current === null || rows.length === 0) {
    return
  }
  event.preventDefault()
  const index = rows.indexOf(current)
  const next =
    event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : Math.min(rows.length - 1, Math.max(0, index + (step ?? 0)))
  rows[next].focus()
  rows[next].scrollIntoView({ block: 'nearest' })
}

function DiscoverTable({ entries, elsewhereByMarket, now, gapsTab, sparklines, sort, onSort, onOpenMarket }: DiscoverTableProps) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [focusedKey, setFocusedKey] = useState<string | null>(null)

  // The first market row holds the tab stop until a row gets focus.
  const firstKey = (() => {
    const first = entries[0]
    if (first === undefined) return null
    return first.kind === 'market' ? first.market.id : (entryMembers(first)[0]?.id ?? null)
  })()
  const activeKey = focusedKey ?? firstKey
  const live = !gapsTab && sort === 'live'
  const nav: RowProps = { activeKey, onFocusRow: setFocusedKey, live }

  function toggle(questionId: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(questionId)) {
        next.delete(questionId)
      } else {
        next.add(questionId)
      }
      return next
    })
  }

  function sortHead(label: string, mode: SortMode) {
    const column = SORT_COLUMNS.find((candidate) => candidate.mode === mode)
    const active = !gapsTab && sort === mode && column !== undefined
    return (
      <SortableHead
        numeric
        sorted={active ? column.direction : null}
        onSort={gapsTab ? undefined : () => onSort(mode)}
        title={column?.title}
      >
        {label}
      </SortableHead>
    )
  }

  return (
    <Table className="xl:max-[1400px]:[&_th]:px-1.5 xl:max-[1400px]:[&_td]:px-1.5">
      <TableHeader>
        <TableRow>
          <TableHead>Market</TableHead>
          <TableHead>Venue asks</TableHead>
          <TableHead numeric>Best ask</TableHead>
          <SortableHead numeric sorted={gapsTab ? 'descending' : null}>
            Gap
          </SortableHead>
          {sortHead('24h', 'movers')}
          <TableHead numeric title="Price over the last 7 days, from the app's own 5-minute recordings">
            7d
          </TableHead>
          {sortHead('Vol 24h', 'trending')}
          {live ? <TableHead numeric>Started</TableHead> : sortHead('Closes', 'soonest')}
        </TableRow>
      </TableHeader>
      <TableBody onKeyDown={moveFocus}>
        {entries.map((entry) =>
          entry.kind === 'market' ? (
            <MarketRow
              key={entry.key}
              market={entry.market}
              entries={elsewhereByMarket.get(entry.market.id)}
              sparklines={sparklines}
              now={now}
              nested={false}
              onOpenMarket={onOpenMarket}
              {...nav}
            />
          ) : (
            <QuestionRows
              key={entry.key}
              entry={entry}
              expanded={expanded.has(entry.id)}
              onToggle={() => toggle(entry.id)}
              elsewhereByMarket={elsewhereByMarket}
              sparklines={sparklines}
              now={now}
              onOpenMarket={onOpenMarket}
              {...nav}
            />
          ),
        )}
      </TableBody>
    </Table>
  )
}

export default DiscoverTable
