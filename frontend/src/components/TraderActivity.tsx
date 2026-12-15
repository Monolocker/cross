import type { MouseEvent, ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { marketHref } from '../features/markets/url'
import type { ResolvedMarket, TraderOrder, TraderPositions } from '../types/trader'
import { TimeCell } from './portfolio/cells'
import { contracts, priceCents, tone, TONE_TEXT, usd } from './portfolio/format'
import { isModifiedClick, TRADER_TABS, type TraderTab } from './shell/location'

const TAB_LABELS: Record<TraderTab, string> = {
  all: 'All',
  open: 'Open',
  orders: 'Orders',
  resolved: 'Resolved',
}

const RESULT: Record<ResolvedMarket['result'], { label: string; variant: 'up' | 'down' | 'neutral' }> = {
  win: { label: 'Won', variant: 'up' },
  loss: { label: 'Lost', variant: 'down' },
  even: { label: 'Even', variant: 'neutral' },
}

// A market name that opens the market in this app (a real link, so it
// opens in a new tab too). Settled markets open as well: the Event page
// shows how they ended.
function MarketLink({ marketId, title, onOpenMarket }: { marketId: string; title: string | null; onOpenMarket: (marketId: string) => void }) {
  const name = title ?? `Market #${marketId}`
  return (
    <a
      href={marketHref(marketId)}
      title={name}
      className="block max-w-[72ch] wrap-anywhere rounded-control font-medium text-fg underline-offset-4 hover:text-primary-text hover:underline"
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (isModifiedClick(event)) return
        event.preventDefault()
        onOpenMarket(marketId)
      }}
    >
      {name}
    </a>
  )
}

function Signed({ value }: { value: number }) {
  return <span className={TONE_TEXT[tone(value)]}>{usd(value, true)}</span>
}

interface TraderActivityProps {
  tab: TraderTab
  onTabChange: (tab: TraderTab) => void
  positions: TraderPositions | null // null: live data unavailable
  orders: TraderOrder[] | null
  resolved: ResolvedMarket[]
  onOpenMarket: (marketId: string) => void
}

