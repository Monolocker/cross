import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { Stat } from '@/components/ui/stat'
import { StatStrip } from '@/components/ui/stat-strip'
import { cn } from '@/lib/utils'
import { ApiError } from '../api/markets'
import { useTraderDashboard } from '../api/queries'
import { WINDOW_LABELS } from '../features/leaderboard/options'
import { marketHref } from '../features/markets/url'
import type { LeaderboardWindow } from '../types/leaderboard'
import { formatTime } from '../utils/format'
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
    <div className="flex flex-col gap-3">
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
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-xl font-semibold text-fg">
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
    <div className="mx-auto flex max-w-page flex-col gap-6 px-6 pt-6 pb-10">
      {header}
      {children}
    </div>
  )

  if (dashboard.isPending) {
    return shell(
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Loading this trader…</span>
        <Skeleton className="h-[92px] w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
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

  const data = dashboard.data
  const windowLabel = WINDOW_LABELS[data.window]
  const { stats, positions, biggestWin } = data
  const historyFrom = formatTime(data.historyFrom)
  const decided = stats.wins + stats.losses

  return shell(
    <>
      {!data.complete && (
        <Callout variant="warn" title={`History doesn't cover the ${windowLabel} window yet`}>
          {historyFrom !== null ? `Figures start ${historyFrom.utc}. ` : ''}This trader is left out of the {windowLabel} leaderboard
          until their history catches up.
        </Callout>
      )}
      {data.liveError !== null && (
        <Callout variant="warn" title="Positions and orders unavailable">
          {data.liveError}
        </Callout>
      )}

      <div className={cn('flex flex-col gap-6', dashboard.isPlaceholderData && 'opacity-stale transition-opacity')}>
        <StatStrip label={`Headline numbers, ${windowLabel}`} className="max-sm:grid-cols-1">
          <Stat
            label={`Net PnL · ${windowLabel}`}
            value={<Signed value={stats.netPnl} />}
            note={`after ${usd(stats.fees)} of fees`}
          />
          <Stat label={`Volume · ${windowLabel}`} value={usd(stats.volume)} note={`${stats.markets} markets`} />
          <Stat
            label={`Accuracy · ${windowLabel}`}
            value={stats.accuracy === null ? '—' : `${Math.round(stats.accuracy * 100)}%`}
            note={`${stats.wins} won of ${decided} with a result`}
          />
          <Stat
            label={`Biggest win · ${windowLabel}`}
            value={biggestWin === null ? '—' : <Signed value={biggestWin.netPnl} />}
            note={
              biggestWin === null ? (
                'no winning market yet'
              ) : (
                <a
                  href={marketHref(biggestWin.marketId)}
                  className="line-clamp-1 rounded-control text-primary-text underline-offset-4 hover:underline"
                  title={biggestWin.title ?? undefined}
                  onClick={(event) => {
                    if (isModifiedClick(event)) return
                    event.preventDefault()
                    onOpenMarket(biggestWin.marketId)
                  }}
                >
                  {biggestWin.title ?? `Market #${biggestWin.marketId}`} →
                </a>
              )
            }
          />
        </StatStrip>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Panel aria-labelledby="trader-pnl-heading">
            <PanelHeader>
              <PanelTitle id="trader-pnl-heading">Cumulative PnL · {windowLabel}</PanelTitle>
              <span className="text-sm text-fg-3">realized, after fees</span>
            </PanelHeader>
            <PanelBody>
              <TraderPnlChart series={data.pnlSeries} timeWindow={data.window} />
            </PanelBody>
          </Panel>

          <Panel aria-labelledby="trader-stats-heading">
            <PanelHeader>
              <PanelTitle id="trader-stats-heading">Stats · {windowLabel}</PanelTitle>
            </PanelHeader>
            <PanelBody className="flex flex-col gap-3">
              <dl className="flex flex-col divide-y divide-line-soft text-base">
                {[
                  ['Gross PnL', <Signed key="g" value={stats.grossPnl} />],
                  ['Fees', usd(stats.fees)],
                  ['Wins', stats.wins],
                  ['Losses', stats.losses],
                  ['Open positions', positions === null ? '—' : positions.count],
                  [
                    'Positions value',
                    positions === null ? (
                      '—'
                    ) : (
                      <span key="v">
                        {usd(positions.value)}
                        {positions.unpriced > 0 && <span className="font-sans text-sm text-fg-3"> + {positions.unpriced} unpriced</span>}
                      </span>
                    ),
                  ],
                  [
                    'Biggest position',
                    <span key="b" title={positions?.biggest ? `${positions.biggest.title} · ${positions.biggest.sideLabel}` : undefined}>
                      {positions === null ? '—' : usd(positions.biggest?.value ?? 0)}
                    </span>,
                  ],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex items-baseline justify-between gap-4 py-1.5">
                    <dt className="text-fg-3">{label}</dt>
                    <dd className="font-mono text-fg tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-fg-3">Realized PnL after fees. Positions and orders are live.</p>
            </PanelBody>
          </Panel>
        </div>

        <Panel aria-label="Activity" className="overflow-clip">
          <TraderActivity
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
