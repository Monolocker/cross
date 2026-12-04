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
