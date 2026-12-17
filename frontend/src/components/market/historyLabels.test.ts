import { describe, expect, it } from 'vitest'
import recorded from '../../../tests/fixtures/backend/traders_0x0f2a6fe542a58fad0038ad0b8e2b2e01285f6eec__window-30d.json'
import responses from '../../../tests/fixtures/backend/outcome_labels.json'
import { filterOptions, outcomeName, sideLabel } from '../../features/trading/account'
import { toTestnetOutcomes } from '../../features/trading/testnetMarkets'
import type { TestnetOutcomeRow } from '../../types/testnet'
import type { TraderDashboard } from '../../types/trader'
import { missingTraderIds, readableTitle, withTraderLabels } from './historyLabels'

const data = recorded as TraderDashboard
const mainnet = new Map(
  Object.entries(responses)
    .filter(([path]) => path.startsWith('/outcome-labels/mainnet/'))
    .map(([, row]) => [row.id, row as TestnetOutcomeRow]),
)

describe('historical market names', () => {
  it('uses the settled title and side in portfolio rows and both filters', () => {
    const row = { outcomeId: 27434, side: 0 as const }
    const names = toTestnetOutcomes([responses['/outcome-labels/testnet/27434'] as TestnetOutcomeRow])
    const title = 'Will BTC be above 58623 at Nov 26, 2026 03:00 UTC?'
    expect(outcomeName(row.outcomeId, names)).toBe(title)
    expect(sideLabel(row, names)).toBe('Yes')
    expect(filterOptions([row, row], names)).toEqual({ sides: ['Yes'], markets: [{ id: 27434, name: title }] })
  })

  it('recognizes ID placeholders and unrendered template data', () => {
    for (const name of ['', null, 'Outcome 27434', 'Market #48109', 'participant:Real Madrid', 'class:priceBinary|expiry:1'])
      expect(readableTitle(name)).toBe(false)
    expect(readableTitle('NFL Week 15: New England Patriots v Kansas City Chiefs')).toBe(true)
  })

  it('restores every missing dashboard title including the biggest win without mutating the source', () => {
    expect(new Set(missingTraderIds(data)).size).toBe(12)
    const result = withTraderLabels(data, mainnet)
    expect(missingTraderIds(result)).toEqual([])
    expect(result.biggestWin?.title).toBe('Real Madrid — Spanish La Liga Matchday 14: Real Madrid v Deportivo Alavés')
    expect(result.resolved.find((row) => row.marketId === '48109')?.title).toBe(result.biggestWin?.title)
    expect(result.resolved[0]).toBe(data.resolved[0])
    expect(data.biggestWin?.title).toBeNull()
  })

  it('uses only the matching coin to name an order side and keeps unknown markets intact', () => {
    const order = { ...data.orders![0], title: null, sideLabel: null, marketId: '50611', coin: '#506111' }
    const other = { ...order, marketId: '52516' }
    const missing = { ...order, marketId: '99999', coin: '#999990' }
    const result = withTraderLabels({ ...data, orders: [order, other, missing] }, mainnet)
    expect(result.orders?.[0].sideLabel).toBe('DEN')
    expect(result.orders?.[1].sideLabel).toBeNull()
    expect(result.orders?.[2]).toBe(missing)
  })
})
