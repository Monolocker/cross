import type { PnlChartPoint } from '../../features/trader/chart'
import { tone, type Tone } from '../portfolio/format'

// A realized change happens at the new timestamp. Split a jump across
// zero there, keeping both halves vertical and flat periods neutral.
export function pnlSegments(points: PnlChartPoint[]) {
  const segments: { tone: Tone; points: PnlChartPoint[] }[] = []
  for (const point of points) {
    const sign = tone(point.value)
    const current = segments.at(-1)
    if (!current) {
      segments.push({ tone: sign, points: [point] })
    } else if (current.tone === sign) {
      current.points.push(point)
    } else {
      const zero = { time: point.time, value: 0 }
      current.points.push(zero)
      segments.push({ tone: sign, points: sign === 'flat' ? [zero] : [zero, point] })
    }
  }
  return segments
}
