import { useId } from 'react'
import { linePath, linearScale, isolatedIndices } from '../../features/markets/chart'
import type { SparklinePoint } from '../../types/sparkline'
import { formatPrice } from '../../utils/format'
import { areaPath, sharedDomain, sparklineMaxStepMs, sparklineToPoints, timeDomain, trendDirection } from './series'

interface SparklineProps {
  points: SparklinePoint[]
  // The window the series covers and how many buckets it was cut into,
  // which together set what counts as a gap.
  windowMs: number
  buckets: number
  // "7-day trend" — prefixed to the accessible label.
  label: string
  // neutral: grey ink (table rows, where the 24h column carries
  // direction). trend: green when the series ends above where it
  // started, red when below, with a fading fill (market cards, M2c).
  tone?: 'neutral' | 'trend'
  width?: number
  height?: number
}

const PAD = 3

const TREND_COLOR = { up: 'var(--color-up)', down: 'var(--color-down)', flat: 'var(--color-fg-3)' }
const TREND_WORD = { up: 'up', down: 'down', flat: 'flat' }

// A tiny trend line with no axes; the last point is marked.
export default function Sparkline({
  points,
  windowMs,
  buckets,
  label,
  tone = 'neutral',
  width = 80,
  height = 24,
}: SparklineProps) {
  const gradientId = useId()
  const chartPoints = sparklineToPoints(points)
  const yDomain = sharedDomain([chartPoints])
  const xDomain = timeDomain([chartPoints])
  const first = chartPoints[0]
  const last = chartPoints[chartPoints.length - 1]
  if (yDomain === null || xDomain === null || first === undefined || last === undefined) return null

  const x = linearScale(xDomain, [PAD, width - PAD])
  const y = linearScale(yDomain, [height - PAD, PAD])
  const maxStepMs = sparklineMaxStepMs(windowMs, buckets)
  const direction = tone === 'trend' ? trendDirection(chartPoints) : 'flat'
  const stroke = TREND_COLOR[direction]
  const filled = tone === 'trend' && direction !== 'flat'
  const range = `${formatPrice(first.value)} to ${formatPrice(last.value)}`

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={tone === 'trend' ? `${label}, ${TREND_WORD[direction]}: ${range}` : `${label}: ${range}`}
      className="ml-auto block"
    >
      {filled && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.28} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={areaPath(chartPoints, x, y, maxStepMs, height)} fill={`url(#${gradientId})`} />
        </>
      )}
      <path
        d={linePath(chartPoints, x, y, maxStepMs)}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {isolatedIndices(chartPoints, maxStepMs).map((index) => (
        <circle key={index} cx={x(chartPoints[index].time)} cy={y(chartPoints[index].value)} r={1.5} fill={stroke} />
      ))}
      <circle cx={x(last.time)} cy={y(last.value)} r={2} fill={tone === 'trend' ? stroke : 'var(--color-fg-2)'} />
    </svg>
  )
}
