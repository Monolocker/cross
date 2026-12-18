import type { EventReference } from './ticket/eventReference'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel } from '@/components/ui/panel'
import { Select, type SelectOption } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Stat } from '@/components/ui/stat'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { applyFilters, filterOptions, positionRows, sortByValue, type RowKey } from '../features/trading/account'
import { readAgent } from '../features/trading/agentStore'
import type { Network } from '../features/trading/client'
import { outcomeCoin } from '../features/trading/history'
import type { OutcomePosition } from '../features/trading/positions'
import {
  fetchBookTop,
  useOpenOutcomeOrders,
  useOutcomeFills,
  useOutcomeMarks,
  useOutcomeOrderHistory,
  useOutcomePositions,
  useTestnetOutcomes,
} from '../features/trading/queries'
import { toTestnetOutcomes } from '../features/trading/testnetMarkets'
import { readableTitle } from './market/historyLabels'
import { useHistoryLabels } from './market/useHistoryLabels'
import type { BookTop } from '../features/trading/ticket'
import { walletErrorMessage } from '../features/wallet/eip1193'
import OrderTicket from './OrderTicket'
import { OrderHistoryTable, TradeHistoryTable } from './portfolio/HistoryTables'
import OpenOrdersTable, { type OpenOrderRow } from './portfolio/OpenOrdersTable'
import PositionsTable from './portfolio/PositionsTable'
import SellDialog, { type Closing } from './portfolio/SellDialog'
import { tone, TONE_TEXT, usd } from './portfolio/format'
import { positionTotals } from './portfolio/positionTotals'
import NetworkBadge from './shell/NetworkBadge'
import { portfolioHref, readPortfolioTab, type PortfolioTab } from './shell/location'

interface ReferenceProps {
  reference?: EventReference
  onReturn: () => void
  onDismiss: () => void
}

function connectionTarget(root: ParentNode) {
  return (
    root.querySelector<HTMLElement>('[data-connect] button:not(:disabled)') ?? root.querySelector<HTMLElement>('[data-connect]')
  )
}

function ReferenceLine({ reference, onReturn, onDismiss }: ReferenceProps) {
  if (!reference) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-primary-tint px-4 py-3">
      <div className="min-w-0 basis-full sm:flex-1">
        <p className="font-medium wrap-anywhere">{reference.question}</p>
        <p className="mt-1 text-sm text-fg-2">
          Mainnet reference · {reference.sideLabel} · <span className="font-mono tabular-nums">{reference.sizeText || '—'}</span>{' '}
          contracts <span className="ml-2 text-warn-text">No verified Testnet match</span>
        </p>
      </div>
      <Button size="sm" onClick={onReturn}>
        Return to Event
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          onDismiss()
          requestAnimationFrame(() =>
            (document.querySelector<HTMLElement>('#order-ticket summary') ?? connectionTarget(document))?.focus(),
          )
        }}
      >
        Dismiss
      </Button>
    </div>
  )
}

interface AccountPageProps extends ReferenceProps {
  network: Network
  master: string | null // the connected wallet; null when none
  onOpenSettings: () => void
  // The header's wallet control, offered again when no wallet is connected.
  connect: ReactNode
}

function Header({ network }: { network: Network }) {
  return (
    <header className="flex items-center gap-3">
      <h1 className="text-xl font-bold tracking-[-0.01em]">Portfolio</h1>
      <NetworkBadge network={network} />
    </header>
  )
}

// The Portfolio page (29.1; on the design system since M6): stats, then
// tabs (Positions, Open orders, Trade history, Order history, the tab in
// the URL) with Side and Market filters over one table. Testnet until
// mainnet trading.
function AccountPage({ network, master, onOpenSettings, connect, ...handoff }: AccountPageProps) {
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!handoff.reference) return
    const root = page.current
    if (!root) return
    const target =
      master === null ? connectionTarget(root) : root.querySelector<HTMLElement>('#order-ticket input[role="combobox"]')
    target?.focus({ preventScroll: true })
    if (master === null) target?.scrollIntoView({ block: 'center' })
    else root.querySelector('#order-ticket')?.scrollIntoView({ block: 'start' })
  }, [handoff.reference, master])
  if (master === null) {
    return (
      <div ref={page} className="mx-auto flex max-w-page flex-col gap-4 px-6 pt-4 pb-10">
        <Header network={network} />
        <Panel>
          <ReferenceLine {...handoff} />
          <EmptyState
            title="Connect a wallet"
            action={
              <div data-connect="" tabIndex={-1}>
                {connect}
              </div>
            }
          >
            {handoff.reference && 'Connect to choose a separate Testnet outcome. '}
            See your {network.name} positions, open orders, trades and order history. Connecting shares your address; nothing is
            signed.
          </EmptyState>
        </Panel>
      </div>
    )
  }
  return (
    <div ref={page}>
      <AccountView {...handoff} key={`${network.name}:${master}`} network={network} master={master} onOpenSettings={onOpenSettings} />
    </div>
  )
}

