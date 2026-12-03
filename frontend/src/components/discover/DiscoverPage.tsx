import { crossVenueView, dearestQuote, formatGap, VENUE_SHORT } from '../../features/markets/crossVenue'
import {
  CLOSE_FILTER_LABELS,
  CLOSE_FILTERS,
  countByVenue,
  countCloseBuckets,
  filterByCloseBucket,
  filterByVenue,
  isSortMode,
  listVenues,
  SORT_MODE_LABELS,
  SORT_MODES,
  sortEntries,
  venueLabel,
  type CloseFilter,
} from '../../features/markets/discovery'
import {
  CATEGORY_FILTERS,
  DEFAULT_DISCOVER_FILTERS,
  DISCOVER_TABS,
  type DiscoverFilters,
  type DiscoverTab,
} from '../../features/markets/discoverView'
import { entryMembers, groupEntries, type ListEntry } from '../../features/markets/grouping'
import { formatChange, isMoverEligible } from '../../features/markets/pricing'
import { countByTab, filterByTab } from '../../features/markets/tabs'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { formatPrice } from '../../utils/format'
import DiscoverTable from './DiscoverTable'

const RAIL_ITEMS = 5
const ALL_DEPLOYERS = '__all__'
const SKELETON_ROWS = 8

// Type predicate for the Closes <select>, same pattern as isSortMode.
function isCloseFilter(value: string): value is CloseFilter {
  return (CLOSE_FILTERS as readonly string[]).includes(value)
}

interface GapRow {
  market: OutcomeMarket
  gap: number
  span: string // "KS 37.0¢ → HL 39.0¢"
}

// Every outcome quoted on 2+ venues, largest gap first.
function gapRows(markets: OutcomeMarket[], elsewhereByMarket: Map<string, ElsewhereEntry[]>): GapRow[] {
  const rows: GapRow[] = []
  for (const market of markets) {
    const view = crossVenueView(market, elsewhereByMarket.get(market.id))
    const dearest = dearestQuote(view)
    if (view.gap === null || view.best === null || dearest === null) {
      continue
    }
    rows.push({
      market,
      gap: view.gap,
      span: `${VENUE_SHORT[view.best.venue]} ${formatPrice(view.best.ask)} → ${VENUE_SHORT[dearest.venue]} ${formatPrice(dearest.ask)}`,
    })
  }
  return rows.sort((a, b) => b.gap - a.gap)
}

function railTitle(market: OutcomeMarket): string {
  return market.parent !== null ? `${market.parent.title ?? market.question} — ${market.parent.outcomeLabel}` : market.question
}

interface DiscoverPageProps {
  markets: OutcomeMarket[]
  loading: boolean
  error: string | null
  updatedAt: number // when the market list last arrived (ms); 0 = never
  now: number
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  elsewhereError: string | null
  watchedIds: string[]
  filters: DiscoverFilters
  onFiltersChange: (patch: Partial<DiscoverFilters>) => void
  onRemoveUnlisted: (marketIds: string[]) => void
  onOpenMarket: (marketId: string) => void
}

