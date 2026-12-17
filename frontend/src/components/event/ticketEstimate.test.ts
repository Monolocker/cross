import { describe, expect, it } from 'vitest'
import type { VenueCost } from '../../types/execution'
import {
  estimatedSlippage,
  parseMaxSlippage,
  spreadDetail,
  estimatedAmounts,
  estimateState,
  ticketEstimate,
  typedContracts,
} from './ticketEstimate'

function cost(overrides: Partial<VenueCost> = {}): VenueCost {
  return {
    venue: 'hyperliquid',
    externalId: null,
    title: 'Will it rain?',
    matchLevel: null,
    filled: 500,
    unfilled: 0,
    bestAsk: 0.179,
    mid: 0.178,
    averagePrice: 0.1795,
    slippage: 0.0005,
    feeNow: 0,
    feeIfWins: 0.5,
    costPerContract: 0.1795,
    breakEven: 0.1797,
    feeBasis: 'Hyperliquid fee',
    warnings: [],
    bookTime: '2026-12-04T21:39:40Z',
    error: null,
    ...overrides,
  }
}

describe('ticketEstimate', () => {
  it('has nothing to say without a row', () => {
    expect(ticketEstimate(null, null, false)).toEqual({ row: null, warnings: [], cheaper: null })
    expect(ticketEstimate(cost({ error: 'Book unavailable' }), null, false).row).toBeNull()
  })

  it('is quiet on a good book where Hyperliquid is cheapest', () => {
    const hl = cost()
    expect(ticketEstimate(hl, hl, false)).toEqual({ row: hl, warnings: [], cheaper: null })
  })

  it('keeps unreliable fills out of cheaper-venue claims', () => {
    const hl = cost({ averagePrice: 0.9863, breakEven: 0.99 })
    const pm = cost({ venue: 'polymarket', breakEven: 0.2 })
    expect(ticketEstimate(hl, pm, true)).toEqual({ row: hl, warnings: [], cheaper: null })
  })

  it('explains a wide spread with actual fill values without an extra slippage warning', () => {
    const hl = cost({ bestAsk: 0.0769, averagePrice: 0.0966, slippage: 0.0197 })
    expect(ticketEstimate(hl, hl, false).warnings).toEqual([])
    expect(spreadDetail(hl)).toBe('Filling 500 contracts walks the book from 7.69¢ to a 9.66¢ average.')
  })

  it('compares the size-specific average with the Hyperliquid mid', () => {
    expect(estimatedSlippage(cost({ averagePrice: 0.27, bestAsk: 0.26, mid: 0.25 }))).toBeCloseTo(8)
    expect(estimatedSlippage(cost({ averagePrice: 0.25, mid: 0.25 }))).toBe(0)
    for (const patch of [{ mid: null }, { mid: 0 }, { unfilled: 2 }, { averagePrice: null }, { error: 'failed' }])
      expect(estimatedSlippage(cost(patch))).toBeNull()
  })

  it('accepts a percentage with up to two decimals', () => {
    expect(parseMaxSlippage('0')).toBe(0)
    expect(parseMaxSlippage('8.00')).toBe(8)
    expect(parseMaxSlippage('12.34')).toBe(12.34)
    for (const value of ['', '0.001', '8%', '-1', '101', '1e1']) expect(parseMaxSlippage(value)).toBeNull()
  })

  it('says when the book cannot fill the size', () => {
    const hl = cost({ filled: 320, unfilled: 180 })
    expect(ticketEstimate(hl, hl, false).warnings).toEqual(['The book can fill only 320 of 500 contracts right now.'])
  })

  it('names a venue that breaks even lower', () => {
    const result = ticketEstimate(cost({ breakEven: 0.2 }), cost({ venue: 'polymarket', breakEven: 0.19 }), false)
    expect(result.cheaper?.venue).toBe('polymarket')
    expect(result.cheaper?.saving).toBeCloseTo(0.01, 9)
  })
})

describe('typedContracts', () => {
  it('reads a size the page would price', () => {
    expect(typedContracts('500')).toBe(500)
    expect(typedContracts('1000000')).toBe(1_000_000)
  })

  it('rejects empty, zero, negative and too large', () => {
    for (const text of ['', ' ', '0', '-3', '1000001', 'abc', '1e3', '0x10']) expect(typedContracts(text)).toBeNull()
  })
})

describe('estimateState', () => {
  it('is invalid without a usable size', () => {
    expect(estimateState('0', 500, false)).toEqual({ kind: 'invalid' })
  })

  it('is updating while the estimate is for another size or loading', () => {
    expect(estimateState('1000', 500, false)).toEqual({ kind: 'updating', size: 1000 })
    expect(estimateState('500', 500, true)).toEqual({ kind: 'updating', size: 500 })
  })

  it('is current when the estimate is for the typed size', () => {
    expect(estimateState('500', 500, false)).toEqual({ kind: 'current', size: 500 })
  })
})

describe('mainnet estimate against indicative Testnet limits', () => {
  it('counts fees once and omits binary outcomes for scalars or partials', () => {
    const row = cost({ costPerContract: 0.2, feeNow: 2, feeIfWins: 0.7 })
    expect(estimatedAmounts(row, true)).toEqual({ total: 100, net: 399.3, warnings: [] })
    expect(estimatedAmounts(row, false).net).toBeNull()
    expect(estimatedAmounts({ ...row, unfilled: 1 }, true).total).toBeNull()
  })
  it('flags only conflicts beyond the limit, minimum or band', () => {
    expect(estimatedAmounts(cost({ bestAsk: 0.4, averagePrice: 0.45, filled: 2000 }), true).warnings).toHaveLength(0)
    expect(estimatedAmounts(cost({ bestAsk: 0.4, averagePrice: 0.451, filled: 2000 }), true).warnings).toHaveLength(2)
    expect(estimatedAmounts(cost({ averagePrice: 0.2, filled: 5 }), true).warnings).toHaveLength(0)
    expect(estimatedAmounts(cost({ averagePrice: 0.2, filled: 4 }), true).warnings).toHaveLength(1)
  })
})
