import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { ActiveFilter, FilterChip } from '@/components/ui/filter-chip'
import { coverage, featuredMarkets } from './comparison'
import FeaturedComparison, { FeaturedSkeleton } from './FeaturedComparison'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { Select, type SelectOption } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { liveEventIds, useLiveEvents } from '../../api/liveEvents'
import { liveCandidates } from './live'
import { useSparklines } from '../../api/queries'
import { crossVenueView, dearestQuote, VENUE_SHORT } from '../../features/markets/crossVenue'
import {
  CLOSE_FILTER_LABELS,
  CLOSE_FILTERS,
  countByVenue,
  countCloseBuckets,
  filterByCloseBucket,
  filterByVenue,
  listVenues,
  sortEntries,
  venueLabel,
  type CloseFilter,
} from '../../features/markets/discovery'
import { CATEGORY_FILTERS, DEFAULT_DISCOVER_FILTERS, DISCOVER_TABS, type DiscoverTab } from '../../features/markets/discoverView'
import { entryMembers, groupEntries, type ListEntry } from '../../features/markets/grouping'
import { isMoverEligible } from '../../features/markets/pricing'
import { countByTab, filterByTab } from '../../features/markets/tabs'
import { useNow } from '../../hooks/useNow'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import ChangeValue from '../market/ChangeValue'
import { formatAsk } from '../market/askFormat'
import { oldestAskTime } from '../market/askTime'
import { clockTime } from '../market/clock'
import { isOldQuote } from '../event/eventText'
import GapBadge from '../market/GapBadge'
import MarketLink from '../market/MarketLink'
import DiscoverTable from './DiscoverTable'
import { isSortMode, SORT_MODE_LABELS, SORT_MODES, listSort, type SortMode, type DiscoverFilters } from './sort'
import { bucketEntries } from './buckets'
import DiscoverBuckets, { BucketsSkeleton } from './DiscoverBuckets'
import { activeSub, assetLabel, matchesSub, sportLabel, subFilterItems, subFilterKind } from './subfilters'
import SubFilterRow from './SubFilterRow'
import { searchIdentity } from '../shell/searchIdentity'
import { discoverHref } from '../shell/location'
import { isStale, utcClock } from './staleness'

const RAIL_ITEMS = 5
const SKELETON_ROWS = 10
// The stale check needs a finer clock than App's minute tick.
const STALE_TICK_MS = 15_000

// Radix Select reserves "" for "no value", and "" is a real deployer
// (Hyperliquid's own markets), so both map to sentinels here.
const ALL_DEPLOYERS = '__all__'
const HYPERLIQUID_DEPLOYER = '__hyperliquid__'

function deployerValue(deployer: string | null): string {
  return deployer === null ? ALL_DEPLOYERS : deployer === '' ? HYPERLIQUID_DEPLOYER : deployer
}

function deployerFromValue(value: string): string | null {
  return value === ALL_DEPLOYERS ? null : value === HYPERLIQUID_DEPLOYER ? '' : value
}

// Type predicate for the Closes select, same pattern as isSortMode.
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
      span: `${VENUE_SHORT[view.best.venue]} ${formatAsk(view.best.ask)} → ${VENUE_SHORT[dearest.venue]} ${formatAsk(dearest.ask)}`,
    })
  }
  return rows.sort((a, b) => b.gap - a.gap)
}

function railTitle(market: OutcomeMarket): string {
  const { title, context } = searchIdentity(market)
  return context ? `${title} — ${context}` : title
}

// --- Loading ------------------------------------------------------------

function TableSkeleton() {
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">Loading markets…</span>
      <div className="h-8 border-b border-line" />
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} className="flex items-center gap-6 border-b border-line-soft px-4 py-3">
          <div className="flex w-[34%] flex-col gap-1.5">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
          <Skeleton className="h-5 w-16" />
          <Skeleton className="ml-auto h-3.5 w-12" />
          <Skeleton className="h-3.5 w-10" />
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
    </div>
  )
}

function RailSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-4">
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3.5 w-10" />
        </div>
      ))}
    </div>
  )
}

// --- Rail ---------------------------------------------------------------

