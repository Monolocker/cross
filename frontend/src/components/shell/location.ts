import { isSortMode, type DiscoverFilters } from '../discover/sort'
import { CLOSE_FILTERS, type CloseFilter } from '../../features/markets/discovery'
import {
  CATEGORY_FILTERS,
  DEFAULT_DISCOVER_FILTERS,
  DISCOVER_TABS,
  type CategoryFilter,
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
//   sort=trending|live|newest|soonest|movers
//   sport=<key>  with category=sports (M2d), e.g. soccer
//   asset=<coin> with category=crypto|tradfi (M2d), e.g. BTC, xyz:GOLD
//
// Only values that differ from DEFAULT_DISCOVER_FILTERS are written, so
// the plain Discover page stays the bare path. Unknown values fall back
// to the default for that filter.

// Deployer names are short; anything longer is junk, not a filter.
const MAX_DEPLOYER_LENGTH = 100
// A sport key is a slug ("soccer", "esports"); an asset is a coin name,
// with a dex prefix for HIP-3 assets ("xyz:GOLD").
const SPORT_PATTERN = /^[a-z0-9-]{1,40}$/
const ASSET_PATTERN = /^[A-Za-z0-9:._-]{1,40}$/

function matching(value: string | null, pattern: RegExp): string | null {
  return value !== null && pattern.test(value) ? value : null
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

export function readDiscoverFilters(search: string): DiscoverFilters {
  const params = new URLSearchParams(search)
  const sort = params.get('sort')
  const deployer = params.get('deployer')
  const category = pick<CategoryFilter>(
    params.get('category'),
    CATEGORY_FILTERS.map((option) => option.value),
    DEFAULT_DISCOVER_FILTERS.category,
  )
  return {
    tab: pick<DiscoverTab>(
      params.get('tab'),
      DISCOVER_TABS.map((tab) => tab.value),
      DEFAULT_DISCOVER_FILTERS.tab,
    ),
    category,
    deployer: deployer !== null && deployer.length <= MAX_DEPLOYER_LENGTH ? deployer : DEFAULT_DISCOVER_FILTERS.deployer,
    close: pick<CloseFilter>(params.get('closes'), CLOSE_FILTERS, DEFAULT_DISCOVER_FILTERS.close),
    sort: sort !== null && isSortMode(sort) ? sort : DEFAULT_DISCOVER_FILTERS.sort,
    // A sub-filter only means something inside its own category.
    sport: category === 'sports' ? matching(params.get('sport'), SPORT_PATTERN) : null,
    asset: category === 'crypto' || category === 'tradfi' ? matching(params.get('asset'), ASSET_PATTERN) : null,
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
  if (filters.sport !== null && filters.category === 'sports') params.set('sport', filters.sport)
  if (filters.asset !== null && (filters.category === 'crypto' || filters.category === 'tradfi')) {
    params.set('asset', filters.asset)
  }
  const query = params.toString()
  return query === '' ? pathname : `${pathname}?${query}`
}

// --- Portfolio's tab in the URL (M6, decision 5a) ----------------------
//
//   ?view=portfolio                 Positions
//   ?view=portfolio&tab=orders      Open orders (likewise trades, history)
//
// Positions is the bare Portfolio URL. Filters stay page state: they
// only narrow a list someone is looking at.

export type PortfolioTab = 'positions' | 'orders' | 'trades' | 'history'

export const PORTFOLIO_TABS: readonly PortfolioTab[] = ['positions', 'orders', 'trades', 'history']

export function readPortfolioTab(search: string): PortfolioTab {
  return pick<PortfolioTab>(new URLSearchParams(search).get('tab'), PORTFOLIO_TABS, 'positions')
}

export function portfolioHref(tab: PortfolioTab, pathname: string): string {
  const params = new URLSearchParams({ view: 'portfolio' })
  if (tab !== 'positions') params.set('tab', tab)
  return `${pathname}?${params.toString()}`
}

// --- Trader activity tab in the URL (M7 decision 6) ------------------
//
//   ?trader=0x…&window=7d&tab=open|orders|resolved   (All is bare)
//
// traderHref (features/trader/url.ts) writes trader and window only, so
// the tab is added to its result here.

export type TraderTab = 'all' | 'open' | 'orders' | 'resolved'

export const TRADER_TABS: readonly TraderTab[] = ['all', 'open', 'orders', 'resolved']

export function readTraderTab(search: string): TraderTab {
  return pick<TraderTab>(new URLSearchParams(search).get('tab'), TRADER_TABS, 'all')
}

// A trader URL with the tab set (or removed, for All).
export function withTraderTab(href: string, tab: TraderTab): string {
  const [path, query = ''] = href.split('?')
  const params = new URLSearchParams(query)
  if (tab === 'all') params.delete('tab')
  else params.set('tab', tab)
  const search = params.toString()
  return search === '' ? path : `${path}?${search}`
}
