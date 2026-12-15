import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'
import {
  INTERVAL_MS,
  formatChartTime,
  isolatedIndices,
  linePath,
  linearScale,
  nearestIndex,
  ticks,
  type ChartPoint,
} from '../../features/markets/chart'
import { formatPrice, formatTime } from '../../utils/format'
import { sharedDomain, timeDomain } from './series'
import { useElementWidth } from './useElementWidth'

export interface LineSeries {
  key: string
  label: string
  // A series token, e.g. "var(--color-series-1)". Marks only: the legend
  // text stays in the text tokens.
  color: string
  points: ChartPoint[]
}

interface LineChartProps {
  series: LineSeries[]
  // Candle interval ("1h"): sets the gap threshold and the time format.
  interval: string
  height?: number
  // Names the chart for screen readers, e.g. "Price history, 1W".
  label: string
  className?: string
}

// Room for the y labels on the right and the time labels underneath.
const PAD = { top: 8, right: 52, bottom: 22, left: 4 }
const Y_TICKS = 4

// A multi-series price chart in cents (M2b), hand-built SVG drawn at the
// container's real width. Gaps in the data stay gaps in the line. The
// legend above the plot doubles as the readout: it shows each series'
// latest price, or its price at the crosshair while hovering or while
// the arrow keys step through time.
export default function LineChart({ series, interval, height = 200, label, className }: LineChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const [announcement, setAnnouncement] = useState('')
  const [hoverTime, setHoverTime] = useState<number | null>(null)

  const all = series.map((one) => one.points)
  const yDomain = sharedDomain(all)
  const xDomain = timeDomain(all)
  const maxStepMs = (INTERVAL_MS[interval] ?? Infinity) * 1.5
  // The densest series sets the steps the keyboard and pointer snap to.
  const steps = series.reduce<ChartPoint[]>((longest, one) => (one.points.length > longest.length ? one.points : longest), [])

  const plotWidth = Math.max(width - PAD.left - PAD.right, 0)
  const plotBottom = height - PAD.bottom
  const x = linearScale(xDomain ?? [0, 1], [PAD.left, PAD.left + plotWidth])
  const xToTime = linearScale([PAD.left, PAD.left + plotWidth], xDomain ?? [0, 1])
  const y = linearScale(yDomain ?? [0, 1], [plotBottom, PAD.top])

  function valueAt(points: ChartPoint[], time: number | null): ChartPoint | null {
    if (points.length === 0) return null
    if (time === null) return points[points.length - 1]
    const index = nearestIndex(points, time)
    return index === null ? null : points[index]
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const index = nearestIndex(steps, xToTime(event.clientX - box.left))
    setHoverTime(index === null ? null : steps[index].time)
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (steps.length === 0) return
    const current = hoverTime === null ? steps.length - 1 : (nearestIndex(steps, hoverTime) ?? steps.length - 1)
    let next: number | null = null
    if (event.key === 'ArrowLeft') next = Math.max(current - 1, 0)
    else if (event.key === 'ArrowRight') next = Math.min(current + 1, steps.length - 1)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = steps.length - 1
    else if (event.key === 'Escape') {
      setHoverTime(null)
      setAnnouncement('Latest prices')
      return
    }
    if (next !== null) {
      event.preventDefault()
      const time = steps[next].time
      setHoverTime(time)
      const values = series.map((one) => {
        const point = valueAt(one.points, time)
        return `${one.label} ${point ? formatPrice(point.value) : 'unavailable'}`
      })
      const stamp = formatTime(new Date(time).toISOString())
      setAnnouncement([stamp?.utc, stamp?.local, ...values].filter(Boolean).join(', '))
    }
  }

  const summary = series
    .map((one) => {
      const first = one.points[0]
      const last = one.points[one.points.length - 1]
      return first !== undefined && last !== undefined
        ? `${one.label} from ${formatPrice(first.value)} to ${formatPrice(last.value)}`
        : `${one.label}: no data`
    })
    .join('; ')

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      {/* Legend and readout. Identity is never color alone: each swatch
          sits beside the outcome's name and price. */}
      <div className="flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-live="off">
        {series.map((one) => {
          const point = valueAt(one.points, hoverTime)
          return (
            <span key={one.key} className="flex items-center gap-1.5 text-fg-2">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: one.color }} aria-hidden="true" />
              {one.label}
              <span className="font-mono text-fg tabular-nums">{point !== null ? formatPrice(point.value) : '—'}</span>
            </span>
          )
        })}
        <span className="ml-auto font-mono text-xs text-fg-3 tabular-nums">
          {hoverTime !== null ? formatChartTime(hoverTime, interval) : 'Latest'}
        </span>
      </div>

      <div ref={ref} className="relative w-full" style={{ height }}>
        {width > 0 && yDomain !== null && xDomain !== null && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${label}. ${summary}. Use the arrow keys to read earlier prices.`}
            tabIndex={0}
            className="block cursor-crosshair rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverTime(null)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setHoverTime(null)
              setAnnouncement('')
            }}
          >
            {/* Recessive grid and y labels, in cents. */}
            {ticks(yDomain, Y_TICKS).map((value) => (
              <g key={value}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + plotWidth}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="var(--color-line)"
                  strokeDasharray="2 4"
                />
                <text
                  x={width - 4}
                  y={y(value)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-fg-3 font-mono text-xs tabular-nums"
                >
                  {formatPrice(value)}
                </text>
              </g>
            ))}

            {/* Time axis: first and last point, UTC. */}
            <text x={PAD.left} y={height - 4} className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(xDomain[0], interval)}
            </text>
            <text x={PAD.left + plotWidth} y={height - 4} textAnchor="end" className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(xDomain[1], interval)}
            </text>

            {series.map((one) => {
              const last = one.points[one.points.length - 1]
              return (
                <g key={one.key}>
                  <path
                    d={linePath(one.points, x, y, maxStepMs)}
                    fill="none"
                    stroke={one.color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {/* A point with gaps on both sides cannot be a line. */}
                  {isolatedIndices(one.points, maxStepMs).map((index) => (
                    <circle key={index} cx={x(one.points[index].time)} cy={y(one.points[index].value)} r={2} fill={one.color} />
                  ))}
                  {last !== undefined && hoverTime === null && (
                    <circle
                      cx={x(last.time)}
                      cy={y(last.value)}
                      r={4}
                      fill={one.color}
                      stroke="var(--color-surface)"
                      strokeWidth={2}
                    />
                  )}
                </g>
              )
            })}

            {hoverTime !== null && (
              <g aria-hidden="true">
                <line
                  x1={x(hoverTime)}
                  x2={x(hoverTime)}
                  y1={PAD.top}
                  y2={plotBottom}
                  stroke="var(--color-fg-4)"
                  strokeWidth={1}
                />
                {series.map((one) => {
                  const point = valueAt(one.points, hoverTime)
                  return point === null ? null : (
                    <circle
                      key={one.key}
                      cx={x(point.time)}
                      cy={y(point.value)}
                      r={4}
                      fill={one.color}
                      stroke="var(--color-surface)"
                      strokeWidth={2}
                    />
                  )
                })}
              </g>
            )}
          </svg>
        )}
      </div>
    </div>
  )
}