interface RailRowProps {
  marketId: string
  title: string
  sub?: string
  value: ReactNode
  onOpenMarket: (marketId: string) => void
}

function RailRow({ marketId, title, sub, value, onOpenMarket }: RailRowProps) {
  return (
    <li>
      <MarketLink
        marketId={marketId}
        onOpenMarket={onOpenMarket}
        className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-control px-2 py-2 text-left transition-colors duration-100 outline-none hover:bg-row-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-0 focus-visible:outline-primary"
      >
        <span className="min-w-0">
          <span className="line-clamp-2 text-sm leading-[1.5] font-medium text-pretty text-fg-2">{title}</span>
          {sub !== undefined && <span className="mt-0.5 block font-mono text-sm text-fg-3 tabular-nums">{sub}</span>}
        </span>
        <span className="shrink-0 pt-0.5">{value}</span>
      </MarketLink>
    </li>
  )
}

// --- Page ---------------------------------------------------------------

interface DiscoverPageProps {
  markets: OutcomeMarket[]
  loading: boolean
  error: string | null
  updatedAt: number // when the market list last arrived (ms); 0 = never
  now: number
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  elsewhereError: string | null
  linksPending: boolean
  linksUpdatedAt: number
  linksRefreshFailed: boolean
  listRefreshFailed: boolean
  onRetryLinks: () => void
  watchedIds: string[]
  filters: DiscoverFilters
  onFiltersChange: (patch: Partial<DiscoverFilters>) => void
  onRetry: () => void
  onRemoveUnlisted: (marketIds: string[]) => void
  onToggleWatch: (marketId: string) => void
  onOpenMarket: (marketId: string) => void
}

