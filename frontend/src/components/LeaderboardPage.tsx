import { Fragment, useState } from 'react'
import { useLeaderboard } from '../api/queries'
import { WINDOWS, WINDOW_LABELS } from '../features/leaderboard/options'
import type { LeaderboardRow, LeaderboardWindow } from '../types/leaderboard'
import { formatTime, formatUsd } from '../utils/format'
import { formatUsdVolume } from '../features/markets/discoverView'
import TraderAddress from './TraderAddress'

const COLUMNS = 8
const SKELETON_ROWS = 8

function pnlClass(value: number): string {
  if (value > 0) return 'pnl pnl--up'
  if (value < 0) return 'pnl pnl--down'
  return 'pnl'
}

// Markets with a result that ended up; null before any result.
function winRate(row: LeaderboardRow): string {
  const decided = row.wins + row.losses
  return decided === 0 ? '—' : `${Math.round((row.wins / decided) * 100)}%`
}

// Where the net PnL came from. Conversions (merges, splits, negations)
// are Hyperliquid's own accounting and can be large, so they are shown
// rather than folded silently into one number.
function RowDetails({ row }: { row: LeaderboardRow }) {
  return (
    <div className="lb-details">
      <div className="lb-breakdown">
        <span>
          Trading <b className={pnlClass(row.tradingPnl)}>{formatUsd(row.tradingPnl)}</b>
        </span>
        <span>
          Settlements <b className={pnlClass(row.settlementPnl)}>{formatUsd(row.settlementPnl)}</b>
        </span>
        <span>
          Conversions <b className={pnlClass(row.conversionPnl)}>{formatUsd(row.conversionPnl)}</b>
        </span>
        <span>
          Fees <b className="pnl pnl--down">{formatUsd(-row.fees)}</b>
        </span>
        <span>
          = Net <b className={pnlClass(row.netPnl)}>{formatUsd(row.netPnl)}</b>
        </span>
      </div>
      <p className="lb-details-note">
        Markets: {row.wins} won · {row.losses} lost · {row.markets - row.wins - row.losses} with nothing realized yet
      </p>
    </div>
  )
}

interface LeaderboardPageProps {
  timeWindow: LeaderboardWindow
  onWindowChange: (timeWindow: LeaderboardWindow) => void
  onSelectTrader: (address: string) => void
}

