import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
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
import type { BookTop } from '../features/trading/ticket'
import { walletErrorMessage } from '../features/wallet/eip1193'
import { formatMoney, formatUsd } from '../utils/format'
import ClosePanel, { type Closing } from './ClosePanel'
import { OrderHistoryTable, TradeHistoryTable } from './HistoryTables'
import OpenOrdersTable, { type OpenOrderRow } from './OpenOrdersTable'
import OrderTicket from './OrderTicket'
import PositionsTable from './PositionsTable'

interface AccountPageProps {
  network: Network
  master: string | null // the connected wallet; null when none
  onOpenSettings: () => void
}

type AccountTab = 'positions' | 'orders' | 'trades' | 'history'

function PageHead({ network }: { network: Network }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">Portfolio</h1>
        <p className="page-subtitle">
          Your HIP-4 outcome positions, orders and fills on {network.name}. Mainnet trading comes later.
        </p>
      </div>
      {!network.isMainnet && <span className="pill pill--warn">{network.name}</span>}
    </div>
  )
}

// The Portfolio page (29.1, redesigned): tabs (Positions, Open Orders,
// Trade History, Order History) with Side and Market filters, then one
// table. Testnet until mainnet trading (28.x).
function AccountPage({ network, master, onOpenSettings }: AccountPageProps) {
  if (master === null) {
    return (
      <div className="page">
        <PageHead network={network} />
        <div className="card card--padded empty-state">
          <h2>Connect a wallet</h2>
          <p className="muted">Connect a wallet to see your positions, open orders, trades and order history.</p>
        </div>
      </div>
    )
  }
  return <AccountView key={master} network={network} master={master} onOpenSettings={onOpenSettings} />
}

interface AccountViewProps {
  network: Network
  master: string
  onOpenSettings: () => void
}

