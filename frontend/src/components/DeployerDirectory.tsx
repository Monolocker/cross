import { useDeployers } from '../api/queries'
import { categoryLabel, venueLabel } from '../features/markets/discovery'
import { formatUsdVolume } from '../features/markets/discoverView'
import type { DeployerStats, QualityCounts } from '../types/deployer'
import { formatTime, shortAddress } from '../utils/format'

const QUALITY_SEGMENTS: { key: keyof QualityCounts; label: string }[] = [
  { key: 'tight', label: 'tight' },
  { key: 'wide', label: 'wide' },
  { key: 'unreliable', label: 'unreliable' },
  { key: 'unknown', label: 'unchecked' },
]

const COLUMNS = 8
const SKELETON_ROWS = 6

// One horizontal bar split into the 18.3 book-quality classes, each
// segment as wide as its share of the deployer's markets.
function QualityBar({ quality, total }: { quality: QualityCounts; total: number }) {
  if (total === 0) {
    return null
  }
  return (
    <span className="quality-bar" aria-hidden="true">
      {QUALITY_SEGMENTS.map(({ key }) =>
        quality[key] > 0 ? (
          <span
            key={key}
            className={`quality-bar-segment quality-bar-segment--${key}`}
            style={{ width: `${(quality[key] / total) * 100}%` }}
          />
        ) : null,
      )}
    </span>
  )
}

interface DeployerRowProps {
  stats: DeployerStats
  isActive: boolean
  onSelect: (venue: string) => void
}

function DeployerRow({ stats, isActive, onSelect }: DeployerRowProps) {
  const label = venueLabel(stats.venue)
  const legend = QUALITY_SEGMENTS.filter(({ key }) => stats.bookQuality[key] > 0)
    .map(({ key, label: name }) => `${stats.bookQuality[key]} ${name}`)
    .join(' · ')
  // Largest categories first; three is enough for a row.
  const categories = Object.entries(stats.categories)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
  const nextEvent = formatTime(stats.nextEventAt)

  return (
    // The whole row shows this deployer's markets in Discover (20.1b).
    // The name is a real button, so the keyboard reaches it; its click
    // bubbles up to the row's handler.
    <tr className={isActive ? 'dt-row dt-row--active' : 'dt-row'} onClick={() => onSelect(stats.venue)}>
      <td className="dt-market">
        <button type="button" className="dt-title" aria-label={`Show ${label} markets in Discover`}>
          {label}
        </button>
        <div className="dt-meta">
          <span className="mono" title={stats.address ?? undefined}>
            {stats.address !== null ? shortAddress(stats.address) : 'protocol'}
          </span>
          {stats.operatorCount > 1 && <span>{stats.operatorCount} operators</span>}
          {isActive && <span className="tag tag--accent">Filtering Discover</span>}
        </div>
      </td>
      <td className="num mono">{stats.marketCount}</td>
      <td className="num mono">{stats.questionCount}</td>
      <td className="num mono">{formatUsdVolume(stats.volume24h)}</td>
      <td className="dt-quality" title={legend}>
        <QualityBar quality={stats.bookQuality} total={stats.marketCount} />
        <div className="dt-sub">{legend === '' ? '—' : legend}</div>
      </td>
      <td>
        <div className="cat-chips">
          {categories.map(([name, count]) => (
            <span key={name} className="cat-chip">
              {categoryLabel(name)} <b>{count}</b>
            </span>
          ))}
        </div>
      </td>
      <td className="num dt-closes" title={stats.nextEventAt ?? undefined}>
        {nextEvent === null ? <span className="muted">—</span> : nextEvent.utc}
      </td>
      <td className="dt-top">{stats.topMarketQuestion ?? <span className="muted">—</span>}</td>
    </tr>
  )
}

interface DeployerDirectoryProps {
  activeVenue: string | null
  onSelectVenue: (venue: string) => void
}

// The Deployers page (redesign of 20.1a): who lists HIP-4 markets,
// busiest first, as one table. Choosing a deployer filters Discover.
function DeployerDirectory({ activeVenue, onSelectVenue }: DeployerDirectoryProps) {
  const deployers = useDeployers()
  const rows = deployers.data ?? []
  const markets = rows.reduce((total, stats) => total + stats.marketCount, 0)
  const questions = rows.reduce((total, stats) => total + stats.questionCount, 0)
  const volume = rows.reduce((total, stats) => total + stats.volume24h, 0)
  const loaded = deployers.data !== undefined

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Deployers</h1>
          <p className="page-subtitle">Who lists HIP-4 markets, busiest first. Choose one to see its markets in Discover.</p>
        </div>
      </div>

      <div className="stats stats--flush">
        <div className="stat">
          <div className="stat-label">Deployers</div>
          <div className="stat-value">{loaded ? rows.length : '—'}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Open markets</div>
          <div className="stat-value">{loaded ? markets : '—'}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Questions</div>
          <div className="stat-value">{loaded ? questions : '—'}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Volume · 24h</div>
          <div className="stat-value">{loaded ? formatUsdVolume(volume) : '—'}</div>
        </div>
      </div>

      <section className="card" aria-label="Deployers">
        {deployers.isPending ? (
          <div className="dt-skeleton" aria-label="Loading deployers">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <div key={index} className="skeleton-row">
                <span className="skeleton skeleton--wide" />
                <span className="skeleton" />
                <span className="skeleton skeleton--short" />
                <span className="skeleton skeleton--short" />
              </div>
            ))}
          </div>
        ) : deployers.isError ? (
          <div className="empty-state">
            <h2>Deployers unavailable</h2>
            <p className="muted">{deployers.error.message}</p>
          </div>
        ) : (
          <div className="dt-scroll">
            <table className="dt">
              <thead>
                <tr>
                  <th>Deployer</th>
                  <th className="num">Markets</th>
                  <th className="num">Questions</th>
                  <th className="num">Vol 24h</th>
                  <th>Book quality</th>
                  <th>Top categories</th>
                  <th className="num">Next event</th>
                  <th>Busiest market</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS} className="dt-empty">
                      No deployers with open markets right now.
                    </td>
                  </tr>
                ) : (
                  rows.map((stats) => (
                    <DeployerRow
                      key={stats.venue === '' ? '(hyperliquid)' : stats.venue}
                      stats={stats}
                      isActive={stats.venue === activeVenue}
                      onSelect={onSelectVenue}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="card-footer">
          <span>Book quality: green tight (≤2¢), amber wide (2–10¢), red unreliable, grey not checked yet.</span>
        </div>
      </section>
    </div>
  )
}

export default DeployerDirectory