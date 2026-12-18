import { describe, expect, it } from 'vitest'
import { limitOrder, orderAction } from '../../features/trading/actions'
import { reusableSize, type EventReference } from './eventReference'
import { bookBlock, reviewMatches, validationMessages } from './review'

const ask = { px: 0.42, sz: 100 }
const fetch = {
  data: { bestBid: null, bestAsk: ask, asks: [ask], bids: [] },
  dataUpdatedAt: 1000,
  isFetchedAfterMount: true,
  failureCount: 0,
  isError: false,
}
const approval = { address: '0x00000000000000000000000000000000c0ffee01' as const, validUntil: 100000 }
const order = limitOrder({ asset: 201150, isBuy: true, price: '0.41', size: '100', tif: 'Gtc' })
const action = orderAction([order])
const reviewed = { ...approval, action }

describe('Testnet review', () => {
  it('requires a new fetch when reopening even with a recent cached book', () => {
    expect(bookBlock({ ...fetch, isFetchedAfterMount: false }, 1100)).toMatch(/Waiting/)
    expect(bookBlock(fetch, 1100)).toBeNull()
  })
  it('accepts a recently fetched one-sided book and pauses only after 15 seconds', () => {
    expect(bookBlock(fetch, 16000)).toBeNull()
    expect(bookBlock(fetch, 16001)).toMatch(/15 seconds/)
  })
  it('pauses on missing data, missing fetch time or the first failed retry even with a cached book', () => {
    expect(bookBlock({ ...fetch, data: null }, 2000)).toMatch(/Waiting/)
    expect(bookBlock({ ...fetch, dataUpdatedAt: 0 }, 2000)).toMatch(/Waiting/)
    expect(bookBlock({ ...fetch, failureCount: 1 }, 2000)).toMatch(/failed/)
    expect(bookBlock({ ...fetch, isError: true }, 2000)).toMatch(/failed/)
  })
  it('requires the exact checked action, approval and a usable book', () => {
    expect(reviewMatches(reviewed, structuredClone(action), approval, false)).toBe(true)
    expect(reviewMatches(reviewed, null, approval, false)).toBe(false)
    expect(reviewMatches(reviewed, orderAction([{ ...order, p: '0.40' }]), approval, false)).toBe(false)
    expect(reviewMatches(reviewed, action, null, false)).toBe(false)
    expect(reviewMatches(reviewed, action, { ...approval, address: '0x00000000000000000000000000000000c0ffee02' }, false)).toBe(false)
    expect(reviewMatches(reviewed, action, { ...approval, validUntil: 123 }, false)).toBe(false)
    expect(reviewMatches(reviewed, action, approval, true)).toBe(false)
  })
  it('keeps global errors visible and associates touched field messages', () => {
    const errors = ['Enter a size', 'Price must be valid', 'Slippage is too large', 'Insufficient funds']
    expect(validationMessages(errors, { price: true })).toEqual({ fields: { price: errors[1] }, form: [errors[3]] })
    expect(validationMessages(errors, { size: true, slippage: true }).fields).toEqual({ size: errors[0], slippage: errors[2] })
  })
})

describe('Event quantity reuse', () => {
  const reference: EventReference = {
    marketId: '1488',
    question: 'Bills',
    side: 1,
    sideLabel: 'No',
    sizeText: '500',
    inspected: 'kalshi',
  }
  it('offers only a valid whole contract count, without transferring side, venue or price', () => {
    expect(reusableSize(reference)).toBe('500')
    expect(reusableSize({ ...reference, sizeText: '12.0' })).toBe('12')
    expect(reusableSize()).toBeNull()
    for (const sizeText of ['', '0', '-1', '1.5', '1000001', 'NaN']) {
      expect(reusableSize({ ...reference, sizeText })).toBeNull()
    }
  })
})
