import { outcomeCoin } from '../../features/trading/history'
import type { TestnetOutcomeRow } from '../../types/testnet'
import type { TraderDashboard } from '../../types/trader'

export function readableTitle(title: string | null): boolean {
  const name = title?.trim()
  return !!name && !/^(?:market|outcome)\s*#?\d+$|^(?:template|participant|index):|^\w+:[^|]*\|\w+:/i.test(name)
}

function missingSide(label: string | null): boolean {
  return !label || /^Side [01]$/.test(label)
}

export function missingTraderIds(data: TraderDashboard | undefined): string[] {
  if (!data) return []
  const rows = [
    ...(data.biggestWin ? [data.biggestWin] : []),
    ...(data.orders ?? []),
    ...(data.positions?.items ?? []),
    ...data.resolved,
  ]
  return rows.filter((row) => !readableTitle(row.title) || ('sideLabel' in row && missingSide(row.sideLabel))).map((row) => row.marketId)
}

export function withTraderLabels(data: TraderDashboard, labels: Map<string, TestnetOutcomeRow>): TraderDashboard {
  if (!labels.size) return data
  function titled<T extends { marketId: string; title: string | null }>(item: T): T {
    const label = labels.get(item.marketId)
    return label && !readableTitle(item.title) ? { ...item, title: label.title } : item
  }
  function namedSide<T extends { marketId: string; title: string | null; coin: string; sideLabel: string | null }>(item: T): T {
    const row = titled(item)
    const coin = outcomeCoin(row.coin)
    if (!coin || String(coin.outcomeId) !== row.marketId || !missingSide(row.sideLabel)) return row
    const side = labels.get(row.marketId)?.sides[coin.side]
    return side ? { ...row, sideLabel: side } : row
  }
  const positions = data.positions
  return {
    ...data,
    biggestWin: data.biggestWin && titled(data.biggestWin),
    resolved: data.resolved.map(titled),
    orders: data.orders?.map(namedSide) ?? null,
    positions: positions && {
      ...positions,
      biggest: positions.biggest && namedSide(positions.biggest),
      items: positions.items.map(namedSide),
    },
  }
}
