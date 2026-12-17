import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelBody, PanelTitle } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { Stat } from '@/components/ui/stat'
import { cn } from '@/lib/utils'
import { ApiError } from '../api/markets'
import { useTraderDashboard } from '../api/queries'
import { WINDOW_LABELS } from '../features/leaderboard/options'
import { marketHref } from '../features/markets/url'
import type { LeaderboardWindow } from '../types/leaderboard'
import { formatTime } from '../utils/format'
import { missingTraderIds, withTraderLabels } from './market/historyLabels'
import { useHistoryLabels } from './market/useHistoryLabels'
import AddressChip from './AddressChip'
import TraderActivity from './TraderActivity'
import TraderPnlChart from './TraderPnlChart'
import WindowSwitch from './leaderboard/WindowSwitch'
import { tone, TONE_TEXT, usd } from './portfolio/format'
import { isModifiedClick, readTraderTab, viewHref, withTraderTab, type TraderTab } from './shell/location'

interface TraderDashboardProps {
  address: string
  timeWindow: LeaderboardWindow
  onWindowChange: (timeWindow: LeaderboardWindow) => void
  onClose: () => void
  onOpenMarket: (marketId: string) => void
}

function Signed({ value }: { value: number }) {
  return <span className={TONE_TEXT[tone(value)]}>{usd(value, true)}</span>
}

