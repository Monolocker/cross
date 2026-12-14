import type { PositionRow } from '../../features/trading/account'

// Only a successful empty response establishes a zero balance without
// any marks. Keep partial totals alongside the count of unpriced rows.
export function positionTotals(rows: readonly Pick<PositionRow, 'value' | 'pnl'>[] | undefined) {
  if (rows === undefined) return { value: null, pnl: null, unpriced: 0 }

  let value: number | null = rows.length === 0 ? 0 : null
  let pnl: number | null = null
  let unpriced = 0
  for (const row of rows) {
    if (row.value === null) unpriced++
    else value = (value ?? 0) + row.value
    if (row.pnl !== null) pnl = (pnl ?? 0) + row.pnl
  }
  return { value, pnl, unpriced }
}
