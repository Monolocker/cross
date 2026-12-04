import { CLOSE_FILTERS, isSortMode, type CloseFilter } from '../../features/markets/discovery'
import {
  CATEGORY_FILTERS,
  DEFAULT_DISCOVER_FILTERS,
  DISCOVER_TABS,
  type CategoryFilter,
  type DiscoverFilters,
  type DiscoverTab,
} from '../../features/markets/discoverView'
import { readMarketLocation } from '../../features/markets/url'
import { readTraderLocation } from '../../features/trader/url'

// Which page the URL asks for (Milestone 1, routing option A: no router
// library). Every page has a URL so refresh, Back and shared links work:
//
//   /                          Discover
//   /?market=<id>              Discover, with that market's Event page open
//   /?view=portfolio           Portfolio (likewise leaderboard, deployers, settings)
//   /?trader=0x…&window=7d     Leaderboard, with that trader's dashboard open
//   /?tab=gaps&category=sports Discover with filters (M2; defaults are left out)
//
// ?market= and ?trader= keep their own helpers in features/; this module
// only adds ?view= for the pages that had no URL before.

export type AppView = 'discover' | 'portfolio' | 'leaderboard' | 'deployers' | 'settings'

const VIEWS: readonly AppView[] = ['discover', 'portfolio', 'leaderboard', 'deployers', 'settings']

function isView(value: string | null): value is AppView {
  return value !== null && (VIEWS as readonly string[]).includes(value)
}

// The page for a query string. A trader link opens the Leaderboard and a
// market link opens Discover, whatever ?view= says; junk means Discover.
export function readView(search: string): AppView {
  if (readTraderLocation(search) !== null) {
    return 'leaderboard'
  }
  if (readMarketLocation(search) !== null) {
    return 'discover'
  }
  const view = new URLSearchParams(search).get('view')
  return isView(view) ? view : 'discover'
}

// The URL for a page with nothing open in it: Discover is the bare path.
export function viewHref(view: AppView, pathname: string): string {
  if (view === 'discover') {
    return pathname
  }
  return `${pathname}?${new URLSearchParams({ view }).toString()}`
}

// True for a click the browser should handle itself (new tab, new
// window, download), so a link with an href only navigates in-app on a
// plain left click.
export function isModifiedClick(event: {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
}

// --- Discover filters in the URL (M2) --------------------------------
//
//   tab=all|gaps|watchlist  category=sports|crypto|econ|tradfi
//   deployer=<name>  (deployer= with no value is Hyperliquid's own)
//   closes=awaiting|under-24h|1-7d|over-7d|undated
//   sort=default|trending|movers|soonest|newest
//
// Only values that differ from DEFAULT_DISCOVER_FILTERS are written, so
// the plain Discover page stays the bare path. Unknown values fall back
// to the default for that filter.

// Deployer names are short; anything longer is junk, not a filter.
const MAX_DEPLOYER_LENGTH = 100

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

export function readDiscoverFilters(search: string): DiscoverFilters {
  const params = new URLSearchParams(search)
  const sort = params.get('sort')
  const deployer = params.get('deployer')
  return {
    tab: pick<DiscoverTab>(
      params.get('tab'),
      DISCOVER_TABS.map((tab) => tab.value),
      DEFAULT_DISCOVER_FILTERS.tab,
    ),
    category: pick<CategoryFilter>(
      params.get('category'),
      CATEGORY_FILTERS.map((option) => option.value),
      DEFAULT_DISCOVER_FILTERS.category,
    ),
    deployer: deployer !== null && deployer.length <= MAX_DEPLOYER_LENGTH ? deployer : DEFAULT_DISCOVER_FILTERS.deployer,
    close: pick<CloseFilter>(params.get('closes'), CLOSE_FILTERS, DEFAULT_DISCOVER_FILTERS.close),
    sort: sort !== null && isSortMode(sort) ? sort : DEFAULT_DISCOVER_FILTERS.sort,
  }
}

// The URL for Discover's table with these filters.
export function discoverHref(filters: DiscoverFilters, pathname: string): string {
  const params = new URLSearchParams()
  const defaults = DEFAULT_DISCOVER_FILTERS
  if (filters.tab !== defaults.tab) params.set('tab', filters.tab)
  if (filters.category !== defaults.category) params.set('category', filters.category)
  if (filters.deployer !== defaults.deployer && filters.deployer !== null) params.set('deployer', filters.deployer)
  if (filters.close !== defaults.close) params.set('closes', filters.close)
  if (filters.sort !== defaults.sort) params.set('sort', filters.sort)
  const query = params.toString()
  return query === '' ? pathname : `${pathname}?${query}`
}
