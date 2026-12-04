import { linePath, linearScale, isolatedIndices } from '../../features/markets/chart'
import type { SparklinePoint } from '../../types/sparkline'
import { formatPrice } from '../../utils/format'
import { sharedDomain, sparklineMaxStepMs, sparklineToPoints, timeDomain } from './series'

interface SparklineProps {
  points: SparklinePoint[]
  // The window the series covers and how many buckets it was cut into,
  // which together set what counts as a gap.
  windowMs: number
  buckets: number
  // "7-day trend" — prefixed to the accessible label.
  label: string
  width?: number
  height?: number
}

const PAD = 3

// A tiny trend line for a table row (M2b). Neutral ink, not up/down
// color: the 24h column already carries direction, and a green or red
// line here would compete with it. The last point is marked.
export default function Sparkline({ points, windowMs, buckets, label, width = 80, height = 24 }: SparklineProps) {
  const chartPoints = sparklineToPoints(points)
  const yDomain = sharedDomain([chartPoints])
  const xDomain = timeDomain([chartPoints])
  const first = chartPoints[0]
  const last = chartPoints[chartPoints.length - 1]
  if (yDomain === null || xDomain === null || first === undefined || last === undefined) return null

  const x = linearScale(xDomain, [PAD, width - PAD])
  const y = linearScale(yDomain, [height - PAD, PAD])
  const maxStepMs = sparklineMaxStepMs(windowMs, buckets)

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={`${label}: ${formatPrice(first.value)} to ${formatPrice(last.value)}`}
      className="ml-auto block"
    >
      <path
        d={linePath(chartPoints, x, y, maxStepMs)}
        fill="none"
        stroke="var(--color-fg-3)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {isolatedIndices(chartPoints, maxStepMs).map((index) => (
        <circle key={index} cx={x(chartPoints[index].time)} cy={y(chartPoints[index].value)} r={1.5} fill="var(--color-fg-3)" />
      ))}
      <circle cx={x(last.time)} cy={y(last.value)} r={2} fill="var(--color-fg-2)" />
    </svg>
  )
}
