import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { Stat } from '@/components/ui/stat'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { subscribeToOrderBook, type SocketStatus } from '../api/hlSocket'
import { fetchOrderBook } from '../api/markets'
import type { BookLevel, OrderBook } from '../types/book'
import type { OutcomeSide } from '../types/market'
import { FINEST_UNIT, GROUPING_UNITS, formatGroupedPrice, groupLevels, type GroupingUnit } from './bookGrouping'
import LiveBadge from './market/LiveBadge'

// Running total of size from the best price outward: how many contracts
// you could trade by sweeping the book down to (and including) each level.
function cumulativeSizes(levels: BookLevel[]): number[] {
  const totals: number[] = []
  let running = 0
  for (const level of levels) {
    running += level.size
    totals.push(running)
  }
  return totals
}

const sizeFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
})

interface BookSideTableProps {
  // "Bids · sell Yes": names the table for screen readers.
  label: string
  levels: BookLevel[]
  side: 'bid' | 'ask'
  // Largest cumulative size on EITHER side, so both tables share one
  // scale and an imbalance (1k bid vs 16k ask) is visible at a glance.
  maxTotal: number
  // The price grouping the levels were merged into, for the price format.
  unit: GroupingUnit
}

// The four columns, mirrored so both prices meet in the middle: bids
// read Total, Size, Orders, Price; asks read Price, Orders, Size, Total.
const BID_COLUMNS = ['total', 'size', 'orders', 'price'] as const
const ASK_COLUMNS = ['price', 'orders', 'size', 'total'] as const
const COLUMN_LABEL = { price: 'Price', size: 'Size', orders: 'Orders', total: 'Total' }

