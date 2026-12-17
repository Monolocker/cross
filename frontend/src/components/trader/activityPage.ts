import type { ResolvedMarket, TraderOrder, TraderPosition } from '../../types/trader'
import type { TraderTab } from '../shell/location'

export type Settlement = 'all' | 'open' | 'won' | 'lost'

// Keep the detailed table when it can show the requested result. An
// unfilled order has no realized result, so use All for a new filter there.
export function tabForSettlement(tab: TraderTab, filter: Settlement): TraderTab {
  if (filter === 'all' || tab === 'all') return tab
  if (filter === 'open') return tab === 'open' ? tab : 'all'
  return tab === 'resolved' ? tab : 'all'
}

export function activityPage(
  tab: TraderTab,
  filter: Settlement,
  page: number,
  size: number,
  positions: TraderPosition[],
  orders: TraderOrder[],
  resolved: ResolvedMarket[],
) {
  const open = (tab === 'all' || tab === 'open') && (filter === 'all' || filter === 'open') ? positions : []
  const resting = tab === 'orders' ? orders : []
  let results = tab === 'resolved' || tab === 'all' ? resolved : []
  if (filter === 'open') results = []
  if (filter === 'won' || filter === 'lost') {
    const result = filter === 'won' ? 'win' : 'loss'
    results = results.filter((item) => item.result === result)
  }

  // All is one continuous list, with live positions before realized markets.
  // A refresh may remove the current page while the trader is viewing it.
  const total = open.length + resting.length + results.length
  const index = Math.max(0, Math.min(page, Math.ceil(total / size) - 1))
  const start = index * size
  const end = Math.min(start + size, total)
  return {
    index, start, end, total,
    open: open.slice(start, end),
    orders: resting.slice(start, end),
    resolved: results.slice(Math.max(0, start - open.length), Math.max(0, end - open.length)),
  }
}