// The landing page: tabs, filters, the market table and a rail with the
// largest price gaps and biggest movers.
//
// Pipeline (all derived on every render):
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
  linksPending,
  linksUpdatedAt,
  linksRefreshFailed,
  listRefreshFailed,
  onRetryLinks,
  watchedIds,
  filters,
  onFiltersChange,
  onRetry,
  onRemoveUnlisted,
  onToggleWatch,
  onOpenMarket,
}: DiscoverPageProps) {
  const clock = useNow(STALE_TICK_MS)
  const sparklines = useSparklines()
  const stale = !loading && error === null && (listRefreshFailed || isStale(updatedAt, clock))
  // No list to count: still loading, or the fetch failed. Counts and
  // rail notes would read as "nothing there", which is not what we know.
  const noList = loading || error !== null

  const liveOnly = filters.tab !== 'gaps' && filters.sort === 'live'
  const linksUnknown = linksPending || elsewhereError !== null
  const linksStale = linksRefreshFailed || isStale(linksUpdatedAt, clock)
  const canCheck = liveOnly && !noList && !stale && !linksUnknown && !linksStale
  const candidatesById = liveCandidates(canCheck ? markets : [], elsewhereByMarket, clock)
  const live = useLiveEvents([...new Set(candidatesById.values())].sort())
  const checking = liveOnly && (linksPending || (candidatesById.size > 0 && live.isPending))
  const liveUnavailable =
    liveOnly && (stale || linksStale || elsewhereError !== null || live.isError || isStale(live.dataUpdatedAt, clock))
  const confirmed = liveOnly && !liveUnavailable ? liveEventIds(live.data ?? [], Math.max(clock, live.dataUpdatedAt)) : null
  const scopeMarkets = liveOnly ? markets.filter((market) => confirmed?.has(candidatesById.get(market.id) ?? '')) : markets

  const byCategory = filters.category === 'all' ? scopeMarkets : filterByTab(scopeMarkets, filters.category)
  // Inside a category (M2d): one sport, or one asset.
  const sub = activeSub(filters)
  const bySub = sub === null ? byCategory : byCategory.filter((market) => matchesSub(market, sub.kind, sub.value))
  const byDeployer = filterByVenue(bySub, filters.deployer)
  const visible = filterByCloseBucket(byDeployer, filters.close, now)

  const categoryCounts = countByTab(filterByCloseBucket(filterByVenue(scopeMarkets, filters.deployer), filters.close, now))
  const deployerCounts = countByVenue(filterByCloseBucket(bySub, filters.close, now))
  const subKind = subFilterKind(filters.category)
  const subCounted = filterByCloseBucket(filterByVenue(byCategory, filters.deployer), filters.close, now)
  const subItems = subKind === null ? [] : subFilterItems(byCategory, subCounted, subKind)
  const closeCounts = countCloseBuckets(byDeployer, now)
  // Option order comes from the full list so it doesn't jump around.
  const deployers = listVenues(markets)

  const visibleGaps = gapRows(visible, elsewhereByMarket)
  const watched = new Set(watchedIds)
  const unlistedWatched = loading ? [] : watchedIds.filter((id) => !markets.some((market) => market.id === id))
  const filtered = filters.category !== 'all' || filters.deployer !== null || filters.close !== 'all' || sub !== null

  const matching = filters.tab === 'watchlist' ? visible.filter((market) => watched.has(market.id)) : visible
  let entries: ListEntry[]
  let empty: { title: string; body: string }
  if (filters.tab === 'gaps') {
    entries = visibleGaps.map((row): ListEntry => ({ kind: 'market', key: row.market.id, market: row.market }))
    empty = {
      title: 'No price gaps',
      body: 'No outcome is quoted on two venues yet. Link a market to Polymarket or Kalshi from its Event page.',
    }
  } else {
    entries = sortEntries(groupEntries(matching, markets), listSort(filters.sort), now)
    empty =
      filters.tab === 'watchlist' && watchedIds.length === 0
        ? { title: 'Your watchlist is empty', body: 'Open a market and press Watch to follow it here.' }
        : {
            title: filters.tab === 'watchlist' ? 'No watched markets match' : 'No markets match',
            body: 'No markets match these filters.',
          }
  }

  // Only LIVE changes the featured set. The other sorts just reorder the list.
  const scope = JSON.stringify([liveOnly, filters.tab, filters.category, sub?.value, filters.deployer, filters.close])
  const featuredView = filters.tab !== 'gaps'
  const candidates = noList || !featuredView ? [] : featuredMarkets(matching)
  const linkStats = coverage(visible, elsewhereByMarket)
  const globalMissing = coverage(scopeMarkets, elsewhereByMarket).missing
  const gapsUnknown = linksUnknown || ((linksStale || linkStats.missing > 0) && visibleGaps.length === 0)
  // The unfiltered category view keeps its sections. Each other view uses the full table.
  const bucketView = !liveOnly && filters.tab === 'all' && filters.category === 'all'
  const showHighlights = !liveOnly || entries.length > 0
  const bucketsShown = bucketView && !noList && entries.length > 0

  const shownOutcomes = entries.reduce((total, entry) => total + entryMembers(entry).length, 0)
  // The oldest ask the view's markets put on screen (M3d, D-F1): asks come
  // from book checks and venue quotes, each with its own time.
  const oldestAsk = noList ? null : oldestAskTime(entries.flatMap(entryMembers), elsewhereByMarket)

  const tabCounts: Record<DiscoverTab, number> = {
    all: visible.length,
    gaps: visibleGaps.length,
    watchlist: liveOnly ? scopeMarkets.filter((market) => watched.has(market.id)).length : watchedIds.length,
  }

  // LIVE also limits the highlights, regardless of category.
  const topGaps = gapRows(scopeMarkets, elsewhereByMarket).slice(0, RAIL_ITEMS)
  const movers = scopeMarkets
    .filter(isMoverEligible)
    .sort((a, b) => Math.abs(b.change24h ?? 0) - Math.abs(a.change24h ?? 0))
    .slice(0, RAIL_ITEMS)

  function clearFilters() {
    onFiltersChange({
      category: DEFAULT_DISCOVER_FILTERS.category,
      deployer: DEFAULT_DISCOVER_FILTERS.deployer,
      close: DEFAULT_DISCOVER_FILTERS.close,
      sport: null,
      asset: null,
    })
  }

  const deployerOptions: SelectOption[] = [
    { value: ALL_DEPLOYERS, label: 'All' },
    ...deployers.map((deployer) => ({
      value: deployerValue(deployer),
      label: venueLabel(deployer),
      count: noList ? undefined : (deployerCounts.get(deployer) ?? 0),
    })),
  ]
  const closeOptions: SelectOption[] = CLOSE_FILTERS.map((option) => ({
    value: option,
    label: CLOSE_FILTER_LABELS[option],
    count: noList ? undefined : closeCounts[option],
  }))
  const sortOptions: SelectOption[] = SORT_MODES.map((mode) => ({
    value: mode,
    label: SORT_MODE_LABELS[mode],
    labelClassName:
      mode === 'live'
        ? 'inline-flex items-center gap-1.5 font-medium text-down-text before:size-1.5 before:rounded-full before:bg-down'
        : undefined,
  }))

  const categoryLabel = CATEGORY_FILTERS.find((option) => option.value === filters.category)?.label ?? filters.category

  let body: ReactNode
  if (error !== null) {
    body = (
      <EmptyState
        title="Markets unavailable"
        action={
          <Button variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        }
      >
        <p>{error}</p>
      </EmptyState>
    )
  } else if (loading) {
    body = <TableSkeleton />
  } else if (filters.tab === 'gaps' && gapsUnknown) {
    body = linksPending ? (
      <TableSkeleton />
    ) : (
      <EmptyState title="Price gaps unavailable" action={<Button onClick={onRetryLinks}>Retry linked quotes</Button>}>
        Some linked quotes could not be read. You can still browse Hyperliquid markets.
      </EmptyState>
    )
  } else if (checking) {
    body = <TableSkeleton />
  } else if (liveOnly && entries.length === 0) {
    body = (
      <EmptyState
        title={liveUnavailable ? 'Live status unavailable' : 'No confirmed live events'}
        action={
          <Button variant="secondary" onClick={() => onFiltersChange({ sort: 'trending' })}>
            Show trending markets
          </Button>
        }
      >
        {liveUnavailable
          ? 'Live status will refresh automatically.'
          : 'LIVE shows linked events that Polymarket confirms are underway.'}
      </EmptyState>
    )
  } else if (entries.length === 0) {
    body = (
      <EmptyState
        title={empty.title}
        action={
          filtered && filters.tab !== 'gaps' ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : undefined
        }
      >
        <p>{empty.body}</p>
      </EmptyState>
    )
  } else {
    body = (
      <div className={cn('transition-opacity duration-200', stale && 'opacity-stale')}>
        <DiscoverTable
          entries={entries}
          elsewhereByMarket={elsewhereByMarket}
          now={now}
          gapsTab={filters.tab === 'gaps'}
          sparklines={sparklines.data}
          sort={filters.sort}
          onSort={(mode: SortMode) => onFiltersChange({ sort: mode })}
          onOpenMarket={onOpenMarket}
        />
      </div>
    )
  }

  let featured: ReactNode = null
  if (featuredView && (loading || (linksPending && candidates.length > 0))) {
    featured = <FeaturedSkeleton />
  } else if (candidates.length > 0) {
    featured = (
      <FeaturedComparison
        key={scope}
        live={liveOnly}
        markets={candidates}
        elsewhereByMarket={elsewhereByMarket}
        linksUnavailable={elsewhereError !== null}
        stale={stale || linksStale}
        onOpenMarket={onOpenMarket}
      />
    )
  }

  const staleNote = stale ? (
    <Callout variant="warn" role="status">
      Prices from <span className="font-mono tabular-nums">{utcClock(updatedAt)}</span>, retrying. The market list has not
      refreshed successfully.
    </Callout>
  ) : null
  // How old the asks are, not just when the list arrived (D-F1, D-F5):
  // the oldest ask in view, amber past 10 minutes as on the Event strip.
  // The list time stays, muted, in the same line.
  const askClock = clockTime(oldestAsk)
  const oldAsks = isOldQuote(oldestAsk, clock)
  const updated =
    updatedAt > 0 ? (
      <span className="flex flex-wrap items-center gap-1.5 text-sm text-fg-3" title={`List updated ${utcClock(updatedAt)}`}>
        {askClock !== null && (
          <span className={cn(oldAsks && 'text-warn-text')}>
            Oldest ask <span className={cn('font-mono tabular-nums', !oldAsks && 'text-fg-2')}>{askClock.utc}</span>{' '}
            <span className="font-mono tabular-nums">({askClock.local})</span>
            {oldAsks && ', over 10 min old'}
          </span>
        )}
        {askClock === null && (
          <>
            List updated <span className="font-mono text-fg-2 tabular-nums">{utcClock(updatedAt)}</span>
          </>
        )}
        {stale && <span className="size-1.5 rounded-full bg-warn" aria-hidden="true" />}
      </span>
    ) : null

  return (
    <div className="mx-auto max-w-page px-4 pt-3 sm:px-6">
      <h1 className="sr-only">Discover</h1>
      <Tabs
        value={filters.tab}
        onValueChange={(value) => {
          const tab = DISCOVER_TABS.find((candidate) => candidate.value === value)
          if (tab !== undefined) {
            onFiltersChange({ tab: tab.value })
          }
        }}
        className="gap-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line">
          <TabsList aria-label="Market views" className="h-10 max-w-full border-0 max-sm:overflow-x-auto">
            {DISCOVER_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="font-bold max-sm:after:bottom-0 max-sm:focus-visible:-outline-offset-2"
              >
                {tab.label}
                {loading && <span aria-hidden="true" className="h-3 w-3 rounded-control bg-raised" />}
                {!noList && !checking && !liveUnavailable && (
                  <span className="font-mono text-sm font-normal text-fg-3 tabular-nums">
                    {tab.value === 'gaps' && gapsUnknown ? '—' : tabCounts[tab.value]}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          <div
            className={cn(
              'flex flex-wrap items-center gap-x-3 pb-2 text-sm text-fg-3 lg:pb-0',
              // Reserve room for coverage and the oldest ask while they load.
              loading && 'w-full min-h-10 sm:w-[34rem] sm:min-h-0',
            )}
            role="status"
          >
            {liveOnly && !noList ? (
              <span>
                {checking ? (
                  'Checking live events…'
                ) : liveUnavailable ? (
                  'Polymarket · status unknown'
                ) : (
                  <>
                    <span className="font-mono tabular-nums text-fg-2">{matching.length}</span>{' '}
                    {matching.length === 1 ? 'live outcome' : 'live outcomes'} · Polymarket
                  </>
                )}
              </span>
            ) : noList ? (
              loading ? (
                'Loading markets…'
              ) : (
                'Market list unavailable'
              )
            ) : (
              <>
                <span>
                  <span className="font-mono tabular-nums text-fg-2">{visible.length}</span> open outcomes
                </span>
                <span>
                  {linksUnknown ? (
                    linksPending ? (
                      'Checking linked venues…'
                    ) : (
                      'Links unavailable'
                    )
                  ) : (
                    <>
                      <span className="font-mono tabular-nums text-fg-2">{linkStats.linked}</span> linked to Polymarket or Kalshi
                    </>
                  )}
                </span>
                {updated}
              </>
            )}
          </div>
        </div>

        {/* The panel opens with focusable filter chips, so it needs no tab stop of its own. */}
        <TabsContent value={filters.tab} tabIndex={-1} className="flex min-w-0 flex-col gap-3 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
              {CATEGORY_FILTERS.map((option) => {
                const active = filters.category === option.value
                const count = option.value === 'all' ? categoryCounts.trending : categoryCounts[option.value]
                return (
                  <FilterChip
                    key={option.value}
                    className={cn(
                      'font-bold [&>span]:font-normal',
                      loading && 'after:h-3 after:w-4 after:rounded-control after:bg-raised',
                    )}
                    label={option.label}
                    count={noList || checking || liveUnavailable ? undefined : count}
                    active={active}
                    disabled={!active && !noList && count === 0}
                    // A new category starts without the old one's sport or asset.
                    onClick={() => onFiltersChange({ category: option.value, sport: null, asset: null })}
                  />
                )
              })}
            </div>
            <span className="mx-2 h-5 w-px bg-line-strong" aria-hidden="true" />
            <Select
              label="Deployer"
              value={deployerValue(filters.deployer)}
              options={deployerOptions}
              onValueChange={(value) => onFiltersChange({ deployer: deployerFromValue(value) })}
            />
            <Select
              label="Closes"
              value={filters.close}
              options={closeOptions}
              onValueChange={(value) => {
                if (isCloseFilter(value)) {
                  onFiltersChange({ close: value })
                }
              }}
            />
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {filters.tab === 'gaps' ? (
                <Select
                  label="Sort"
                  value="gap"
                  options={[{ value: 'gap', label: 'Biggest price gap' }]}
                  onValueChange={() => undefined}
                  disabled
                  title="The Price gaps tab is always sorted by gap"
                />
              ) : (
                <Select
                  label="Sort"
                  value={filters.sort}
                  title={filters.sort === 'live' ? 'Only events confirmed in progress by Polymarket.' : undefined}
                  options={sortOptions}
                  align="end"
                  onValueChange={(value) => {
                    if (isSortMode(value)) {
                      onFiltersChange({ sort: value })
                    }
                  }}
                />
              )}
            </div>
          </div>

          {subKind !== null && !noList && subItems.length > 0 && (
            <SubFilterRow
              // Each category keeps its own "+ N more" state.
              key={filters.category}
              kind={subKind}
              categoryLabel={categoryLabel}
              items={subItems}
              total={subCounted.length}
              value={sub?.value ?? null}
              onChange={(value) => onFiltersChange(subKind === 'sport' ? { sport: value } : { asset: value })}
            />
          )}

          {filtered && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
              <span className="text-sm text-fg-3">Filtered by</span>
              {filters.category !== 'all' && (
                <ActiveFilter
                  label={categoryLabel}
                  onRemove={() => onFiltersChange({ category: 'all', sport: null, asset: null })}
                />
              )}
              {sub !== null && (
                <ActiveFilter
                  label={sub.kind === 'sport' ? sportLabel(sub.value) : assetLabel(sub.value)}
                  onRemove={() => onFiltersChange({ sport: null, asset: null })}
                />
              )}
              {filters.deployer !== null && (
                <ActiveFilter
                  label={`Deployer: ${venueLabel(filters.deployer)}`}
                  onRemove={() => onFiltersChange({ deployer: null })}
                />
              )}
              {filters.close !== 'all' && (
                <ActiveFilter
                  label={`Closes: ${CLOSE_FILTER_LABELS[filters.close]}`}
                  onRemove={() => onFiltersChange({ close: 'all' })}
                />
              )}
              <Button variant="link" size="sm" onClick={clearFilters}>
                Clear all
              </Button>
            </div>
          )}

          {!liveOnly && filters.tab === 'watchlist' && unlistedWatched.length > 0 && (
            <Callout>
              <span className="font-mono tabular-nums">{unlistedWatched.length}</span> watched market
              {unlistedWatched.length === 1 ? ' is' : 's are'} no longer listed (settled or removed).{' '}
              <Button variant="link" size="sm" className="h-auto text-sm" onClick={() => onRemoveUnlisted(unlistedWatched)}>
                Remove {unlistedWatched.length === 1 ? 'it' : 'them'}
              </Button>
            </Callout>
          )}

          {showHighlights && !noList && (linksUnknown || linksStale || linkStats.missing > 0) && (
            <div
              role="status"
              className={cn('flex flex-wrap items-center gap-2 text-sm', linksPending ? 'text-fg-3' : 'text-warn-text')}
            >
              {linksPending
                ? 'Showing Hyperliquid asks while linked quotes load.'
                : elsewhereError
                  ? 'Linked venues unavailable. Showing Hyperliquid asks only.'
                  : linksStale
                    ? 'Linked quotes are stale. Showing the last snapshot.'
                    : 'Some linked asks are unavailable. Prices and gaps reflect available quotes only.'}
              {!linksPending && (
                <Button variant="link" onClick={onRetryLinks}>
                  Retry links
                </Button>
              )}
            </div>
          )}
          {staleNote}
          {featured}
          <div
            className={cn(
              'grid grid-cols-[minmax(0,1fr)] items-start gap-4 pt-2',
              showHighlights &&
                'xl:grid-cols-[minmax(0,1fr)_260px] min-[1400px]:grid-cols-[minmax(0,1fr)_300px] min-[1400px]:gap-6',
            )}
          >
            <div className="flex min-w-0 flex-col gap-4">
              {bucketView && loading ? (
                <BucketsSkeleton />
              ) : bucketsShown ? (
                <DiscoverBuckets
                  buckets={bucketEntries(entries)}
                  counts={categoryCounts}
                  categoryHref={(category) => discoverHref({ ...filters, category }, window.location.pathname)}
                  onOpenCategory={(category) => {
                    onFiltersChange({ category, sport: null, asset: null })
                    window.scrollTo({ top: 0 })
                  }}
                  stale={stale}
                  elsewhereByMarket={elsewhereByMarket}
                  sparklines={sparklines.data}
                  now={now}
                  watchedIds={watched}
                  onToggleWatch={onToggleWatch}
                  onUnwatch={onRemoveUnlisted}
                  onOpenMarket={onOpenMarket}
                />
              ) : (
                <Panel aria-label="Markets" className="relative overflow-clip max-lg:overflow-x-auto">
                  {body}
                  {!noList && showHighlights && (
                    <footer className="flex items-center justify-between gap-4 border-t border-line px-4 py-2 text-sm text-fg-3">
                      <span>
                        {shownOutcomes > 0 && (
                          <>
                            Showing <span className="font-mono tabular-nums">{shownOutcomes}</span>{' '}
                            {shownOutcomes === 1 ? 'outcome' : 'outcomes'} · greyed prices have no usable order book
                          </>
                        )}
                      </span>
                    </footer>
                  )}
                </Panel>
              )}
            </div>

            {showHighlights && (
              <aside aria-label="Market highlights" className="sticky top-4 flex flex-col gap-3">
                <h2 className="text-base leading-6 font-bold text-fg-2">{liveOnly ? 'Across live markets' : 'Across all markets'}</h2>
                <Panel>
                  <PanelHeader>
                    <PanelTitle className="text-base leading-[1.4] font-bold">Largest price gaps</PanelTitle>
                    {topGaps.length > 0 && (
                      <Button variant="link" size="sm" onClick={() => onFiltersChange({ tab: 'gaps' })}>
                        See all
                      </Button>
                    )}
                  </PanelHeader>
                  {loading || linksPending ? (
                    <RailSkeleton />
                  ) : (
                    <div className="flex flex-col gap-3 p-2">
                      {elsewhereError !== null ? (
                        <Callout variant="error" className="mx-2">
                          Linked venues unavailable: {elsewhereError}
                        </Callout>
                      ) : error !== null ? (
                        <p className="px-2 pt-2 text-sm text-fg-3">Waiting for the market list.</p>
                      ) : topGaps.length === 0 && (globalMissing > 0 || linksStale) ? (
                        <p className="px-2 pt-2 text-sm text-warn-text">Gap coverage unavailable.</p>
                      ) : topGaps.length === 0 ? (
                        <p className="px-2 pt-2 text-sm text-fg-3">No outcome is quoted on two venues yet.</p>
                      ) : (
                        <ol>
                          {(linksStale || globalMissing > 0) && (
                            <li className="px-2 text-sm text-warn-text">{linksStale ? 'Stale snapshot' : 'Partial coverage'}</li>
                          )}
                          {topGaps.map((row) => (
                            <RailRow
                              key={row.market.id}
                              title={railTitle(row.market)}
                              sub={row.span}
                              value={<GapBadge gap={row.gap} />}
                              marketId={row.market.id}
                              onOpenMarket={onOpenMarket}
                            />
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                </Panel>

                <Panel>
                  <PanelHeader>
                    <PanelTitle className="text-base leading-[1.4] font-bold">Biggest movers · 24h</PanelTitle>
                  </PanelHeader>
                  {loading ? (
                    <RailSkeleton />
                  ) : (
                    <div className="flex flex-col gap-3 p-2">
                      {error !== null ? (
                        <p className="px-2 pt-2 text-sm text-fg-3">Waiting for the market list.</p>
                      ) : movers.length === 0 ? (
                        <p className="px-2 pt-2 text-sm text-fg-3">No qualifying moves yet.</p>
                      ) : (
                        <ol>
                          {movers.map((market) => (
                            <RailRow
                              key={market.id}
                              title={railTitle(market)}
                              value={<ChangeValue change={market.change24h ?? 0} />}
                              marketId={market.id}
                              onOpenMarket={onOpenMarket}
                            />
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                </Panel>
              </aside>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default DiscoverPage
