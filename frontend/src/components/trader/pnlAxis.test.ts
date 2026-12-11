import { describe, expect, it } from 'vitest'
import { compactUsd, niceStep, niceTicks } from './pnlAxis'

describe('niceStep', () => {
  it('rounds to 1, 2, 2.5 or 5 times a power of ten', () => {
    expect(niceStep(37_700, 4)).toBe(20_000)
    expect(niceStep(37_700, 5)).toBe(10_000)
    expect(niceStep(9, 4)).toBe(5)
    expect(niceStep(0, 4)).toBe(1)
  })
})

describe('niceTicks', () => {
  it('covers the domain with round values, zero included', () => {
    expect(niceTicks([-5_200, 32_500], 5)).toEqual([0, 10_000, 20_000, 30_000])
    expect(niceTicks([-12, 3], 4)).toEqual([-10, -5, 0])
  })
  it('never yields negative zero or float noise', () => {
    expect(niceTicks([-0.3, 0.7], 5).every((tick) => !Object.is(tick, -0))).toBe(true)
    expect(niceTicks([0, 1], 5)).toEqual([0, 0.25, 0.5, 0.75, 1])
  })
})

describe('compactUsd', () => {
  it('signs with a real minus', () => {
    expect(compactUsd(32_500)).toBe('+$32.5K')
    expect(compactUsd(-5_000)).toBe('−$5K')
    expect(compactUsd(0)).toBe('$0')
  })
})
