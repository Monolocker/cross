import { describe, expect, it } from 'vitest'
import type { ExecutionEstimate, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { estimateForSide, withLatestWalk } from './latestAsk'
import { sideAsks } from './outcomes'

const CHECKED = '2026-12-04T21:35:00Z'
const WALKED = '2026-12-04T21:39:40Z'

function market(quality: 'tight' | 'unreliable' = 'tight'): OutcomeMarket {
  return {
    id: '53892',
    sides: [
      { index: 0, label: 'Yes', coin: '#538920', price: 0.155 },
      { index: 1, label: 'No', coin: '#538921', price: 0.845 },
    ],
    book: { quality, source: 'sweep', bid: 0.15, ask: 0.1599, spread: 0.0099, checkedAt: CHECKED },
  } as unknown as OutcomeMarket
}

function estimate(row: Partial<VenueCost>, extra: Partial<ExecutionEstimate> = {}): ExecutionEstimate {
  return {
    marketId: '53892',
    size: 500,
    side: 0,
    settlesAt: null,
    assumptions: [],
    venues: [{ venue: 'hyperliquid', bestAsk: 0.16, bookTime: WALKED, error: null, ...row } as VenueCost],
    ...extra,
  }
}

describe('estimateForSide', () => {
  it('keeps a previous size only on the priced market and side', () => {
    const yes = estimate({}, { side: undefined })
    const no = estimate({}, { side: 1 })
    expect(estimateForSide(yes, '53892', 0)).toBe(yes)
    expect(estimateForSide(no, '53892', 1)).toBe(no)
    expect(estimateForSide(yes, '53892', 1)).toBeUndefined()
    expect(estimateForSide(no, '53892', 0)).toBeUndefined()
    expect(estimateForSide(no, '1488', 1)).toBeUndefined()
    expect(estimateForSide(undefined, '53892', 0)).toBeUndefined()
  })
})

describe('withLatestWalk', () => {
  it('takes the priced Yes side from a newer walk and keeps No from the book check', () => {
    const { market: page, times } = withLatestWalk(market(), estimate({}), 0)
    expect(sideAsks(page)).toEqual({ yes: 0.16, no: 0.85 })
    expect(times).toEqual({ yes: WALKED, no: CHECKED })
    expect(page.book?.spread).toBeCloseTo(0.01)
  })

  it('turns a walked No ask back into the Yes bid', () => {
    const { market: page, times } = withLatestWalk(market(), estimate({ bestAsk: 0.8462 }, { side: 1 }), 1)
    const asks = sideAsks(page)
    expect(asks.yes).toBe(0.1599)
    expect(asks.no).toBeCloseTo(0.8462)
    expect(times).toEqual({ yes: CHECKED, no: WALKED })
  })

  it('ignores a walk for the other side, another market, an error or an older book', () => {
    const base = market()
    expect(withLatestWalk(base, estimate({}, { side: 1 }), 0).market).toBe(base)
    expect(withLatestWalk(base, estimate({}, { marketId: '1488' }), 0).market).toBe(base)
    expect(withLatestWalk(base, estimate({ error: 'Book unavailable' }), 0).market).toBe(base)
    expect(withLatestWalk(base, estimate({ bookTime: '2026-12-04T21:30:00Z' }), 0).market).toBe(base)
    expect(withLatestWalk(base, estimate({ bookTime: null }), 0).market).toBe(base)
    expect(withLatestWalk(base, undefined, 0).times).toEqual({ yes: CHECKED, no: CHECKED })
  })

  it('reads a missing side as Yes, as older backends priced only Yes', () => {
    expect(sideAsks(withLatestWalk(market(), estimate({}, { side: undefined }), 0).market).yes).toBe(0.16)
  })

  it('still shows no ask on an unreliable book', () => {
    expect(sideAsks(withLatestWalk(market('unreliable'), estimate({}), 0).market)).toEqual({ yes: null, no: null })
  })

  it('says the side has no ask when the walk found none', () => {
    expect(sideAsks(withLatestWalk(market(), estimate({ bestAsk: null }), 0).market).yes).toBeNull()
  })
})
