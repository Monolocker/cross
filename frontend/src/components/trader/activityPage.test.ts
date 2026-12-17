import { describe, expect, it } from 'vitest'
import recorded from '../../../tests/fixtures/backend/traders_0x0f2a6fe542a58fad0038ad0b8e2b2e01285f6eec__window-30d.json'
import type { TraderDashboard } from '../../types/trader'
import { activityPage, tabForSettlement } from './activityPage'

const { positions, orders, resolved } = recorded as TraderDashboard
const open = positions!.items

describe('trader activity', () => {
  it('paginates open positions and realized markets together in source order', () => {
    const first = activityPage('all', 'all', 0, 30, open, orders!, resolved)
    const last = activityPage('all', 'all', 1, 30, open, orders!, resolved)
    expect(first).toMatchObject({ start: 0, end: 30, total: 43, open, orders: [] })
    expect(last).toMatchObject({ start: 30, end: 43, total: 43, open: [], orders: [] })
    expect([...first.resolved, ...last.resolved]).toEqual(resolved)
  })

  it('filters before slicing, keeping even results out of both wins and losses', () => {
    const markets = [{ ...resolved[0], result: 'even' as const }, ...resolved]
    const won = activityPage('all', 'won', 1, 10, open, [], markets)
    expect(won).toMatchObject({ total: 17, open: [], resolved: resolved.filter((row) => row.result === 'win').slice(10) })
    const lost = activityPage('resolved', 'lost', 0, 30, open, [], markets)
    expect(lost.total).toBe(24)
    expect(lost.resolved.every((row) => row.result === 'loss')).toBe(true)
    expect(activityPage('all', 'open', 0, 30, open, [], markets)).toMatchObject({ total: 2, open, resolved: [] })
  })

  it('clamps a stale page on refresh and keeps orders separate', () => {
    expect(activityPage('orders', 'all', 4, 30, open, orders!, resolved)).toMatchObject({ index: 0, total: 1, orders, open: [], resolved: [] })
    expect(activityPage('open', 'all', 1, 30, [], [], resolved)).toMatchObject({ index: 0, total: 0, end: 0 })
  })

  it('keeps compatible tabs and returns to All for conflicting filters', () => {
    expect(tabForSettlement('orders', 'all')).toBe('orders')
    expect(tabForSettlement('resolved', 'lost')).toBe('resolved')
    expect(tabForSettlement('resolved', 'open')).toBe('all')
    expect(tabForSettlement('open', 'won')).toBe('all')
    expect(tabForSettlement('orders', 'lost')).toBe('all')
  })
})
