import type { SortMode as MarketSort } from '../../features/markets/discovery'
import type { DiscoverFilters as MarketFilters } from '../../features/markets/discoverView'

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

// LIVE restricts outcomes before grouping. Within that set, use volume.
export function listSort(mode: SortMode): MarketSort {
  return mode === 'live' || mode === 'default' ? 'trending' : mode
}
