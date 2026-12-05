import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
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
import { formatPrecisePrice } from '../utils/format'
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
  // "Bids (buy Yes)": names the table for screen readers.
  label: string
  levels: BookLevel[]
  side: 'bid' | 'ask'
  // Largest cumulative size on EITHER side, so both tables share one
  // scale and an imbalance (1k bid vs 16k ask) is visible at a glance.
  maxTotal: number
}

// The four columns, mirrored so both prices meet in the middle: bids
// read Total, Size, Orders, Price; asks read Price, Orders, Size, Total.
const BID_COLUMNS = ['total', 'size', 'orders', 'price'] as const
const ASK_COLUMNS = ['price', 'orders', 'size', 'total'] as const
const COLUMN_LABEL = { price: 'Price', size: 'Size', orders: 'Orders', total: 'Total' }

function BookSideTable({ label, levels, side, maxTotal }: BookSideTableProps) {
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
    <Table className="text-sm" aria-label={label}>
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
            price: formatPrecisePrice(level.price),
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
  sideSwitch: ReactNode
}

// Everything that belongs to ONE (market, side) book: its data, its
// socket and its status. The parent renders it with a `key` made from the
// side, so switching sides mounts a brand-new OrderBookBody whose state
// starts empty, instead of an effect resetting old state (the source of
// the two set-state-in-effect lint warnings, Milestone 18.7).
function OrderBookBody({ marketId, sideIndex, side, isSettled, sideSwitch }: OrderBookBodyProps) {
  const [book, setBook] = useState<OrderBook | null>(null)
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

  const header = (
    <PanelHeader>
      <div className="flex min-w-0 items-center gap-4">
        <PanelTitle>Order book</PanelTitle>
        {!isSettled && (
          <LiveBadge
            socketStatus={socketStatus}
            attempt={reconnectAttempt}
            bookSource={bookSource}
            updatedAt={book?.fetchedAt ?? null}
          />
        )}
      </div>
      {sideSwitch}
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

  const bidTotals = cumulativeSizes(book.bids)
  const askTotals = cumulativeSizes(book.asks)
  const maxTotal = Math.max(bidTotals.at(-1) ?? 0, askTotals.at(-1) ?? 0)
  const sideLabel = side?.label ?? 'side'

  return (
    <>
      {header}
      {/* While the socket reconnects the last book stays, dimmed (M2's
          stale rule), and the badge says how old it is. */}
      <div className={cn('transition-opacity duration-100', isReconnecting && 'opacity-80')}>
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
          <Stat size="md" className="px-4 py-3" label="Best bid" value={formatPrecisePrice(book.bestBid)} />
          <Stat size="md" className="px-4 py-3" label="Best ask" value={formatPrecisePrice(book.bestAsk)} />
          <Stat size="md" className="px-4 py-3" label="Spread" value={formatPrecisePrice(book.spread)} />
        </div>
        <div className="grid grid-cols-2 divide-x divide-line">
          <BookSideTable label={`Bids (buy ${sideLabel})`} levels={book.bids} side="bid" maxTotal={maxTotal} />
          <BookSideTable label={`Asks (sell ${sideLabel})`} levels={book.asks} side="ask" maxTotal={maxTotal} />
        </div>
      </div>
    </>
  )
}

interface OrderBookPanelProps {
  marketId: string
  sides: OutcomeSide[]
  isSettled: boolean
}

function OrderBookPanel({ marketId, sides, isSettled }: OrderBookPanelProps) {
  const [sideIndex, setSideIndex] = useState(0)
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
        sideSwitch={sideSwitch}
      />
    </Panel>
  )
}

export default OrderBookPanel
