import { describe, expect, it } from 'vitest'
import { clockTime } from './clock'

describe('clockTime', () => {
  it('shows UTC to the second, 24-hour', () => {
    expect(clockTime('2026-12-04T21:37:03.924Z')?.utc).toBe('21:37:03 UTC')
    expect(clockTime('2026-12-04T00:05:09Z')?.utc).toBe('00:05:09 UTC')
  })

  it('gives a local time too', () => {
    expect(clockTime('2026-12-04T21:37:03Z')?.local).toMatch(/\d{1,2}:\d{2}:\d{2}/)
  })

  it('is null for no time or an unparseable one', () => {
    expect(clockTime(null)).toBeNull()
    expect(clockTime('soon')).toBeNull()
  })
})