interface AccountViewProps extends ReferenceProps {
  network: Network
  master: string
  onOpenSettings: () => void
}

const TAB_LABELS: Record<PortfolioTab, string> = {
  positions: 'Positions',
  orders: 'Open orders',
  trades: 'Trade history',
  history: 'Order history',
}

const EMPTY: Record<PortfolioTab, { title: string; body: string }> = {
  positions: { title: 'No open positions', body: 'Outcome contracts you hold show here. Place an order below to open one.' },
  orders: { title: 'No open orders', body: 'Limit orders resting on the book show here until they fill or you cancel them.' },
  trades: { title: 'No outcome trades yet', body: 'Every fill on an outcome market shows here, newest first.' },
  history: { title: 'No outcome orders yet', body: 'Every outcome order and how it ended shows here, newest first.' },
}

const FOOTERS: Record<PortfolioTab, string> = {
  positions: 'Values use the mark price. PnL is before fees.',
  orders: 'Value is the limit price times the contracts still open.',
  trades: "History is Hyperliquid's latest 2,000 entries. Closed PnL is before fees.",
  history: "History is Hyperliquid's latest 2,000 entries.",
}

const ALL = 'all' // Radix Select reserves "" for "no value"

function LoadingRows() {
  return (
    <div className="flex flex-col gap-3 px-4 py-4" role="status" aria-label="Loading">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-4">
          <Skeleton className="h-9 flex-[3]" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 flex-1" />
        </div>
      ))}
    </div>
  )
}

