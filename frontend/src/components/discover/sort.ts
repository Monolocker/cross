import { sortEntries as sortByMarket, type SortMode as MarketSort } from '../../features/markets/discovery'
import type { DiscoverFilters as MarketFilters } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'

export type SortMode = MarketSort | 'live'
export type DiscoverFilters = Omit<MarketFilters, 'sort'> & { sort: SortMode }

export const SORT_MODES = ['trending', 'live', 'newest', 'soonest', 'movers'] as const
type MenuSort = (typeof SORT_MODES)[number]

export const SORT_MODE_LABELS: Record<MenuSort, string> = {
  trending: 'Trending (24h volume)',
  live: 'LIVE',
  newest: 'Newest',
  soonest: 'Happening Soonest',
  movers: 'Biggest Movers (24h)',
}

export function isSortMode(value: string): value is MenuSort {
  return SORT_MODES.some((mode) => mode === value)
}

// Members of a grouped question share a schedule. A resolution deadline
// alone is insufficient to identify a live event.
function liveStart(entry: ListEntry, now: number) {
  const market = entryMembers(entry)[0]
  if (market?.status !== 'open' || !market.eventAt) return -Infinity
  const start = Date.parse(market.eventAt)
  const end = market.resolvesBy ? Date.parse(market.resolvesBy) : Infinity
  return start <= now && now < end ? start : -Infinity
}

export function sortEntries(entries: ListEntry[], mode: SortMode, now: number) {
  if (mode !== 'live') return sortByMarket(entries, mode === 'default' ? 'trending' : mode, now)

  // A stable second pass keeps volume order for ties and unscheduled markets.
  return sortByMarket(entries, 'trending', now)
    .map((entry) => ({ entry, start: liveStart(entry, now) }))
    .sort((a, b) => (a.start === b.start ? 0 : b.start - a.start))
    .map(({ entry }) => entry)
}