function BookSideTable({ label, levels, side, maxTotal, unit }: BookSideTableProps) {
  const totals = cumulativeSizes(levels)
  const columns = side === 'bid' ? BID_COLUMNS : ASK_COLUMNS

  if (levels.length === 0) {
    return (
      <div className="flex min-h-24 flex-col items-center justify-center gap-1 px-4 text-center">
        <p className="text-sm font-medium text-fg-2">{label}</p>
        <p className="text-sm text-fg-3">No resting orders.</p>
      </div>
    )
  }

  return (
    <Table className="text-sm [&_td]:px-1.5 [&_th]:px-1.5" aria-label={label}>
      <caption className="px-2 pt-2 text-left font-sans font-medium text-fg-2 sm:hidden">{label}</caption>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column} numeric>
              {COLUMN_LABEL[column]}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {levels.map((level, index) => {
          const total = totals[index]
          const depth = maxTotal > 0 ? (total / maxTotal) * 100 : 0
          // The depth bar grows from the middle of the book outward: a
          // row background sized from data, drawn by the class below.
          const style = { '--depth': `${depth}%` } as CSSProperties
          const cells = {
            price: formatGroupedPrice(level.price, unit),
            size: sizeFormat.format(level.size),
            orders: String(level.orders),
            total: sizeFormat.format(total),
          }
          return (
            <TableRow
              key={level.price}
              style={style}
              className={
                side === 'bid'
                  ? 'bg-[linear-gradient(to_left,var(--color-up-soft)_var(--depth),transparent_var(--depth))]'
                  : 'bg-[linear-gradient(to_right,var(--color-down-soft)_var(--depth),transparent_var(--depth))]'
              }
            >
              {columns.map((column) => (
                <TableCell
                  key={column}
                  numeric
                  className={
                    column === 'price'
                      ? side === 'bid'
                        ? 'text-up-text'
                        : 'text-down-text'
                      : column === 'orders'
                        ? 'text-fg-3'
                        : 'text-fg-2'
                  }
                >
                  {cells[column]}
                </TableCell>
              ))}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

type BookSource = 'snapshot' | 'live'

interface OrderBookBodyProps {
  marketId: string
  sideIndex: number
  side: OutcomeSide | null
  isSettled: boolean
  // The Yes/No switch, drawn in the panel header beside the live badge.
  sideSwitch?: ReactNode
  // Inside an Event page outcome row (M3b): no panel title, the live
  // badge on a thin strip of its own.
  embedded?: boolean
  // Price grouping in cents, held by the parent so it survives a side switch.
  unit: GroupingUnit
  onUnitChange: (unit: GroupingUnit) => void
  // Show this many levels per side until "Show full book" (M3c decision
  // 3a), so an open outcome row doesn't push the rest of the table off
  // screen. Undefined shows every level.
  levelCap?: number
}

// The price grouping switch: 0.001¢ is the book as sent, coarser units
// merge levels (bids round down, asks up).
function GroupingSwitch({ unit, onUnitChange }: { unit: GroupingUnit; onUnitChange: (unit: GroupingUnit) => void }) {
  return <SegmentedControl aria-label="Price grouping" value={unit} options={GROUPING_UNITS} onValueChange={onUnitChange} />
}

// Everything that belongs to ONE (market, side) book: its data, its
// socket and its status. The parent renders it with a `key` made from the
// side, so switching sides mounts a brand-new OrderBookBody whose state
// starts empty, instead of an effect resetting old state (the source of
// the two set-state-in-effect lint warnings, Milestone 18.7).
function OrderBookBody({
  marketId,
  sideIndex,
  side,
  isSettled,
  sideSwitch,
  embedded = false,
  unit,
  onUnitChange,
  levelCap,
}: OrderBookBodyProps) {
  const [book, setBook] = useState<OrderBook | null>(null)
  const [fullBook, setFullBook] = useState(false)
  const [bookSource, setBookSource] = useState<BookSource | null>(null)
  const [socketStatus, setSocketStatus] = useState<SocketStatus | 'idle'>('idle')
  const [reconnectAttempt, setReconnectAttempt] = useState(0)
  const [snapshotError, setSnapshotError] = useState<string | null>(null)

  const coin = side?.coin ?? null
  const isReconnecting = socketStatus === 'reconnecting'

  // Source 1: HTTP snapshot via our backend. Fast first paint, and the
  // fallback if the socket cannot connect. Never overwrites a live book.
  useEffect(() => {
    if (isSettled) {
      return
    }

    let ignore = false

    async function loadSnapshot() {
      try {
        const snapshot = await fetchOrderBook(marketId, sideIndex)

        if (!ignore) {
          setBook((current) => current ?? snapshot)
          setBookSource((current) => current ?? 'snapshot')
        }
      } catch (caughtError) {
        if (!ignore) {
          setSnapshotError(
            caughtError instanceof Error
              ? caughtError.message
              : 'An unknown error occurred',
          )
        }
      }
    }

    loadSnapshot()

    return () => {
      ignore = true
    }
  }, [marketId, sideIndex, isSettled])

  // Source 2: live snapshots over WebSocket. The adapter handles
  // reconnection and guarantees no callbacks after unsubscribe.
  useEffect(() => {
    if (isSettled || coin === null) {
      return
    }

    const unsubscribe = subscribeToOrderBook(coin, sideIndex, {
      onBook: (liveBook) => {
        setBook(liveBook)
        setBookSource('live')
      },
      onStatus: (status, attempt) => {
        setSocketStatus(status)
        setReconnectAttempt(attempt)
      },
    })

    return unsubscribe
  }, [coin, sideIndex, isSettled])

  const header = embedded ? (
    !isSettled && (
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-1.5">
        <LiveBadge
          socketStatus={socketStatus}
          attempt={reconnectAttempt}
          bookSource={bookSource}
          updatedAt={book?.fetchedAt ?? null}
        />
        <GroupingSwitch unit={unit} onUnitChange={onUnitChange} />
      </div>
    )
  ) : (
    <PanelHeader className="flex-wrap gap-2 py-2">
      <div className="flex min-w-0 items-center gap-4">
        <PanelTitle>Hyperliquid depth</PanelTitle>
        {!isSettled && (
          <LiveBadge
            socketStatus={socketStatus}
            attempt={reconnectAttempt}
            bookSource={bookSource}
            updatedAt={book?.fetchedAt ?? null}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!isSettled && <GroupingSwitch unit={unit} onUnitChange={onUnitChange} />}
        {!isSettled && sideSwitch}
      </div>
    </PanelHeader>
  )

  if (isSettled) {
    return (
      <>
        {header}
        <PanelBody>
          <p className="text-sm text-fg-3">Settled markets have no order book.</p>
        </PanelBody>
      </>
    )
  }

  if (book === null) {
    return (
      <>
        {header}
        {snapshotError !== null ? (
          <PanelBody>
            <Callout variant="error" role="alert">
              Could not load the order book: {snapshotError}
            </Callout>
          </PanelBody>
        ) : (
          <div role="status" className="flex flex-col gap-2 p-4">
            <span className="sr-only">Loading order book…</span>
            <Skeleton className="h-12 w-full" />
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-5 w-full" />
            ))}
          </div>
        )}
      </>
    )
  }

  const allBids = groupLevels(book.bids, 'bid', unit)
  const allAsks = groupLevels(book.asks, 'ask', unit)
  const capped = levelCap !== undefined && (allBids.length > levelCap || allAsks.length > levelCap)
  const bids = capped && !fullBook ? allBids.slice(0, levelCap) : allBids
  const asks = capped && !fullBook ? allAsks.slice(0, levelCap) : allAsks
  const bidTotals = cumulativeSizes(bids)
  const askTotals = cumulativeSizes(asks)
  const maxTotal = Math.max(bidTotals.at(-1) ?? 0, askTotals.at(-1) ?? 0)
  const sideLabel = side?.label ?? 'side'

  return (
    <>
      {header}
      {/* While the socket reconnects the last book stays, dimmed (M2's
          stale rule), and the badge says how old it is. */}
      <div className={cn('transition-opacity duration-100', isReconnecting && 'opacity-stale')}>
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
          <Stat size="md" className="px-1.5 py-3 sm:px-4" label="Best bid" value={formatGroupedPrice(book.bestBid, FINEST_UNIT)} />
          <Stat size="md" className="px-1.5 py-3 sm:px-4" label="Best ask" value={formatGroupedPrice(book.bestAsk, FINEST_UNIT)} />
          <Stat size="md" className="px-1.5 py-3 sm:px-4" label="Spread" value={formatGroupedPrice(book.spread, FINEST_UNIT)} />
        </div>
        {/* Each table sits in a cell that stretches (so the divider runs the
            full height) while the table keeps its own height: a side with
            fewer levels keeps normal rows instead of stretched ones. */}
        <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div>
            <BookSideTable label={`Bids · sell ${sideLabel}`} levels={bids} side="bid" maxTotal={maxTotal} unit={unit} />
          </div>
          <div>
            <BookSideTable label={`Asks · buy ${sideLabel}`} levels={asks} side="ask" maxTotal={maxTotal} unit={unit} />
          </div>
        </div>
        {capped && (
          <div className="flex justify-center border-t border-line-soft py-1">
            <Button variant="ghost" size="sm" aria-expanded={fullBook} onClick={() => setFullBook((full) => !full)}>
              {/* One span: the button's flex gap would otherwise space out
                  every text run and number. */}
              <span>
                {fullBook ? (
                  <>
                    Show top <span className="font-mono tabular-nums">{levelCap}</span> levels
                  </>
                ) : (
                  <>
                    Show full book (<span className="font-mono tabular-nums">{allBids.length}</span> bids,{' '}
                    <span className="font-mono tabular-nums">{allAsks.length}</span> asks)
                  </>
                )}
              </span>
            </Button>
          </div>
        )}
      </div>
    </>
  )
}

interface OrderBookPanelProps {
  initialSide?: number
  marketId: string
  sides: OutcomeSide[]
  isSettled: boolean
}

function OrderBookPanel({ marketId, sides, isSettled, initialSide = 0 }: OrderBookPanelProps) {
  const [sideIndex, setSideIndex] = useState(initialSide)
  const [pricedSide, setPricedSide] = useState(initialSide)
  // Inspecting depth is independent until the priced side changes.
  if (pricedSide !== initialSide) {
    setPricedSide(initialSide)
    setSideIndex(initialSide)
  }
  const [unit, setUnit] = useState<GroupingUnit>(FINEST_UNIT)
  const activeSide = sides[sideIndex] ?? null

  const sideSwitch = (
    <SegmentedControl
      aria-label="Book side"
      value={String(sideIndex)}
      options={sides.map((side) => ({ value: String(side.index), label: side.label }))}
      onValueChange={(value) => setSideIndex(Number(value))}
    />
  )

  return (
    <Panel aria-label="Order book" className="overflow-clip">
      {/* EventPage already keys this whole panel by market id; this key
          adds the side and settled state, so each book gets fresh state. */}
      <OrderBookBody
        key={`${sideIndex}:${isSettled}`}
        marketId={marketId}
        sideIndex={sideIndex}
        side={activeSide}
        isSettled={isSettled}
        sideSwitch={!isSettled && sideSwitch}
        unit={unit}
        onUnitChange={setUnit}
      />
    </Panel>
  )
}

interface EmbeddedOrderBookProps {
  marketId: string
  side: OutcomeSide
  isSettled: boolean
  // Held by the outcome row, so its Yes and No tabs share one grouping.
  unit: GroupingUnit
  onUnitChange: (unit: GroupingUnit) => void
}

// Levels per side an outcome row shows before "Show full book".
const EMBEDDED_LEVELS = 8

// One side's book with no panel around it, for an Event page outcome
// row's "Trade Yes" / "Trade No" tabs (M3b). Same data, socket and
// states as the panel.
export function EmbeddedOrderBook({ marketId, side, isSettled, unit, onUnitChange }: EmbeddedOrderBookProps) {
  return (
    <OrderBookBody
      key={`${marketId}:${side.index}:${isSettled}`}
      marketId={marketId}
      sideIndex={side.index}
      side={side}
      isSettled={isSettled}
      embedded
      unit={unit}
      onUnitChange={onUnitChange}
      levelCap={EMBEDDED_LEVELS}
    />
  )
}

export default OrderBookPanel
