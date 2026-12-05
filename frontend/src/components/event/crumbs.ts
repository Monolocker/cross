import { CATEGORY_FILTERS, DEFAULT_DISCOVER_FILTERS, type DiscoverFilters } from '../../features/markets/discoverView'
import { inTab } from '../../features/markets/tabs'
import type { OutcomeMarket } from '../../types/market'
import { assetLabel, sportKey, sportLabel, subFilterKind } from '../discover/subfilters'

export interface Crumb {
  label: string
  // Where the crumb leads on Discover; null for a plain label.
  filters: DiscoverFilters | null
}

// The Event page's trail back into Discover (M3): the market's category,
// then its sport or asset (the M2d sub-filter), each opening Discover
// filtered to it. A market in no category gets a plain "Uncategorized".
// The leading "Discover" crumb and the question title are the page's.
export function eventCrumbs(market: OutcomeMarket): Crumb[] {
  const category = CATEGORY_FILTERS.find((option) => option.value !== 'all' && inTab(market, option.value))
  if (category === undefined) {
    return [{ label: 'Uncategorized', filters: null }]
  }
  const base = { ...DEFAULT_DISCOVER_FILTERS, category: category.value }
  const crumbs: Crumb[] = [{ label: category.label, filters: base }]
  const kind = subFilterKind(category.value)
  if (kind === 'sport') {
    const sport = sportKey(market.sport)
    crumbs.push({ label: sportLabel(sport), filters: { ...base, sport } })
  } else if (kind === 'asset' && market.underlying !== null) {
    crumbs.push({ label: assetLabel(market.underlying), filters: { ...base, asset: market.underlying } })
  }
  return crumbs
}
