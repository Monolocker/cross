import { describe, expect, it } from 'vitest'
import { orderSentence, priceInCents } from './orderText'

describe('priceInCents', () => {
  it('shows a typed price in cents', () => {
    expect(priceInCents('0.42')).toBe('42.00¢')
    expect(priceInCents('0.75526')).toBe('75.53¢')
  })

  it('says nothing for a price that is not one yet', () => {
    expect(priceInCents('')).toBeNull()
    expect(priceInCents('0.')).toBeNull()
    expect(priceInCents('abc')).toBeNull()
    expect(priceInCents('1')).toBeNull()
    expect(priceInCents('0')).toBeNull()
  })
})

describe('orderSentence', () => {
  const base = {
    kind: 'limit' as const,
    isBuy: true,
    size: '100',
    sideName: 'Yes',
    price: '0.42',
    tif: 'Gtc' as const,
    notional: 42,
  }

  it('states a limit order', () => {
    expect(orderSentence(base)).toBe(
      'Buy 100 Yes at 0.42 (42.00¢), good till canceled (GTC). Order value 42.00 USDC.',
    )
  })

  it('states a market sell with its worst price', () => {
    expect(orderSentence({ ...base, kind: 'market', isBuy: false, price: '0.37', notional: 37 })).toBe(
      'Market sell 100 Yes no worse than 0.37 (37.00¢), fill now or cancel (IOC). Receives at least 37.00 USDC, before fees.',
    )
  })
})