function AccountView({ network, master, onOpenSettings, ...handoff }: AccountViewProps) {
  const queryClient = useQueryClient()
  const outcomes = useTestnetOutcomes()
  const positions = useOutcomePositions(network, master)
  const marks = useOutcomeMarks(network)
  const openOrders = useOpenOutcomeOrders(network, master)
  const fills = useOutcomeFills(network, master)
  const orderHistory = useOutcomeOrderHistory(network, master)
  const ticket = useRef<HTMLDetailsElement>(null)
  const [ticketOpen, setTicketOpen] = useState(false)
  useEffect(() => {
    if (handoff.reference && ticket.current) ticket.current.open = true
  }, [handoff.reference])
  const [tab, setTab] = useState<PortfolioTab>(() => readPortfolioTab(window.location.search))
  const [side, setSide] = useState<string | null>(null)
  const [market, setMarket] = useState<number | null>(null)
  const [descending, setDescending] = useState(true)
  const [slippage, setSlippage] = useState('') // chosen per visit; 0.05 is only suggested
  const [closing, setClosing] = useState<Closing | null>(null)

  // Back and Forward between Portfolio URLs bring their tab back.
  useEffect(() => {
    function handlePopState() {
      setTab(readPortfolioTab(window.location.search))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const orderRows: OpenOrderRow[] = (openOrders.data ?? []).flatMap((order) => {
    const coin = outcomeCoin(order.coin)
    return coin === null ? [] : [{ ...order, ...coin }]
  })
  const rowsByTab: Record<PortfolioTab, RowKey[] | undefined> = {
    positions: positions.data,
    orders: openOrders.data === undefined ? undefined : orderRows,
    trades: fills.data,
    history: orderHistory.data,
  }
  const queries = { positions, orders: openOrders, trades: fills, history: orderHistory }
  const query = queries[tab]
  // Keep history metadata local to the account. Expired markets must
  // never enter the ticket's active outcome catalogue.
  const active = network.isMainnet ? [] : (outcomes.data ?? [])
  const known = new Set(active.filter((row) => readableTitle(row.label)).map((row) => row.id))
  const rows = rowsByTab[tab] ?? []
  const missing = outcomes.isPending && !network.isMainnet ? [] : rows.filter((row) => !known.has(row.outcomeId))
  const historical = useHistoryLabels(network.isMainnet ? 'mainnet' : 'testnet', missing.map((row) => String(row.outcomeId)))
  const names = historical.size ? [...toTestnetOutcomes([...historical.values()]), ...active] : active
  const options = filterOptions(rows, names)

  function chooseTab(next: PortfolioTab) {
    setTab(next)
    setSide(null) // each tab offers its own sides and markets
    setMarket(null)
    // The tab is a place, not a history step: Back leaves Portfolio.
    window.history.replaceState(null, '', portfolioHref(next, window.location.pathname))
  }

  // Clear filters disappears after use.
  // Hand focus to the first filter so it never falls to the page.
  const filterRow = useRef<HTMLDivElement>(null)
  function focusFilters() {
    requestAnimationFrame(() => filterRow.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus())
  }

  function clearFilters() {
    setSide(null)
    setMarket(null)
    focusFilters()
  }

  // Sell and Close all open the dialog from state, so focus goes back to
  // whichever opened it by hand (or to the Positions tab if that row is
  // gone after a sale).
  const opener = useRef<HTMLElement | null>(null)
  function closeDialog() {
    setClosing(null)
    requestAnimationFrame(() => {
      const target = opener.current?.isConnected
        ? opener.current
        : document.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
      target?.focus()
    })
  }

  // Books are fetched when Sell is clicked, then held in state: the
  // dialog shows, and its Sell button signs, prices that do not move.
  async function loadBooks(targets: OutcomePosition[]) {
    try {
      const entries = await Promise.all(
        targets.map(
          async (position) =>
            [position.coin, await fetchBookTop(queryClient, network, position.coin)] as [string, BookTop | null],
        ),
      )
      setClosing((current) => current && { ...current, books: new Map(entries), fetchedAt: Date.now(), error: null })
    } catch (exc) {
      setClosing((current) => current && { ...current, error: walletErrorMessage(exc) })
    }
  }

  function openClose(targets: OutcomePosition[]) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setClosing({ positions: targets, books: null, fetchedAt: null, error: null })
    void loadBooks(targets)
  }

  const hasKey = readAgent(network, master) !== null
  const positionTable = sortByValue(positionRows(applyFilters(positions.data ?? [], side, market, names), marks.data), descending)
  const sellable = positionTable.filter((row) => row.available > 0)
  const filtered = {
    positions: positionTable,
    orders: applyFilters(orderRows, side, market, names),
    trades: applyFilters(fills.data ?? [], side, market, names),
    history: applyFilters(orderHistory.data ?? [], side, market, names),
  }
  const shown = filtered[tab].length

  // Headline numbers cover every position, whatever the filters.
  const totals = positionTotals(positions.isSuccess ? positionRows(positions.data, marks.data) : undefined)

  const sideOptions: SelectOption[] = [
    { value: ALL, label: 'All' },
    ...options.sides.map((name) => ({ value: name, label: name })),
  ]
  const marketOptions: SelectOption[] = [
    { value: ALL, label: 'All' },
    ...options.markets.map((item) => ({ value: String(item.id), label: item.name })),
  ]
  const filtering = side !== null || market !== null

  let body: ReactNode
  if (query.isPending) {
    body = <LoadingRows />
  } else if (query.isError) {
    body = (
      <div className="p-4">
        <Callout
          variant="error"
          role="alert"
          title={`Could not load your ${TAB_LABELS[tab].toLowerCase()} from ${network.name}.`}
        >
          <Button variant="secondary" size="sm" className="mt-2" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </Callout>
      </div>
    )
  } else if (shown === 0) {
    body = filtering ? (
      <EmptyState
        title="Nothing matches these filters"
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState title={EMPTY[tab].title}>{EMPTY[tab].body}</EmptyState>
    )
  } else if (tab === 'positions') {
    body = (
      <PositionsTable
        rows={positionTable}
        outcomes={names}
        descending={descending}
        onToggleSort={() => setDescending(!descending)}
        onSell={openClose}
      />
    )
  } else if (tab === 'orders') {
    body = <OpenOrdersTable network={network} master={master} rows={filtered.orders} outcomes={names} />
  } else if (tab === 'trades') {
    body = <TradeHistoryTable rows={filtered.trades} outcomes={names} />
  } else {
    body = <OrderHistoryTable rows={filtered.history} outcomes={names} />
  }

  // Key the native fold so dismissing the reference preserves the draft.
  const orderTicket = (
    <details
      key="portfolio-ticket"
      ref={ticket}
      id="order-ticket"
      onToggle={(event) => {
        if (event.target === event.currentTarget) setTicketOpen(event.currentTarget.open)
      }}
      className="group rounded-panel border border-line bg-surface"
    >
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 py-2 text-base font-bold text-fg outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden list-none hover:bg-row-hover rounded-panel">
        <ChevronRight
          className="size-4 shrink-0 text-fg-3 transition-transform duration-100 group-open:rotate-90 motion-reduce:transition-none"
          aria-hidden="true"
        />
        Place a {network.name} order
      </summary>
      <div className="space-y-4 border-t border-line p-4">
        <ReferenceLine {...handoff} />
        <OrderTicket
          open={ticketOpen}
          reference={handoff.reference}
          onOpenSettings={onOpenSettings}
          network={network}
          master={master}
        />
      </div>
    </details>
  )

  return (
    <div className="mx-auto flex max-w-page flex-col gap-4 px-6 pt-4 pb-10">
      <Header network={network} />
      {handoff.reference && orderTicket}

      <section aria-label="Portfolio totals" className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="flex flex-wrap gap-y-3 divide-x divide-line-strong">
          <Stat
            label="Positions value"
            className="pr-5 sm:pr-8"
            value={usd(totals.value)}
            muted={totals.value === null}
            note={
              positions.isError ? (
                'Positions unavailable'
              ) : totals.unpriced > 0 ? (
                <>
                  {totals.value !== null && '+ '}
                  <span className="font-mono tabular-nums">{totals.unpriced}</span> unpriced
                </>
              ) : positions.isPending ? (
                'Loading positions…'
              ) : (
                'At mark'
              )
            }
          />
          <Stat
            label="Unrealized PnL"
            className="pl-5 sm:pl-8"
            value={totals.pnl === null ? '—' : <span className={TONE_TEXT[tone(totals.pnl)]}>{usd(totals.pnl, true)}</span>}
            note="At mark, before fees"
          />
        </div>
        {!hasKey && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:ml-auto">
            <div>
              <p className="font-medium text-warn-text">No trading key in this tab</p>
              <p className="text-fg-3">Approve a key to trade or cancel orders.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={onOpenSettings}>
              Approve in Settings
            </Button>
          </div>
        )}
      </section>

      <Tabs value={tab} onValueChange={(value) => chooseTab(readPortfolioTab(`?tab=${value}`))} className="gap-3">
        <TabsList
          aria-label="Portfolio"
          className="h-auto flex-wrap gap-x-4 gap-y-0 max-[480px]:grid max-[480px]:grid-cols-2 max-[480px]:gap-x-1 sm:h-9"
        >
          {(Object.keys(TAB_LABELS) as PortfolioTab[]).map((item) => {
            const rows = rowsByTab[item]
            return (
              <TabsTrigger key={item} value={item} className="h-9 px-1 focus-visible:-outline-offset-2 sm:h-auto">
                {TAB_LABELS[item]}
                {rows !== undefined && (
                  <span className={cn('font-mono text-sm tabular-nums', tab === item ? 'text-primary-text' : 'text-fg-3')}>
                    {rows.length}
                  </span>
                )}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {(Object.keys(TAB_LABELS) as PortfolioTab[]).map((item) => (
          <TabsContent key={item} value={item} className="flex flex-col gap-3">
            <div ref={item === tab ? filterRow : undefined} className="flex flex-wrap items-center gap-2">
              <Select
                label="Side"
                value={side ?? ALL}
                options={sideOptions}
                disabled={options.sides.length === 0}
                className={side ? 'border-primary-line bg-primary-tint' : undefined}
                onValueChange={(value) => setSide(value === ALL ? null : value)}
              />
              <Select
                label="Market"
                value={market === null ? ALL : String(market)}
                options={marketOptions}
                disabled={options.markets.length === 0}
                className={cn(
                  'max-w-[min(420px,100%)] [&>span:nth-child(2)]:truncate',
                  market !== null && 'border-primary-line bg-primary-tint',
                )}
                onValueChange={(value) => setMarket(value === ALL ? null : Number(value))}
              />
              {filtering && (
                <Button variant="link" size="sm" className="h-auto" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
              {item === 'positions' && (positions.data?.length ?? 0) > 0 && (
                <Button
                  variant="secondary"
                  className="ml-auto"
                  disabled={sellable.length === 0}
                  title={sellable.length === 0 ? 'Nothing to sell: no contracts are available' : undefined}
                  onClick={() => openClose(sellable)}
                >
                  Close all
                  <span className="font-mono text-sm text-fg-3 tabular-nums">{sellable.length}</span>
                </Button>
              )}
            </div>

            <Panel className="overflow-clip">
              {body}
              {shown > 0 && !query.isPending && !query.isError && (
                <p className="border-t border-line px-4 py-2 text-sm text-fg-3">{FOOTERS[item]}</p>
              )}
            </Panel>
          </TabsContent>
        ))}
      </Tabs>

      {closing !== null && (
        <SellDialog
          key={closing.positions.map((position) => position.coin).join(',')}
          network={network}
          master={master}
          outcomes={names}
          closing={closing}
          slippage={slippage}
          onSlippage={setSlippage}
          onRefresh={() => void loadBooks(closing.positions)}
          onDone={closeDialog}
        />
      )}

      {!handoff.reference && orderTicket}
    </div>
  )
}

export default AccountPage
