import type { DiscoverFilters } from './sort'
import type { CategoryFilter } from '../../features/markets/discoverView'
import type { OutcomeMarket } from '../../types/market'

// Filters inside a category (M2d): Sports by sport, Crypto and Tradfi by
// asset. Pure, tested in subfilters.test.ts.

export type SubFilterKind = 'sport' | 'asset'

export interface SubFilterItem {
  value: string
  label: string
  // Outcomes this item gives with the other filters applied (the number
  // on the chip, like the category chips).
  count: number
}

// Econ has a handful of outcomes, so it gets no sub-filter.
export function subFilterKind(category: CategoryFilter): SubFilterKind | null {
  if (category === 'sports') return 'sport'
  if (category === 'crypto' || category === 'tradfi') return 'asset'
  return null
}

// Hyperliquid writes sports by hand, so the same sport arrives as
// "Football" and "football", and soccer also as "football/soccer". The
// key folds those together; "football" stays American football, as in
// Hyperliquid's own specs (soccer is "Soccer" there).
const SPORT_ALIASES: Record<string, string> = {
  'football/soccer': 'soccer',
  'american football': 'football',
  esport: 'esports',
  'e-sports': 'esports',
}

const SPORT_LABELS: Record<string, string> = {
  football: 'Football',
  soccer: 'Soccer',
  basketball: 'Basketball',
  esports: 'eSports',
  other: 'Other',
}

// Markets in Sports whose spec names no sport.
export const OTHER_SPORT = 'other'

export function sportKey(raw: string | null | undefined): string {
  const folded = (raw ?? '').trim().toLowerCase()
  const slug = (SPORT_ALIASES[folded] ?? folded).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return slug === '' ? OTHER_SPORT : slug
}

export function sportLabel(key: string): string {
  return SPORT_LABELS[key] ?? key.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

// "xyz:GOLD" -> "GOLD": the dex prefix is plumbing, not the asset's name.
export function assetLabel(underlying: string): string {
  const colon = underlying.indexOf(':')
  return colon === -1 ? underlying : underlying.slice(colon + 1)
}

// Hyperliquid's own coin icon, the one its app shows:
// app.hyperliquid.xyz/coins/BTC.svg, .../xyz:GOLD.svg.
export const COIN_ICON_BASE = 'https://app.hyperliquid.xyz/coins/'

export function coinIconUrl(coin: string): string {
  return `${COIN_ICON_BASE}${coin}.svg`
}

function valueOf(market: OutcomeMarket, kind: SubFilterKind): string | null {
  return kind === 'sport' ? sportKey(market.sport) : market.underlying
}

export function matchesSub(market: OutcomeMarket, kind: SubFilterKind, value: string): boolean {
  return valueOf(market, kind) === value
}

// The active sub-filter for these filters, if any.
export function activeSub(filters: DiscoverFilters): { kind: SubFilterKind; value: string } | null {
  const kind = subFilterKind(filters.category)
  const value = kind === 'sport' ? filters.sport : kind === 'asset' ? filters.asset : null
  return kind !== null && value !== null ? { kind, value } : null
}

// The items for a category. `scope` is the category's markets (it sets
// which items exist and their order, so the row doesn't reshuffle as
// other filters change); `counted` is what the other filters leave (it
// sets the numbers). Sports go by outcome count, assets by 24h volume:
// the busiest first.
export function subFilterItems(scope: OutcomeMarket[], counted: OutcomeMarket[], kind: SubFilterKind): SubFilterItem[] {
  const rank = new Map<string, { size: number; volume: number }>()
  for (const market of scope) {
    const value = valueOf(market, kind)
    if (value === null) continue
    const entry = rank.get(value) ?? { size: 0, volume: 0 }
    entry.size += 1
    entry.volume += market.volume24h ?? 0
    rank.set(value, entry)
  }
  const counts = new Map<string, number>()
  for (const market of counted) {
    const value = valueOf(market, kind)
    if (value !== null) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  const label = (value: string) => (kind === 'sport' ? sportLabel(value) : assetLabel(value))
  return [...rank.entries()]
    .sort(([aValue, a], [bValue, b]) => {
      // "Other" always last.
      if (kind === 'sport' && (aValue === OTHER_SPORT) !== (bValue === OTHER_SPORT)) return aValue === OTHER_SPORT ? 1 : -1
      const primary = kind === 'sport' ? b.size - a.size : b.volume - a.volume
      return primary !== 0 ? primary : label(aValue).localeCompare(label(bValue))
    })
    .map(([value]) => ({ value, label: label(value), count: counts.get(value) ?? 0 }))
}
