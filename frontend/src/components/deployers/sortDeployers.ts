import type { DeployerStats } from '../../types/deployer'

// Deployers table sorting (M7 decision 8): by Markets, Vol 24h or Next
// event. Ties keep the backend's order (busiest first), and a deployer
// with no upcoming event always sorts last, whichever way Next event runs.
export type DeployerSort = 'markets' | 'volume' | 'next'

export interface DeployerOrder {
  key: DeployerSort
  descending: boolean
}

// Volume, largest first: the page's promise ("busiest first").
export const DEFAULT_DEPLOYER_ORDER: DeployerOrder = { key: 'volume', descending: true }

// The direction a column starts in when first chosen: counts and volume
// largest first, the next event soonest first.
export function firstDirection(key: DeployerSort): boolean {
  return key !== 'next'
}

export function sortDeployers(rows: DeployerStats[], order: DeployerOrder): DeployerStats[] {
  const sign = order.descending ? -1 : 1
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      if (order.key === 'next') {
        const at = a.row.nextEventAt === null ? null : Date.parse(a.row.nextEventAt)
        const bt = b.row.nextEventAt === null ? null : Date.parse(b.row.nextEventAt)
        if (at === null || bt === null) {
          if (at === bt) return a.index - b.index
          return at === null ? 1 : -1
        }
        return (at - bt) * sign || a.index - b.index
      }
      const av = order.key === 'markets' ? a.row.marketCount : a.row.volume24h
      const bv = order.key === 'markets' ? b.row.marketCount : b.row.volume24h
      return (av - bv) * sign || a.index - b.index
    })
    .map(({ row }) => row)
}
