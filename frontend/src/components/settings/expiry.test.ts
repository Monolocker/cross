import { describe, expect, it } from 'vitest'
import { keyStatus, timeLeft } from './expiry'

const NOW = Date.parse('2026-12-04T21:39:00Z')
const MIN = 60_000

describe('timeLeft', () => {
  it('reads hours and minutes', () => {
    expect(timeLeft(NOW + (23 * 60 + 12) * MIN, NOW)).toEqual({ text: 'in 23h 12m', soon: false, expired: false })
  })
  it('reads days for a long key', () => {
    expect(timeLeft(NOW + (2 * 24 * 60 + 3 * 60) * MIN, NOW).text).toBe('in 2d 3h')
  })
  it('is soon under an hour', () => {
    expect(timeLeft(NOW + 45 * MIN, NOW)).toEqual({ text: 'in 45m', soon: true, expired: false })
    expect(timeLeft(NOW + 20_000, NOW)).toEqual({ text: 'in under a minute', soon: true, expired: false })
  })
  it('is expired at or past the time', () => {
    expect(timeLeft(NOW, NOW)).toEqual({ text: 'expired', soon: false, expired: true })
    expect(timeLeft(NOW - MIN, NOW).expired).toBe(true)
  })
})

describe('keyStatus', () => {
  it('distinguishes no key from an expired key still in the open tab', () => {
    expect(keyStatus(null).label).toBe('Not approved')
    expect(keyStatus(timeLeft(NOW, NOW)).label).toBe('Expired')
  })
  it('changes the badge below one hour', () => {
    expect(keyStatus(timeLeft(NOW + 60 * MIN, NOW)).label).toBe('Approved')
    expect(keyStatus(timeLeft(NOW + 59 * MIN, NOW)).label).toBe('Expiring soon')
  })
})
