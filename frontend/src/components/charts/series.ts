import type { ChartPoint } from '../../features/markets/chart'
import type { SparklinePoint } from '../../types/sparkline'

// Chart series helpers (M2b). Pure functions, tested in series.test.ts.

// The three validated series colors, in fixed order (see --series-* in
// app.css). Color follows the outcome's position, never its rank among
// what happens to be visible.
export const SERIES_COLORS = ['var(--color-series-1)', 'var(--color-series-2)', 'var(--color-series-3)'] as const
export const MAX_SERIES = SERIES_COLORS.length

// A binary market's two sides share one book, so side 1's price is
// exactly 1 − side 0's (the backend's candles are side 0 only).
export function mirrorPoints(points: ChartPoint[]): ChartPoint[] {
  return points.map((point) => ({ ...point, value: 1 - point.value }))
}

// Sparkline points arrive as [unix seconds, price]; the chart math works
// in milliseconds.
export function sparklineToPoints(points: SparklinePoint[]): ChartPoint[] {
  return points.map(([seconds, value]) => ({ time: seconds * 1000, value, trades: null, volume: null }))
}

// Largest step between two points that still counts as continuous. The
// backend keeps the last recording in each of `buckets` equal slices of
// the window and skips empty slices, so neighbours can sit up to two
// slices apart; anything further is a gap in the recordings.
export function sparklineMaxStepMs(windowMs: number, buckets: number): number {
  return buckets > 0 ? (windowMs / buckets) * 2 : Infinity
}

// The price range shared by several series: min..max over all of them,
// padded like valueDomain (10%, at least 1¢) and clamped to 0..1.
export function sharedDomain(series: ChartPoint[][]): [number, number] | null {
  const values = series.flatMap((points) => points.map((point) => point.value))
  if (values.length === 0) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max((max - min) * 0.1, 0.01)
  return [Math.max(0, min - pad), Math.min(1, max + pad)]
}

// The shared time span of several series, or null when there is nothing
// to draw.
export function timeDomain(series: ChartPoint[][]): [number, number] | null {
  const times = series.flatMap((points) => points.map((point) => point.time))
  if (times.length === 0) return null
  return [Math.min(...times), Math.max(...times)]
}

export type TrendDirection = 'up' | 'down' | 'flat'

// Which way a series moved from its first point to its last. Moves under
// a tenth of a cent (the smallest step a price label shows) are flat.
export function trendDirection(points: ChartPoint[]): TrendDirection {
  const first = points[0]
  const last = points[points.length - 1]
  if (first === undefined || last === undefined) return 'flat'
  const move = last.value - first.value
  return Math.abs(move) < 0.001 ? 'flat' : move > 0 ? 'up' : 'down'
}

// The filled area under a line, closed down to `baseline` (an SVG y).
// Gap-aware like linePath: each continuous run gets its own shape, and a
// lone point (a run of one) gets none, so a gap stays empty.
export function areaPath(
  points: ChartPoint[],
  x: (time: number) => number,
  y: (value: number) => number,
  maxStepMs: number,
  baseline: number,
): string {
  const runs: ChartPoint[][] = []
  points.forEach((point, index) => {
    const previous = points[index - 1]
    if (previous === undefined || point.time - previous.time > maxStepMs) runs.push([point])
    else runs[runs.length - 1].push(point)
  })
  return runs
    .filter((run) => run.length > 1)
    .map((run) => {
      const line = run.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.time).toFixed(1)},${y(point.value).toFixed(1)}`)
      const start = x(run[0].time).toFixed(1)
      const end = x(run[run.length - 1].time).toFixed(1)
      return `${line.join(' ')} L${end},${baseline.toFixed(1)} L${start},${baseline.toFixed(1)} Z`
    })
    .join(' ')
}