// One trader's HIP-4 dashboard (26.3; M7 decision 6): breadcrumb, the
// address as the title with the window switch, the headline numbers in a
// stat strip, the cumulative PnL chart beside the remaining stats, then
// the activity tabs (tab in the URL). Window figures come from stored
// fills; positions and orders are live.
function TraderDashboard({ address, timeWindow, onWindowChange, onClose, onOpenMarket }: TraderDashboardProps) {
  const dashboard = useTraderDashboard(address, timeWindow)
  const labels = useHistoryLabels('mainnet', missingTraderIds(dashboard.data))
  const [tab, setTab] = useState<TraderTab>(() => readTraderTab(window.location.search))

  // Back and Forward restore the tab the URL names.
  useEffect(() => {
    function handlePopState() {
      setTab(readTraderTab(window.location.search))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function chooseTab(next: TraderTab) {
    setTab(next)
    // A place, not a history step: Back leaves the dashboard.
    window.history.replaceState(null, '', withTraderTab(`${window.location.pathname}${window.location.search}`, next))
  }

  const header = (
    <div className="flex flex-col gap-1">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-3">
        <ol className="flex items-center gap-2">
          <li>
            <a
              href={viewHref('leaderboard', window.location.pathname)}
              className="rounded-control underline-offset-4 hover:text-fg hover:underline"
              onClick={(event) => {
                if (isModifiedClick(event)) return
                event.preventDefault()
                onClose()
              }}
            >
              Leaderboard
            </a>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg-2">
            Trader
          </li>
        </ol>
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold tracking-[-0.01em] text-fg">
            Trader <span className="sr-only">{address}</span>
          </h1>
          <AddressChip address={address} />
        </div>
        <WindowSwitch
          value={timeWindow}
          onChange={onWindowChange}
          windowStart={dashboard.data?.windowStart}
          shownWindow={dashboard.data?.window}
        />
      </header>
    </div>
  )

  const shell = (children: ReactNode) => (
    <div className="mx-auto flex max-w-page flex-col gap-4 px-6 pt-4 pb-10">
      {header}
      {children}
    </div>
  )

  if (dashboard.isPending) {
    return shell(
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Loading this trader…</span>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_332px]">
          <Skeleton className="h-[340px]" />
          <Skeleton className="h-[340px]" />
        </div>
      </div>,
    )
  }
  if (dashboard.isError && dashboard.data === undefined) {
    const notTracked = dashboard.error instanceof ApiError && dashboard.error.status === 404
    return shell(
      <Panel>
        {notTracked ? (
          <EmptyState
            title="Not a tracked trader"
            action={
              <Button variant="secondary" onClick={onClose}>
                Back to the Leaderboard
              </Button>
            }
          >
            This address isn't a trader Cross has seen on HIP-4. Traders appear once the trade stream sees them fill an outcome
            order.
          </EmptyState>
        ) : (
          <EmptyState
            title="Trader unavailable"
            action={
              <Button variant="secondary" onClick={() => void dashboard.refetch()}>
                Retry
              </Button>
            }
          >
            {dashboard.error.message}
          </EmptyState>
        )}
      </Panel>,
    )
  }

  const data = withTraderLabels(dashboard.data, labels)
  const windowLabel = WINDOW_LABELS[data.window]
  const { stats, positions, biggestWin } = data
  const historyFrom = formatTime(data.historyFrom)

  return shell(
    <>
      {!data.complete && (
        <Callout variant="warn" title={`History doesn't cover the ${windowLabel} window yet`}>
          {historyFrom !== null ? `Figures start ${historyFrom.utc}${historyFrom.local ? ` (${historyFrom.local})` : ''}. ` : ''}
          This trader is left out of the {windowLabel} leaderboard until their history catches up.
        </Callout>
      )}
      {data.liveError !== null && (
        <Callout variant="warn" title="Positions and orders unavailable">
          {data.liveError}
        </Callout>
      )}

      <div className={cn('flex flex-col gap-4', dashboard.isPlaceholderData && 'opacity-stale transition-opacity')}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_332px]">
          <Panel aria-label={`Cumulative realized PnL · ${windowLabel}`} className="min-w-0">
            <PanelBody>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <Stat
                  label={`Net PnL · ${windowLabel}`}
                  value={<Signed value={stats.netPnl} />}
                  note="Cumulative realized PnL after fees"
                />
                <div className="flex flex-wrap gap-6">
                  <Stat
                    size="md"
                    label="Volume"
                    value={usd(stats.volume)}
                    note={
                      <>
                        <span className="font-mono tabular-nums">{stats.markets}</span> markets
                      </>
                    }
                  />
                  <Stat
                    size="md"
                    label="Accuracy"
                    value={stats.accuracy === null ? '—' : `${Math.round(stats.accuracy * 100)}%`}
                    note={
                      <>
                        <span className="font-mono tabular-nums">{stats.wins}</span> won ·{' '}
                        <span className="font-mono tabular-nums">{stats.losses}</span> lost
                      </>
                    }
                  />
                </div>
              </div>
              <TraderPnlChart key={data.window} series={data.pnlSeries} timeWindow={data.window} height={230} />
            </PanelBody>
          </Panel>
          <Panel aria-labelledby="trader-stats-heading" className="flex min-w-0 flex-col">
            <div className="p-4">
              <PanelTitle id="trader-stats-heading" className="text-base">
                Realized · {windowLabel}
              </PanelTitle>
              <dl className="mt-2 space-y-1.5">
                <div className="flex justify-between">
                  <dt className="text-fg-3">Gross PnL</dt>
                  <dd className="font-mono tabular-nums">
                    <Signed value={stats.grossPnl} />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-3">Fees</dt>
                  <dd className="font-mono tabular-nums">{usd(stats.fees)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-3">Biggest win</dt>
                  <dd className="font-mono tabular-nums">{biggestWin === null ? '—' : <Signed value={biggestWin.netPnl} />}</dd>
                </div>
              </dl>
              {biggestWin && (
                <a
                  href={marketHref(biggestWin.marketId)}
                  className="mt-1 block rounded-control text-sm text-primary-text underline-offset-4 hover:underline wrap-anywhere"
                  onClick={(event) => {
                    if (isModifiedClick(event)) return
                    event.preventDefault()
                    onOpenMarket(biggestWin.marketId)
                  }}
                >
                  {biggestWin.title ?? `Market #${biggestWin.marketId}`} →
                </a>
              )}
            </div>
            <div className="border-t border-line p-4">
              <h3 className="font-medium">Live positions and orders</h3>
              <dl className="mt-2 space-y-1.5">
                {[
                  ['Open positions', positions?.count ?? '—'],
                  [
                    'Positions value',
                    positions === null ? (
                      '—'
                    ) : (
                      <span key="v">
                        {usd(positions.value)}
                        {positions.unpriced > 0 && (
                          <span className="text-sm text-fg-3">
                            {' '}
                            + {positions.unpriced} <span className="font-sans">unpriced</span>
                          </span>
                        )}
                      </span>
                    ),
                  ],
                  [
                    'Biggest position',
                    <span
                      key="b"
                      title={positions?.biggest ? `${positions.biggest.title} · ${positions.biggest.sideLabel}` : undefined}
                    >
                      {positions === null ? '—' : usd(positions.biggest?.value ?? 0)}
                    </span>,
                  ],
                  ['Open orders', data.orders?.length ?? '—'],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex items-baseline justify-between gap-3">
                    <dt className="text-fg-3">{label}</dt>
                    <dd className="text-right font-mono tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Panel>
        </div>
        <Panel aria-label="Activity" className="overflow-clip">
          <TraderActivity
            key={`${address}-${data.window}`}
            tab={tab}
            onTabChange={chooseTab}
            positions={positions}
            orders={data.orders}
            resolved={data.resolved}
            onOpenMarket={onOpenMarket}
          />
        </Panel>
      </div>
    </>,
  )
}

export default TraderDashboard
