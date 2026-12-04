import type { OutcomeMarket } from '../../types/market'
import type { CloseFilter, SortMode } from './discovery'
import type { MarketTab } from './tabs'

// Discover page state (redesign). Pure types and functions, like
// discovery.ts: the page composes them, App keeps the state so the
// Deployers page and the CROSS brand can set it.

// Tabs across the top of the table. "All" is every market (sorted by the
// Sort menu), "Price gaps" every outcome quoted on 2+ venues (sorted by
// gap), "Watchlist" the starred markets.
export type DiscoverTab = 'all' | 'gaps' | 'watchlist'

export const DISCOVER_TABS: { value: DiscoverTab; label: string }[] = [
  { value: 'all', label: 'All markets' },
  { value: 'gaps', label: 'Price gaps' },
  { value: 'watchlist', label: 'Watchlist' },
]

// Category chips reuse the 29.0 tab rules (tabs.ts); "all" = no filter.
export type CategoryFilter = 'all' | Exclude<MarketTab, 'trending'>

export const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'sports', label: 'Sports' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'econ', label: 'Econ' },
  { value: 'tradfi', label: 'Tradfi' },
]

export interface DiscoverFilters {
  tab: DiscoverTab
  category: CategoryFilter
  deployer: string | null // null = every deployer; "" = Hyperliquid's own
  close: CloseFilter
  sort: SortMode
  // Inside a category (M2d): a sport ("soccer") under Sports, an asset
  // ("BTC", "xyz:GOLD") under Crypto or Tradfi. null = all of them.
  sport: string | null
  asset: string | null
}

// How Discover first opens, and what the CROSS brand returns to:
// every market, busiest first.
export const DEFAULT_DISCOVER_FILTERS: DiscoverFilters = {
  tab: 'all',
  category: 'all',
  deployer: null,
  close: 'all',
  sort: 'trending',
  sport: null,
  asset: null,
}

// --- Close times ----------------------------------------------------

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

// Same rule as discovery.ts: the event time, else the resolution
// deadline (decision from 17.2).
function discoveryTime(market: OutcomeMarket): string | null {
  return market.eventAt ?? market.resolvesBy
}

const shortUtc = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const utcYear = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric' })

export interface ClosesLabel {
  when: string // "Dec 06 · 17:30 UTC"; the year is added when it differs
  relative: string // "in 3d 4h", "in 5h", "Awaiting result", "No date"
  full: string | null // ISO time, for a tooltip
}

// Remaining time, coarse on purpose: a table cell, not a countdown.
export function formatRemaining(ms: number): string {
  if (ms <= 0) {
    return 'Awaiting result'
  }
  if (ms >= 3 * DAY_MS) {
    return `in ${Math.floor(ms / DAY_MS)}d`
  }
  if (ms >= DAY_MS) {
    const days = Math.floor(ms / DAY_MS)
    const hours = Math.floor((ms - days * DAY_MS) / HOUR_MS)
    return hours > 0 ? `in ${days}d ${hours}h` : `in ${days}d`
  }
  if (ms >= HOUR_MS) {
    return `in ${Math.floor(ms / HOUR_MS)}h`
  }
  return `in ${Math.max(1, Math.floor(ms / MINUTE_MS))}m`
}

export function closesLabel(market: OutcomeMarket, now: number): ClosesLabel {
  const time = discoveryTime(market)
  const date = time === null ? null : new Date(time)
  if (date === null || Number.isNaN(date.getTime())) {
    return { when: '—', relative: 'No date', full: null }
  }
  const parts = Object.fromEntries(shortUtc.formatToParts(date).map((part) => [part.type, part.value]))
  const year = utcYear.format(date)
  const sameYear = year === utcYear.format(new Date(now))
  return {
    when: `${parts.month} ${parts.day}${sameYear ? '' : `, ${year}`} · ${parts.hour}:${parts.minute} UTC`,
    relative: formatRemaining(date.getTime() - now),
    full: time,
  }
}

// --- Money ----------------------------------------------------------

// Each contract settles to $1, so 24h contract volume is also USDC
// traded (types/market.ts). "$1.2M", compact like formatVolume.
const compactUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatUsdVolume(volume: number | null): string {
  return volume === null ? '—' : compactUsd.format(volume)
}