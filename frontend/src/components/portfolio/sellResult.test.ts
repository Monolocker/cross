import { describe, expect, it } from 'vitest'
import { ExchangeError } from '../../features/trading/client'
import { sellOutcome, thrownOutcome } from './sellResult'

describe('sellOutcome', () => {
  it('reads a full fill as sold', () => {
    expect(sellOutcome({ kind: 'filled', oid: 1, totalSz: '200.0', avgPx: '0.38' }, 200)).toBe('sold')
  })
  it('reads a smaller fill as partly sold', () => {
    expect(sellOutcome({ kind: 'filled', oid: 1, totalSz: '50.0', avgPx: '0.38' }, 200)).toBe('partly')
  })
  it('reads a resting order as resting', () => {
    expect(sellOutcome({ kind: 'resting', oid: 1 }, 200)).toBe('resting')
  })
  it('reads an error status as refused', () => {
    expect(sellOutcome({ kind: 'error', message: 'Insufficient balance' }, 200)).toBe('refused')
  })
})

describe('thrownOutcome', () => {
  it('reads an ExchangeError as refused', () => {
    expect(thrownOutcome(new ExchangeError('Fixture mode: orders are not sent.'))).toBe('refused')
  })
  it('reads anything else as unconfirmed', () => {
    expect(thrownOutcome(new TypeError('Failed to fetch'))).toBe('unconfirmed')
  })
})