// The redesign's landing page: tabs, filters, the market table and a
// rail with the largest price gaps and biggest movers.
//
// Pipeline (all derived on every render, like the old App):
//   category -> deployer -> close time (on outcomes) -> tab -> group -> sort
// Facet counts: each filter's options count the markets that pass the
// OTHER filters, so a count is what you get by picking that option.
function DiscoverPage({
  markets,
  loading,
  error,
  updatedAt,
  now,
  elsewhereByMarket,
  elsewhereError,
  watchedIds,
  filters,
  onFiltersChange,
  onRemoveUnlisted,
  onOpenMarket,
}: DiscoverPageProps) {
  const byCategory = filters.category === 'all' ? markets : filterByTab(markets, filters.category)
  const byDeployer = filterByVenue(byCategory, filters.deployer)
  const visible = filterByCloseBucket(byDeployer, filters.close, now)

  const categoryCounts = countByTab(filterByCloseBucket(filterByVenue(markets, filters.deployer), filters.close, now))
  const deployerCounts = countByVenue(filterByCloseBucket(byCategory, filters.close, now))
  const closeCounts = countCloseBuckets(byDeployer, now)
  // Option order comes from the full list so it doesn't jump around.
  const deployers = listVenues(markets)

  const visibleGaps = gapRows(visible, elsewhereByMarket)
  const watched = new Set(watchedIds)
  const unlistedWatched = loading ? [] : watchedIds.filter((id) => !markets.some((market) => market.id === id))

  let entries: ListEntry[]
  let emptyMessage = 'No markets match these filters.'
  if (filters.tab === 'gaps') {
    entries = visibleGaps.map((row): ListEntry => ({ kind: 'market', key: row.market.id, market: row.market }))
    emptyMessage = 'No outcome is quoted on two venues yet. Link a market to Polymarket or Kalshi from its Event page.'
  } else if (filters.tab === 'watchlist') {
    entries = sortEntries(groupEntries(visible.filter((market) => watched.has(market.id)), markets), filters.sort, now)
    emptyMessage = watchedIds.length === 0 ? 'No markets on your watchlist yet. Open a market and press Watch.' : emptyMessage
  } else {
    entries = sortEntries(groupEntries(visible, markets), filters.sort, now)
  }

  const shownOutcomes = entries.reduce((total, entry) => total + entryMembers(entry).length, 0)

  const tabCounts: Record<DiscoverTab, number> = {
    all: visible.length,
    gaps: visibleGaps.length,
    watchlist: watchedIds.length,
  }

  // The rail looks at every market, whatever the filters.
  const topGaps = gapRows(markets, elsewhereByMarket).slice(0, RAIL_ITEMS)
  const movers = markets
    .filter(isMoverEligible)
    .sort((a, b) => Math.abs(b.change24h ?? 0) - Math.abs(a.change24h ?? 0))
    .slice(0, RAIL_ITEMS)

  const filtered = filters.category !== 'all' || filters.deployer !== null || filters.close !== 'all'

  function clearFilters() {
    onFiltersChange({
      category: DEFAULT_DISCOVER_FILTERS.category,
      deployer: DEFAULT_DISCOVER_FILTERS.deployer,
      close: DEFAULT_DISCOVER_FILTERS.close,
    })
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Discover</h1>
          <p className="page-subtitle">
            {loading
              ? 'Loading markets…'
              : `${markets.length} open outcomes · ${elsewhereByMarket.size} linked to Polymarket or Kalshi · prices are market-implied, in cents`}
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Market views">
        {DISCOVER_TABS.map((tab) => {
          const active = filters.tab === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'tab tab--active' : 'tab'}
              onClick={() => onFiltersChange({ tab: tab.value })}
            >
              {tab.label}
              {!loading && (
                <span className={tab.value === 'gaps' ? 'tab-count tab-count--warn' : 'tab-count'}>{tabCounts[tab.value]}</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="filter-bar">
        <div className="chip-group" role="group" aria-label="Category">
          {CATEGORY_FILTERS.map((option) => {
            const active = filters.category === option.value
            const count = option.value === 'all' ? categoryCounts.trending : categoryCounts[option.value]
            return (
              <button
                key={option.value}
                type="button"
                className={active ? 'chip chip--active' : 'chip'}
                aria-pressed={active}
                disabled={!active && count === 0}
                onClick={() => onFiltersChange({ category: option.value })}
              >
                {option.label}
                {!loading && <span className="chip-count">{count}</span>}
              </button>
            )
          })}
        </div>

        <span className="filter-divider" aria-hidden="true" />

        <label className="select-field">
          Deployer
          <select
            value={filters.deployer ?? ALL_DEPLOYERS}
            onChange={(event) => onFiltersChange({ deployer: event.target.value === ALL_DEPLOYERS ? null : event.target.value })}
          >
            <option value={ALL_DEPLOYERS}>All deployers</option>
            {deployers.map((deployer) => (
              <option key={deployer} value={deployer}>
                {venueLabel(deployer)} ({deployerCounts.get(deployer) ?? 0})
              </option>
            ))}
          </select>
        </label>

        <label className="select-field">
          Closes
          <select
            value={filters.close}
            onChange={(event) => {
              if (isCloseFilter(event.target.value)) {
                onFiltersChange({ close: event.target.value })
              }
            }}
          >
            {CLOSE_FILTERS.map((option) => (
              <option key={option} value={option}>
                {CLOSE_FILTER_LABELS[option]} ({closeCounts[option]})
              </option>
            ))}
          </select>
        </label>

        {filtered && (
          <button type="button" className="link-button" onClick={clearFilters}>
            Clear filters
          </button>
        )}

        <label className="select-field select-field--end">
          Sort
          {filters.tab === 'gaps' ? (
            <select value="gap" disabled>
              <option value="gap">Biggest price gap</option>
            </select>
          ) : (
            <select
              value={filters.sort}
              onChange={(event) => {
                if (isSortMode(event.target.value)) {
                  onFiltersChange({ sort: event.target.value })
                }
              }}
            >
              {SORT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {SORT_MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          )}
        </label>
      </div>

      {filters.tab === 'watchlist' && unlistedWatched.length > 0 && (
        <p className="notice">
          {unlistedWatched.length} watched market{unlistedWatched.length === 1 ? ' is' : 's are'} no longer listed (settled or
          removed).{' '}
          <button type="button" className="link-button" onClick={() => onRemoveUnlisted(unlistedWatched)}>
            Remove {unlistedWatched.length === 1 ? 'it' : 'them'}
          </button>
        </p>
      )}

      <div className="discover-layout">
        <section className="card discover-main" aria-label="Markets">
          {error !== null ? (
            <div className="empty-state">
              <h2>Markets unavailable</h2>
              <p className="muted">{error}</p>
            </div>
          ) : loading ? (
            <div className="dt-skeleton" aria-label="Loading markets">
              {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <div key={index} className="skeleton-row">
                  <span className="skeleton skeleton--wide" />
                  <span className="skeleton" />
                  <span className="skeleton skeleton--short" />
                  <span className="skeleton skeleton--short" />
                </div>
              ))}
            </div>
          ) : (
            <DiscoverTable
              entries={entries}
              elsewhereByMarket={elsewhereByMarket}
              now={now}
              emptyMessage={emptyMessage}
              onOpenMarket={onOpenMarket}
            />
          )}
          <div className="card-footer">
            <span>
              {loading ? '' : `Showing ${shownOutcomes} outcomes · greyed prices have no usable order book · Hyperliquid asks come from a book check minutes old`}
            </span>
            {updatedAt > 0 && (
              <span className="live">
                Updated {new Date(updatedAt).toLocaleTimeString()} <span className="live-dot-on" aria-hidden="true" />
              </span>
            )}
          </div>
        </section>

        <aside className="discover-rail">
          <section className="card card--padded">
            <div className="rail-head">
              <h2 className="rail-title">Largest price gaps</h2>
              {topGaps.length > 0 && (
                <button type="button" className="link-button" onClick={() => onFiltersChange({ tab: 'gaps' })}>
                  See all
                </button>
              )}
            </div>
            {elsewhereError !== null ? (
              <p className="rail-note rail-note--error">Linked venues unavailable: {elsewhereError}</p>
            ) : topGaps.length === 0 ? (
              <p className="rail-note">No outcome is quoted on two venues yet.</p>
            ) : (
              <ol className="rail-list">
                {topGaps.map((row) => (
                  <li key={row.market.id}>
                    <button type="button" className="rail-item" onClick={() => onOpenMarket(row.market.id)}>
                      <span className="rail-item-text">
                        <span className="rail-item-title">{railTitle(row.market)}</span>
                        <span className="rail-item-sub">{row.span}</span>
                      </span>
                      <span className="rail-item-value rail-item-value--warn">+{formatGap(row.gap)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <p className="rail-note">
              Gap = dearest minus cheapest Yes ask across linked venues. ≈ marks comparable links, which can pay differently at the
              edges.
            </p>
          </section>

          <section className="card card--padded">
            <h2 className="rail-title">Biggest movers · 24h</h2>
            {movers.length === 0 ? (
              <p className="rail-note">No qualifying moves yet.</p>
            ) : (
              <ol className="rail-list">
                {movers.map((market) => {
                  const change = market.change24h ?? 0
                  return (
                    <li key={market.id}>
                      <button type="button" className="rail-item" onClick={() => onOpenMarket(market.id)}>
                        <span className="rail-item-text">
                          <span className="rail-item-title">{railTitle(market)}</span>
                        </span>
                        <span className={change > 0 ? 'rail-item-value up' : 'rail-item-value down'}>{formatChange(change)}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
            <p className="rail-note">Usable book and at least 1,000 contracts traded only.</p>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default DiscoverPage