import { describe, expect, it } from 'vitest'
import { isStale, STALE_AFTER_MS, utcClock } from './staleness'

describe('isStale', () => {
  const now = Date.UTC(2026, 11, 3, 23, 49, 23)

  it('is false before the first list and while fresh', () => {
    expect(isStale(0, now)).toBe(false)
    expect(isStale(now, now)).toBe(false)
    expect(isStale(now - STALE_AFTER_MS, now)).toBe(false)
  })

  it('is true once two polls have been missed', () => {
    expect(isStale(now - STALE_AFTER_MS - 1, now)).toBe(true)
    expect(isStale(now - 10 * 60_000, now)).toBe(true)
  })
})

describe('utcClock', () => {
  it('formats the UTC time of day', () => {
    expect(utcClock(Date.UTC(2026, 11, 3, 23, 49, 23, 521))).toBe('23:49:23 UTC')
    expect(utcClock(Date.UTC(2026, 0, 1, 4, 5, 6))).toBe('04:05:06 UTC')
  })
})
