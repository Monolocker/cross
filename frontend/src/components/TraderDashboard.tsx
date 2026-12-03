import { ApiError } from '../api/markets'
import { useTraderDashboard } from '../api/queries'
import { WINDOWS, WINDOW_LABELS } from '../features/leaderboard/options'
import type { LeaderboardWindow } from '../types/leaderboard'
import { formatMoney, formatTime, formatUsd } from '../utils/format'
import TraderActivity from './TraderActivity'
import TraderAddress from './TraderAddress'
import TraderPnlChart from './TraderPnlChart'

function pnlClass(value: number): string {
  if (value > 0) return 'pnl pnl--up'
  if (value < 0) return 'pnl pnl--down'
  return 'pnl'
}

interface TraderDashboardProps {
  address: string
  timeWindow: LeaderboardWindow
  onWindowChange: (timeWindow: LeaderboardWindow) => void
  onClose: () => void
  onOpenMarket: (marketId: string) => void
}

// One trader's HIP-4 dashboard (Milestone 26.3, redesigned): headline
// numbers on top, the PnL chart beside the remaining stats, then the
// activity tabs. Window figures come from stored fills; positions and
// orders are live.
function TraderDashboard({ address, timeWindow, onWindowChange, onClose, onOpenMarket }: TraderDashboardProps) {
  const dashboard = useTraderDashboard(address, timeWindow)
  const windowLabel = WINDOW_LABELS[timeWindow]

  const header = (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="breadcrumb-link" onClick={onClose}>
          Leaderboard
        </button>
        <span aria-hidden="true">/</span>
        <span className="breadcrumb-current">Trader</span>
      </nav>
      <div className="ev-head">
        <div className="ev-head-main">
          <h1 className="ev-title">Trader</h1>
          <div className="meta-chips legacy-dark">
            <TraderAddress address={address} />
          </div>
        </div>
        <div className="segmented" role="group" aria-label="Window">
          {WINDOWS.map((option) => (
            <button
              key={option}
              type="button"
              className={option === timeWindow ? 'segmented-item segmented-item--active' : 'segmented-item'}
              aria-pressed={option === timeWindow}
              onClick={() => onWindowChange(option)}
            >
              {WINDOW_LABELS[option]}
            </button>
          ))}
        </div>
      </div>
    </>
  )

  if (dashboard.isPending) {
    return (
      <div className="page ev">
        {header}
        <div className="card card--padded empty-state">
          <p className="muted">Loading this trader…</p>
        </div>
      </div>
    )
  }
  if (dashboard.isError && dashboard.data === undefined) {
    const notTracked = dashboard.error instanceof ApiError && dashboard.error.status === 404
    return (
      <div className="page ev">
        {header}
        <div className="card card--padded empty-state">
          <h2>{notTracked ? 'Not a tracked trader' : 'Trader unavailable'}</h2>
          <p className="muted">
            {notTracked ? "This address isn't a trader this app has seen on HIP-4." : dashboard.error.message}
          </p>
        </div>
      </div>
    )
  }

  const data = dashboard.data
  const { stats, positions, biggestWin } = data
  const historyFrom = formatTime(data.historyFrom)
  const decided = stats.wins + stats.losses

  return (
    <div className="page ev">
      {header}

      {!data.complete && (
        <p className="callout callout--warn ev-banner">
          This trader's stored fills don't fully cover the {windowLabel} window yet
          {historyFrom !== null ? `; figures start ${historyFrom.utc}` : ''}. They are left out of the {windowLabel} leaderboard
          until their history catches up.
        </p>
      )}
      {data.liveError !== null && (
        <p className="callout callout--warn ev-banner">Positions and orders unavailable: {data.liveError}</p>
      )}

      <div className={dashboard.isPlaceholderData ? 'updating' : undefined}>
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Net PnL · {windowLabel}</div>
            <div
              className="stat-value"
              title={`Realized, after ${formatMoney(stats.fees)} of fees (before fees: ${formatUsd(stats.grossPnl)})`}
            >
              <span className={pnlClass(stats.netPnl)}>{formatUsd(stats.netPnl)}</span>
              <span className="stat-note">after fees</span>
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">Volume · {windowLabel}</div>
            <div className="stat-value">
              {formatMoney(stats.volume)} <span className="stat-note">{stats.markets} markets</span>
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">Accuracy · {windowLabel}</div>
            <div className="stat-value">
              {stats.accuracy === null ? '—' : `${Math.round(stats.accuracy * 100)}%`}{' '}
              <span className="stat-note">
                {stats.wins} won of {decided} with a result
              </span>
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">Biggest win · {windowLabel}</div>
            <div className="stat-value">
              {biggestWin === null ? (
                '—'
              ) : (
                <>
                  <span className="pnl pnl--up">{formatMoney(biggestWin.netPnl)}</span>
                  <button type="button" className="stat-link" onClick={() => onOpenMarket(biggestWin.marketId)}>
                    {biggestWin.title ?? `Market #${biggestWin.marketId}`} →
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="trader-layout">
          <section className="card card--padded legacy-dark" aria-labelledby="trader-pnl-heading">
            <h2 id="trader-pnl-heading" className="card-title">
              Cumulative PnL · {windowLabel}
            </h2>
            <TraderPnlChart series={data.pnlSeries} timeWindow={timeWindow} />
          </section>

          <section className="card card--padded" aria-labelledby="trader-stats-heading">
            <h2 id="trader-stats-heading" className="rail-title">
              Stats · {windowLabel}
            </h2>
            <dl className="kv kv--stats">
              <div>
                <dt>Gross PnL</dt>
                <dd className={pnlClass(stats.grossPnl)}>{formatUsd(stats.grossPnl)}</dd>
              </div>
              <div>
                <dt>Fees</dt>
                <dd>{formatMoney(stats.fees)}</dd>
              </div>
              <div>
                <dt>Wins</dt>
                <dd>{stats.wins}</dd>
              </div>
              <div>
                <dt>Losses</dt>
                <dd>{stats.losses}</dd>
              </div>
              <div>
                <dt>Open positions</dt>
                <dd>{positions === null ? '—' : positions.count}</dd>
              </div>
              <div>
                <dt>Positions value</dt>
                <dd>
                  {positions === null ? '—' : formatMoney(positions.value)}
                  {positions !== null && positions.unpriced > 0 && (
                    <span className="muted"> + {positions.unpriced} unpriced</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Biggest position</dt>
                <dd title={positions?.biggest ? `${positions.biggest.title} · ${positions.biggest.sideLabel}` : undefined}>
                  {positions === null ? '—' : formatMoney(positions.biggest?.value ?? 0)}
                </dd>
              </div>
            </dl>
            <p className="rail-note">Realized PnL after fees. Positions and orders are live.</p>
          </section>
        </div>

        <section className="card card--padded legacy-dark trader-activity-card" aria-label="Activity">
          <TraderActivity positions={positions} orders={data.orders} resolved={data.resolved} onOpenMarket={onOpenMarket} />
        </section>
      </div>
    </div>
  )
}

export default TraderDashboard