// The Leaderboard page (redesign of 23.4 / 26.1): the window toggle and
// the counts on top, the ranked table, and what the numbers do and do
// not cover in the rail. Replaces LeaderboardPanel + LeaderboardTable.
function LeaderboardPage({ timeWindow, onWindowChange, onSelectTrader }: LeaderboardPageProps) {
  const leaderboard = useLeaderboard(timeWindow)
  // One expanded row at a time, remembered by address, so it stays open
  // when the row moves after a refresh.
  const [expanded, setExpanded] = useState<string | null>(null)

  const data = leaderboard.data
  const start = formatTime(data?.windowStart ?? null)
  const updated = formatTime(data?.generatedAt ?? null)
  const failed = leaderboard.isError && data === undefined

  let body
  if (leaderboard.isPending) {
    body = (
      <div className="dt-skeleton" aria-label="Loading the leaderboard">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <div key={index} className="skeleton-row">
            <span className="skeleton skeleton--wide" />
            <span className="skeleton" />
            <span className="skeleton skeleton--short" />
            <span className="skeleton skeleton--short" />
          </div>
        ))}
      </div>
    )
  } else if (failed) {
    body = (
      <div className="empty-state">
        <h2>Leaderboard unavailable</h2>
        <p className="muted">{leaderboard.error.message}</p>
      </div>
    )
  } else if (data === undefined || data.rows.length === 0) {
    body = (
      <div className="empty-state">
        <h2>No ranked traders yet</h2>
        <p className="muted">No trader has complete outcome fills in this window yet.</p>
      </div>
    )
  } else {
    body = (
      // While a new window loads, the previous table stays on screen,
      // dimmed (keepPreviousData), instead of a blank page.
      <div className={leaderboard.isPlaceholderData ? 'dt-scroll dt-scroll--updating' : 'dt-scroll'}>
        <table className="dt">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Trader</th>
              <th className="num" aria-sort="descending">
                Net PnL ▾
              </th>
              <th className="num">Volume</th>
              <th className="num">Markets</th>
              <th className="num">W–L</th>
              <th className="num">Win rate</th>
              <th className="num">
                <span className="visually-hidden">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, index) => {
              const isOpen = expanded === row.address
              const rank = index + 1
              return (
                <Fragment key={row.address}>
                  <tr className={isOpen ? 'dt-row dt-row--static dt-row--open' : 'dt-row dt-row--static'}>
                    <td className="num">
                      <span className={rank <= 3 ? `rank rank--${rank}` : 'rank'}>{rank}</span>
                    </td>
                    <td>
                      <TraderAddress address={row.address} onOpen={onSelectTrader} />
                    </td>
                    <td className="num mono">
                      <span className={pnlClass(row.netPnl)}>{formatUsd(row.netPnl)}</span>
                    </td>
                    <td className="num mono">{formatUsdVolume(row.volume)}</td>
                    <td className="num mono">{row.markets}</td>
                    <td className="num mono">
                      {row.wins}–{row.losses}
                    </td>
                    <td className="num mono">{winRate(row)}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="link-button"
                        aria-expanded={isOpen}
                        onClick={() => setExpanded(isOpen ? null : row.address)}
                      >
                        {isOpen ? 'Hide' : 'Details'}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="dt-detail-row">
                      <td colSpan={COLUMNS}>
                        <RowDetails row={row} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Leaderboard</h1>
          <p className="page-subtitle">
            Realized PnL after fees on HIP-4 outcome markets · {WINDOW_LABELS[timeWindow]}
          </p>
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

      <div className="stats stats--flush">
        <div className="stat">
          <div className="stat-label">Ranked traders</div>
          <div className="stat-value">
            {data?.tradersRanked ?? '—'} <span className="stat-note">with fills in this window</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Left out</div>
          <div className="stat-value">
            {data?.tradersExcluded ?? '—'} <span className="stat-note">history incomplete</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Discovered</div>
          <div className="stat-value">
            {data?.tradersKnown ?? '—'} <span className="stat-note">seen on the trade stream</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Window starts</div>
          <div className="stat-value stat-value--text">
            {timeWindow === 'all' ? "Each trader's full history" : (start?.utc ?? '—')}
          </div>
        </div>
      </div>

      <div className="discover-layout">
        <section className="card discover-main legacy-dark" aria-label="Ranked traders">
          {body}
          <div className="card-footer">
            <span>
              {data !== undefined && data.rows.length > 0
                ? `Top ${data.rows.length} of ${data.tradersRanked} ranked traders`
                : ''}
            </span>
            {updated !== null && (
              <span className="live">
                Updated {updated.utc} <span className="live-dot-on" aria-hidden="true" />
              </span>
            )}
          </div>
        </section>

        <aside className="discover-rail">
          <section className="card card--padded">
            <h2 className="rail-title">How traders are ranked</h2>
            <ul className="rail-bullets">
              <li>HIP-4 outcome markets only: perp and spot fills are never stored.</li>
              <li>Ranked by realized PnL after fees. Open positions are not included.</li>
              <li>A market is a win when its net PnL in the window is above 0.</li>
              <li>Only traders this app has seen trading, and whose history is complete, are ranked.</li>
            </ul>
          </section>
          <section className="card card--padded">
            <h2 className="rail-title">Trader dashboards</h2>
            <p className="rail-note">
              Click an address for that trader's PnL chart, biggest win, accuracy and live positions.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default LeaderboardPage