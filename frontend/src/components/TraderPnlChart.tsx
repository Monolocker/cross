import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatChartTime, linearScale } from '../features/markets/chart'
import { pnlDomain, stepPath, valueIndexAt, type PnlChartPoint } from '../features/trader/chart'
import type { LeaderboardWindow } from '../types/leaderboard'
import type { PnlPoint } from '../types/trader'
import { formatTime } from '../utils/format'
import { useElementWidth } from './charts/useElementWidth'
import { tone, TONE_TEXT, usd } from './portfolio/format'
import { compactUsd, niceTicks } from './trader/pnlAxis'
import { pnlSegments } from './trader/pnlSegments'

const PAD = { top: 8, right: 64, bottom: 22, left: 4 }
const Y_TICKS = 5
const LINE = { up: 'var(--color-up)', down: 'var(--color-down)', flat: 'var(--color-fg-3)' }

interface TraderPnlChartProps {
  series: PnlPoint[]
  timeWindow: LeaderboardWindow
  height?: number
}

// Cumulative realized PnL after fees over the window (26.3; on the M2b
// chart look in M7): a step line, since realized PnL moves in jumps.
// Drawn at the container's real width, recessive dashed grid with round
// ticks, a dashed zero line, and a readout above that shows the latest
// value or the value at the crosshair (pointer, or ←/→/Home/End).
function TraderPnlChart({ series, timeWindow, height = 260 }: TraderPnlChartProps) {
  const patternId = useId()
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const [announcement, setAnnouncement] = useState('')
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const points: PnlChartPoint[] = series.map((point) => ({ time: Date.parse(point.time), value: point.pnl }))
  if (points.length < 2) {
    return <p className="py-8 text-center text-base text-fg-3">No realized PnL in this window.</p>
  }

  const first = points[0]
  const last = points[points.length - 1]
  // 1-day buckets only need dates on the axis; finer ones need times.
  const interval = timeWindow === 'all' ? '1d' : '1h'
  const plotWidth = Math.max(width - PAD.left - PAD.right, 0)
  const plotBottom = height - PAD.bottom
  const x = linearScale([first.time, last.time], [PAD.left, PAD.left + plotWidth])
  const xToTime = linearScale([PAD.left, PAD.left + plotWidth], [first.time, last.time])
  const yDomain = pnlDomain(points)
  const y = linearScale(yDomain, [plotBottom, PAD.top])

  const hovered = hoverIndex !== null ? (points[hoverIndex] ?? null) : null
  const shown = hovered ?? last
  const time = formatTime(new Date(shown.time).toISOString())

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setHoverIndex(valueIndexAt(points, xToTime(event.clientX - box.left)))
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const current = hoverIndex ?? points.length - 1
    let next: number | null = null
    if (event.key === 'ArrowLeft') next = Math.max(current - 1, 0)
    else if (event.key === 'ArrowRight') next = Math.min(current + 1, points.length - 1)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = points.length - 1
    else if (event.key === 'Escape') {
      setHoverIndex(null)
      setAnnouncement(`Latest net PnL ${usd(last.value, true)}`)
      return
    }
    if (next !== null) {
      event.preventDefault()
      setHoverIndex(next)
      const point = points[next]
      const stamp = formatTime(series[next].time)
      setAnnouncement([`Net PnL ${usd(point.value, true)}`, stamp?.utc, stamp?.local].filter(Boolean).join(', '))
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      <div className="mt-1 flex min-h-5 flex-wrap items-baseline justify-end gap-x-3 gap-y-1 text-sm" aria-live="off">
        {hovered && (
          <span className={`font-mono font-medium tabular-nums ${TONE_TEXT[tone(shown.value)]}`}>{usd(shown.value, true)}</span>
        )}
        <span className="font-mono text-xs text-fg-3 tabular-nums">
          {!hovered && 'Latest · '}
          {time?.utc ?? formatChartTime(shown.time, interval)}
          {time?.local && <span className="whitespace-nowrap"> ({time.local})</span>}
        </span>
      </div>
      <div ref={ref} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`Cumulative realized PnL from ${usd(first.value, true)} to ${usd(last.value, true)}. Use the arrow keys to read earlier values.`}
            tabIndex={0}
            className="block cursor-crosshair rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIndex(null)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setHoverIndex(null)
              setAnnouncement('')
            }}
          >
            <defs>
              {(['up', 'down'] as const).map((sign) => (
                <pattern key={sign} id={`${patternId}-${sign}`} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(-25)">
                  <path d="M0 1H5" stroke={LINE[sign]} strokeOpacity="0.16" />
                </pattern>
              ))}
            </defs>
            {niceTicks(yDomain, Y_TICKS).map((value) => (
              <g key={value}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + plotWidth}
                  y1={y(value)}
                  y2={y(value)}
                  stroke={value === 0 ? 'var(--color-fg-4)' : 'var(--color-line)'}
                  strokeDasharray={value === 0 ? '4 4' : '2 4'}
                />
                <text
                  x={width - 4}
                  y={y(value)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-fg-3 font-mono text-xs tabular-nums"
                >
                  {compactUsd(value)}
                </text>
              </g>
            ))}

            <text x={PAD.left} y={height - 4} className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(first.time, '1d')}
            </text>
            <text x={PAD.left + plotWidth} y={height - 4} textAnchor="end" className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(last.time, '1d')}
            </text>

            {pnlSegments(points).map((segment, index) => {
              const path = stepPath(segment.points, x, y)
              return (
                <g key={index}>
                  {segment.tone !== 'flat' && (
                    <path d={`${path} V${y(0)} H${x(segment.points[0].time)} Z`} fill={`url(#${patternId}-${segment.tone})`} />
                  )}
                  <path d={path} fill="none" stroke={LINE[segment.tone]} strokeWidth={2} strokeLinejoin="round" />
                </g>
              )
            })}

            {hovered === null ? (
              <circle cx={x(last.time)} cy={y(last.value)} r={4} fill={LINE[tone(last.value)]} stroke="var(--color-surface)" strokeWidth={2} />
            ) : (
              <g aria-hidden="true">
                <line
                  x1={x(hovered.time)}
                  x2={x(hovered.time)}
                  y1={PAD.top}
                  y2={plotBottom}
                  stroke="var(--color-fg-4)"
                  strokeWidth={1}
                />
                <circle
                  cx={x(hovered.time)}
                  cy={y(hovered.value)}
                  r={4}
                  fill={LINE[tone(hovered.value)]}
                  stroke="var(--color-surface)"
                  strokeWidth={2}
                />
              </g>
            )}
          </svg>
        )}
      </div>
    </div>
  )
}

export default TraderPnlChart