// The activity tabs under the chart (26.3; Tabs in M7, decision 6, with
// the tab in the URL). Open and Orders are live; Resolved covers the
// chosen window; All = Open + Resolved. Prices in ¢, times UTC first.
function TraderActivity({ tab, onTabChange, positions, orders, resolved, onOpenMarket }: TraderActivityProps) {
  const unavailable = <EmptyState title="Live data unavailable">Positions and orders couldn't be read from Hyperliquid just now.</EmptyState>

  const counts: Record<TraderTab, number | null> = {
    all: positions === null ? null : positions.count + resolved.length,
    open: positions?.count ?? null,
    orders: orders?.length ?? null,
    resolved: resolved.length,
  }

  function scroll(table: ReactNode) {
    return <div className="max-lg:overflow-x-auto">{table}</div>
  }

  function openTable() {
    if (positions === null) return unavailable
    if (positions.items.length === 0) return <EmptyState title="No open positions">This trader holds no outcome contracts right now.</EmptyState>
    return scroll(
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead>Market</TableHead>
            <TableHead>Side</TableHead>
            <TableHead numeric>Contracts</TableHead>
            <TableHead numeric>Mark</TableHead>
            <TableHead numeric>Cost</TableHead>
            <TableHead numeric>Value</TableHead>
            <TableHead numeric>On hold</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.items.map((item) => (
            <TableRow key={item.coin} className="hover:bg-row-hover">
              <TableCell className="py-2">
                <MarketLink marketId={item.marketId} title={item.title} onOpenMarket={onOpenMarket} />
              </TableCell>
              <TableCell>
                <Badge>{item.sideLabel}</Badge>
              </TableCell>
              <TableCell numeric>{contracts(item.shares)}</TableCell>
              <TableCell numeric>{priceCents(item.price)}</TableCell>
              <TableCell numeric className="text-fg-2">
                {usd(item.entryNotional)}
              </TableCell>
              <TableCell numeric className="text-fg">
                {item.value === null ? <span className="font-sans text-sm text-fg-3">unpriced</span> : usd(item.value)}
              </TableCell>
              <TableCell numeric className="text-fg-3">
                {item.onHold > 0 ? contracts(item.onHold) : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>,
    )
  }

  function ordersTable() {
    if (orders === null) return unavailable
    if (orders.length === 0) return <EmptyState title="No open orders">This trader has no resting orders right now.</EmptyState>
    return scroll(
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead>Market</TableHead>
            <TableHead>Order</TableHead>
            <TableHead numeric>Limit</TableHead>
            <TableHead numeric>Open / size</TableHead>
            <TableHead>Placed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => {
            const notes = [order.tif === 'Alo' ? 'post only' : null, order.reduceOnly ? 'reduce only' : null].filter(Boolean).join(' · ')
            return (
              <TableRow key={`${order.coin}-${order.placedAt}-${order.price}`} className="hover:bg-row-hover">
                <TableCell className="py-2">
                  <MarketLink marketId={order.marketId} title={order.title} onOpenMarket={onOpenMarket} />
                </TableCell>
                <TableCell>
                  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap">
                    <Badge variant={order.direction === 'buy' ? 'up' : 'down'}>
                      {order.direction === 'buy' ? 'Buy' : 'Sell'}
                      {order.sideLabel !== null ? ` ${order.sideLabel}` : ''}
                    </Badge>
                    {notes !== '' && <span className="text-sm text-fg-3">{notes}</span>}
                  </span>
                </TableCell>
                <TableCell numeric>{priceCents(order.price)}</TableCell>
                <TableCell numeric className="text-fg-2">
                  {contracts(order.size)}
                  {order.size !== order.originalSize && <span className="text-fg-3"> / {contracts(order.originalSize)}</span>}
                </TableCell>
                <TableCell>
                  <TimeCell ms={Date.parse(order.placedAt)} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>,
    )
  }

  function resolvedRow(item: ResolvedMarket) {
    const result = RESULT[item.result]
    return (
      <TableRow key={`resolved-${item.marketId}`} className="hover:bg-row-hover">
        <TableCell className="py-2">
          <MarketLink marketId={item.marketId} title={item.title} onOpenMarket={onOpenMarket} />
        </TableCell>
        <TableCell>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Badge variant={result.variant}>{result.label}</Badge>
            <span className="text-sm text-fg-3">{item.settled ? 'settled' : 'sold'}</span>
          </span>
        </TableCell>
        <TableCell numeric>
          <Signed value={item.netPnl} />
        </TableCell>
        <TableCell numeric className="text-fg-2">
          {usd(item.volume)}
        </TableCell>
        <TableCell>
          <TimeCell ms={Date.parse(item.lastFillAt)} />
        </TableCell>
      </TableRow>
    )
  }

  function resolvedTable() {
    if (resolved.length === 0) return <EmptyState title="Nothing resolved">No market with realized PnL in this window.</EmptyState>
    return scroll(
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead>Market</TableHead>
            <TableHead>Result</TableHead>
            <TableHead numeric>Net PnL</TableHead>
            <TableHead numeric>Volume</TableHead>
            <TableHead>Last fill</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{resolved.map(resolvedRow)}</TableBody>
      </Table>,
    )
  }

  // Open positions first (they are "now"), then the window's resolved
  // markets, newest first.
  function allTable() {
    const open = positions?.items ?? []
    if (open.length === 0 && resolved.length === 0) {
      return positions === null ? unavailable : <EmptyState title="Nothing in this window">No open positions and no realized PnL in this window.</EmptyState>
    }
    return (
      <>
        {positions === null && <p className="px-4 pt-3 text-sm text-fg-3">Open positions are unavailable right now; resolved markets follow.</p>}
        {scroll(
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Market</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric>PnL / value</TableHead>
                <TableHead numeric>Volume</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {open.map((item) => (
                <TableRow key={`open-${item.coin}`} className="hover:bg-row-hover">
                  <TableCell className="py-2">
                    <MarketLink marketId={item.marketId} title={item.title} onOpenMarket={onOpenMarket} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Badge variant="selected">Open</Badge>
                      <span className="text-sm text-fg-3">{item.sideLabel}</span>
                    </span>
                  </TableCell>
                  <TableCell numeric className="text-fg">
                    {item.value === null ? <span className="font-sans text-sm text-fg-3">unpriced</span> : usd(item.value)}
                  </TableCell>
                  <TableCell numeric className="text-fg-3">
                    —
                  </TableCell>
                  <TableCell className="text-sm text-fg-3">now</TableCell>
                </TableRow>
              ))}
              {resolved.map(resolvedRow)}
            </TableBody>
          </Table>,
        )}
      </>
    )
  }

  const bodies: Record<TraderTab, () => ReactNode> = { all: allTable, open: openTable, orders: ordersTable, resolved: resolvedTable }

  return (
    <Tabs className="gap-0" value={tab} onValueChange={(value) => onTabChange(TRADER_TABS.find((item) => item === value) ?? 'all')}>
      <div className="overflow-x-auto px-4 pt-2">
        <TabsList aria-label="Trader activity" className="h-auto flex-wrap gap-y-0 sm:h-9 sm:min-w-max sm:flex-nowrap">
          {TRADER_TABS.map((item) => (
            <TabsTrigger key={item} value={item} className="px-1 focus-visible:-outline-offset-2">
              {TAB_LABELS[item]}
              {counts[item] !== null && (
                <span className={cn('font-mono text-sm tabular-nums', tab === item ? 'text-primary-text' : 'text-fg-3')}>
                  {counts[item]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {TRADER_TABS.map((item) => (
        <TabsContent key={item} value={item}>
          {item === tab && bodies[item]()}
        </TabsContent>
      ))}
    </Tabs>
  )
}

export default TraderActivity
