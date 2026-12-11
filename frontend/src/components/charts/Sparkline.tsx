import { useId } from 'react'
import { linePath, linearScale } from '../../features/markets/chart'
import type { SparklinePoint } from '../../types/sparkline'
import { formatPrice } from '../../utils/format'
import { areaPath, sharedDomain, sparklineToPoints, timeDomain, trendDirection } from './series'

interface SparklineProps {
  points: SparklinePoint[]
  // "7-day trend" — prefixed to the accessible label.
  label: string
  // neutral: grey ink. trend: green when the series ends above where it
  // started, red when below, with a fading fill (market cards and table
  // rows, M2c).
  tone?: 'neutral' | 'trend'
  width?: number
  height?: number
}

const PAD = 3

const TREND_COLOR = { up: 'var(--color-up)', down: 'var(--color-down)', flat: 'var(--color-fg-3)' }
const TREND_WORD = { up: 'up', down: 'down', flat: 'flat' }

// A tiny trend line with no axes; the last point is marked. One unbroken
// line across a gap in the recordings (owner, 2026-12-11): broken into
// runs and stray dots, rows with gaps looked unlike the rest. The price
// charts, which have axes and room, keep their gaps.
const NO_GAPS = Infinity
export default function Sparkline({
  points,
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
          <path d={areaPath(chartPoints, x, y, NO_GAPS, height)} fill={`url(#${gradientId})`} />
        </>
      )}
      <path
        d={linePath(chartPoints, x, y, NO_GAPS)}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={x(last.time)} cy={y(last.value)} r={2} fill={tone === 'trend' ? stroke : 'var(--color-fg-2)'} />
    </svg>
  )
}
