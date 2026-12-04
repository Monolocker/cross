import { describe, expect, it } from 'vitest'
import type { ChartPoint } from '../../features/markets/chart'
import {
  areaPath,
  mirrorPoints,
  sharedDomain,
  sparklineMaxStepMs,
  sparklineToPoints,
  timeDomain,
  trendDirection,
} from './series'

const point = (time: number, value: number): ChartPoint => ({ time, value, trades: null, volume: null })

describe('series helpers', () => {
  it('mirrors a side-0 history into side 1', () => {
    expect(mirrorPoints([point(1, 0.6), point(2, 0.25)]).map((p) => p.value)).toEqual([0.4, 0.75])
  })

  it('converts sparkline seconds to milliseconds', () => {
    expect(sparklineToPoints([[1_700_000_000, 0.5]])).toEqual([point(1_700_000_000_000, 0.5)])
  })

  it('allows two buckets between neighbours before calling it a gap', () => {
    expect(sparklineMaxStepMs(48 * 1000, 48)).toBe(2000)
    expect(sparklineMaxStepMs(1000, 0)).toBe(Infinity)
  })

  it('pads a shared domain by 10% (at least 1¢) and clamps to 0..1', () => {
    const [min, max] = sharedDomain([[point(1, 0.4)], [point(1, 0.6)]]) ?? [0, 0]
    expect(min).toBeCloseTo(0.38)
    expect(max).toBeCloseTo(0.62)
    expect(sharedDomain([[point(1, 0.995)]])).toEqual([0.985, 1])
    expect(sharedDomain([[], []])).toBeNull()
  })

  it('spans every series in time', () => {
    expect(timeDomain([[point(5, 0.1)], [point(2, 0.1), point(9, 0.1)]])).toEqual([2, 9])
    expect(timeDomain([])).toBeNull()
  })

  it('reads the direction from first to last point, flat under 0.1¢', () => {
    expect(trendDirection([point(1, 0.4), point(2, 0.1), point(3, 0.5)])).toBe('up')
    expect(trendDirection([point(1, 0.4), point(2, 0.39)])).toBe('down')
    expect(trendDirection([point(1, 0.4), point(2, 0.4005)])).toBe('flat')
    expect(trendDirection([])).toBe('flat')
  })

  it('closes each continuous run down to the baseline and skips lone points', () => {
    const identity = (value: number) => value
    const points = [point(0, 1), point(1, 2), point(10, 3), point(20, 4), point(21, 5)]
    expect(areaPath(points, identity, identity, 2, 0)).toBe(
      'M0.0,1.0 L1.0,2.0 L1.0,0.0 L0.0,0.0 Z M20.0,4.0 L21.0,5.0 L21.0,0.0 L20.0,0.0 Z',
    )
  })
})