function AccountView({ network, master, onOpenSettings }: AccountViewProps) {
  const queryClient = useQueryClient()
  const outcomes = useTestnetOutcomes()
  const positions = useOutcomePositions(network, master)
  const marks = useOutcomeMarks(network)
  const openOrders = useOpenOutcomeOrders(network, master)
  const fills = useOutcomeFills(network, master)
  const orderHistory = useOutcomeOrderHistory(network, master)
  const [tab, setTab] = useState<AccountTab>('positions')
  const [side, setSide] = useState<string | null>(null)
  const [market, setMarket] = useState<number | null>(null)
  const [descending, setDescending] = useState(true)
  const [slippage, setSlippage] = useState('') // chosen per visit; 0.05 is only suggested
  const [closing, setClosing] = useState<Closing | null>(null)

  const names = outcomes.data
  const orderRows: OpenOrderRow[] = (openOrders.data ?? []).flatMap((order) => {
    const coin = outcomeCoin(order.coin)
    return coin === null ? [] : [{ ...order, ...coin }]
  })
  const rowsByTab: Record<AccountTab, RowKey[]> = {
    positions: positions.data ?? [],
    orders: orderRows,
    trades: fills.data ?? [],
    history: orderHistory.data ?? [],
  }
  const options = filterOptions(rowsByTab[tab], names)
  const pending = { positions: positions.isPending, orders: openOrders.isPending, trades: fills.isPending, history: orderHistory.isPending }[tab]
  const failed = { positions: positions.isError, orders: openOrders.isError, trades: fills.isError, history: orderHistory.isError }[tab]

  function chooseTab(next: AccountTab) {
    setTab(next)
    setSide(null) // each tab offers its own sides and markets
    setMarket(null)
  }

  // Books are fetched in this click handler, then held in state: the
  // confirmation shows, and Confirm signs, prices that do not move.
  async function loadBooks(targets: OutcomePosition[]) {
    try {
      const entries = await Promise.all(
        targets.map(async (position) => [position.coin, await fetchBookTop(queryClient, network, position.coin)] as [string, BookTop | null]),
      )
      setClosing((current) => current && { ...current, books: new Map(entries), fetchedAt: Date.now(), error: null })
    } catch (exc) {
      setClosing((current) => current && { ...current, error: walletErrorMessage(exc) })
    }
  }

  function openClose(targets: OutcomePosition[]) {
    setClosing({ positions: targets, books: null, fetchedAt: null, error: null })
    void loadBooks(targets)
  }

  const hasKey = readAgent(network, master) !== null
  const positionTable = sortByValue(positionRows(applyFilters(positions.data ?? [], side, market, names), marks.data), descending)
  const tabs: { value: AccountTab; label: string; count: number | null }[] = [
    { value: 'positions', label: 'Positions', count: positions.data?.length ?? null },
    { value: 'orders', label: 'Open orders', count: openOrders.data === undefined ? null : orderRows.length },
    { value: 'trades', label: 'Trade history', count: null },
    { value: 'history', label: 'Order history', count: null },
  ]
  const shown = {
    positions: positionTable.length,
    orders: applyFilters(orderRows, side, market, names).length,
    trades: applyFilters(fills.data ?? [], side, market, names).length,
    history: applyFilters(orderHistory.data ?? [], side, market, names).length,
  }[tab]

  // Headline numbers cover every position, whatever the filters.
  const allPositions = positionRows(positions.data ?? [], marks.data)
  const values = allPositions.map((row) => row.value).filter((value): value is number => value !== null)
  const pnls = allPositions.map((row) => row.pnl).filter((value): value is number => value !== null)
  const totalValue = values.reduce((total, value) => total + value, 0)
  const totalPnl = pnls.reduce((total, value) => total + value, 0)
  const unpriced = allPositions.length - values.length

  return (
    <div className="page">
      <PageHead network={network} />

      {!hasKey && (
        <p className="callout callout--warn account-callout">
          No trading key in this tab: you can see everything, but selling or canceling needs one.{' '}
          <button type="button" className="link-button" onClick={onOpenSettings}>
            Approve one in Settings
          </button>
        </p>
      )}

      <div className="stats stats--flush">
        <div className="stat">
          <div className="stat-label">Positions value</div>
          <div className="stat-value">
            {positions.isPending ? '—' : formatMoney(totalValue)}
            {unpriced > 0 && <span className="stat-note">+ {unpriced} unpriced</span>}
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Unrealized PnL</div>
          <div className="stat-value">
            {positions.isPending || pnls.length === 0 ? (
              '—'
            ) : (
              <span className={totalPnl > 0 ? 'pnl pnl--up' : totalPnl < 0 ? 'pnl pnl--down' : 'pnl'}>{formatUsd(totalPnl)}</span>
            )}
            <span className="stat-note">at mark, before fees</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Open positions</div>
          <div className="stat-value">{positions.data?.length ?? '—'}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Open orders</div>
          <div className="stat-value">{openOrders.data === undefined ? '—' : orderRows.length}</div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Account">
        {tabs.map((item) => {
          const active = tab === item.value
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'tab tab--active' : 'tab'}
              onClick={() => chooseTab(item.value)}
            >
              {item.label}
              {item.count !== null && <span className="tab-count">{item.count}</span>}
            </button>
          )
        })}
      </div>

      <div className="filter-bar">
        <label className="select-field">
          Side
          <select value={side ?? ''} onChange={(event) => setSide(event.target.value === '' ? null : event.target.value)}>
            <option value="">All sides</option>
            {options.sides.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="select-field">
          Market
          <select
            value={market ?? ''}
            onChange={(event) => setMarket(event.target.value === '' ? null : Number(event.target.value))}
          >
            <option value="">All markets</option>
            {options.markets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {(side !== null || market !== null) && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setSide(null)
              setMarket(null)
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <section className="card legacy-dark account-card" aria-label="Account activity">
        {pending ? (
          <p className="card-message">Loading…</p>
        ) : failed ? (
          <p className="card-message card-message--error" role="alert">
            Could not load this from {network.name}.
          </p>
        ) : shown === 0 ? (
          <div className="empty-state">
            <p className="muted">
              {rowsByTab[tab].length === 0
                ? { positions: 'No open positions.', orders: 'No open orders.', trades: 'No outcome trades yet.', history: 'No outcome orders yet.' }[tab]
                : 'Nothing matches these filters.'}
            </p>
          </div>
        ) : tab === 'positions' ? (
          <PositionsTable
            rows={positionTable}
            outcomes={names}
            descending={descending}
            onToggleSort={() => setDescending(!descending)}
            onSell={openClose}
          />
        ) : tab === 'orders' ? (
          <OpenOrdersTable network={network} master={master} rows={applyFilters(orderRows, side, market, names)} outcomes={names} />
        ) : tab === 'trades' ? (
          <TradeHistoryTable rows={applyFilters(fills.data ?? [], side, market, names)} outcomes={names} />
        ) : (
          <OrderHistoryTable rows={applyFilters(orderHistory.data ?? [], side, market, names)} outcomes={names} />
        )}

        {tab === 'positions' && closing !== null && (
          <div className="account-close">
            <ClosePanel
              key={closing.positions.map((position) => position.coin).join(',')}
              network={network}
              master={master}
              outcomes={names}
              closing={closing}
              slippage={slippage}
              onSlippage={setSlippage}
              onRefresh={() => void loadBooks(closing.positions)}
              onDone={() => setClosing(null)}
            />
          </div>
        )}

        <div className="card-footer">
          <span>Values use the mark price; PnL and Closed PnL are before fees. History shows Hyperliquid&apos;s most recent 2000 entries.</span>
        </div>
      </section>

      {/* Until the ticket moves to market pages (28.2), new testnet orders are placed here. */}
      {/* M4: styled like the shared Fold, outside .legacy-dark (whose
          bare input rules would beat the ticket's utilities). A native
          details, not the Radix Fold, so a half-built order survives
          closing the fold. */}
      <details id="order-ticket" className="group mt-4 rounded-panel border border-line bg-surface">
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 py-2 text-lg font-semibold text-fg outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden list-none hover:bg-row-hover rounded-panel">
          <ChevronRight
            className="size-4 shrink-0 text-fg-3 transition-transform duration-100 group-open:rotate-90 motion-reduce:transition-none"
            aria-hidden="true"
          />
          Place a {network.name} order
        </summary>
        <div className="border-t border-line p-4">
          <OrderTicket key={`order-ticket:${master}`} network={network} master={master} />
        </div>
      </details>
    </div>
  )
}

export default AccountPage