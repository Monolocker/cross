import { describe, expect, it } from 'vitest'
import { pnlSegments } from './pnlSegments'

const point = (time: number, value: number) => ({ time, value })

describe('signed PnL steps', () => {
  it('splits a zero crossing at the actual jump, even when it reverses immediately', () => {
    const points = [point(0, 8), point(10, -5), point(12, 4)]
    expect(pnlSegments(points)).toEqual([
      { tone: 'up', points: [points[0], point(10, 0)] },
      { tone: 'down', points: [point(10, 0), points[1], point(12, 0)] },
      { tone: 'up', points: [point(12, 0), points[2]] },
    ])
  })

  it('keeps a profitable pullback green and a recovery below zero red', () => {
    const points = [0, 10, 7, 0, 0, -8, -3, 0].map((value, time) => point(time, value))
    expect(pnlSegments(points).map((part) => part.tone)).toEqual(['flat', 'up', 'flat', 'down', 'flat'])
    expect(pnlSegments([point(0, 0), point(1, 0)])[0].tone).toBe('flat')
  })
})
