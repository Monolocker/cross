import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Callout } from '@/components/ui/callout'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '../api/markets'
import { usePriceHistory } from '../api/queries'
import {
  INTERVAL_MS,
  formatChartTime,
  isolatedIndices,
  linePath,
  linearScale,
  nearestIndex,
  ticks,
  toPoints,
  valueDomain,
} from '../features/markets/chart'
import type { CandleRange, PriceHistory } from '../types/candle'
import type { OutcomeMarket } from '../types/market'
import { formatPrice, formatVolume } from '../utils/format'
import { mirrorPoints } from './charts/series'
import { useElementWidth } from './charts/useElementWidth'

const RANGES: { value: CandleRange; label: string }[] = [
  { value: '1d', label: '1D' },
  { value: '1w', label: '1W' },
  { value: '1m', label: '1M' },
  { value: 'all', label: 'All' },
]

// Two stacked areas share one time axis (Milestone 19.3): the price line
// on top, the volume strip underneath. Drawn in real pixels at the
// panel's width (M3), with room for the y labels on the right.
const HEIGHT = 280
const PAD = { left: 4, right: 56 }
const PRICE_AREA = { top: 8, bottom: 188 }
const VOLUME_AREA = { top: 212, bottom: 254 }
const TIME_LABEL_Y = HEIGHT - 6
const LINE_COLOR = 'var(--color-series-1)'
// The second side's line (M3b), when both sides share the chart.
const SECOND_COLOR = 'var(--color-series-2)'

interface ChartSvgProps {
  history: PriceHistory
  // The first side's name ("Yes"), for the legend.
  sideLabel: string
  // The second side's name ("No") to draw it too, or null for one line.
  // Its price is 1 − the first side's (the books are merged), so its line
  // is the first side's history mirrored.
  secondLabel: string | null
}

function ChartSvg({ history, sideLabel, secondLabel }: ChartSvgProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const points = toPoints(history.candles)
  const second = secondLabel !== null ? mirrorPoints(points) : null
  const first = points[0]
  const last = points[points.length - 1]

  // Time runs left to right and is shared by both areas. Price and volume
  // run bottom to top, so their ranges are written [bottom, top]: SVG's
  // y axis grows DOWNWARD.
  const plotRight = Math.max(width - PAD.right, PAD.left + 1)
  const xDomain: [number, number] = [first.time, last.time]
  const xRange: [number, number] = [PAD.left, plotRight]
  const x = linearScale(xDomain, xRange)
  const xToTime = linearScale(xRange, xDomain)
  const yDomain = valueDomain(second !== null ? [...points, ...second] : points)
  const y = linearScale(yDomain, [PRICE_AREA.bottom, PRICE_AREA.top])

  // Recorded history (21.3) has no per-interval volume: then there is no
  // volume strip at all, rather than an empty one that would suggest
  // "nobody traded".
  const volumes = points.map((point) => point.volume).filter((volume): volume is number => volume !== null)
  const hasVolume = volumes.length > 0
  const maxVolume = hasVolume ? Math.max(...volumes) : 0
  const volumeY = linearScale([0, maxVolume], [VOLUME_AREA.bottom, VOLUME_AREA.top])

  // A step of up to 1.5 intervals counts as consecutive; anything longer
  // means candles are missing, and the line breaks there.
  const intervalMs = INTERVAL_MS[history.interval] ?? Infinity
  const maxStepMs = intervalMs * 1.5
  const path = linePath(points, x, y, maxStepMs)
  const secondPath = second !== null ? linePath(second, x, y, maxStepMs) : null
  const dots = isolatedIndices(points, maxStepMs)

  // One interval's width in pixels, 70% of it per bar so neighbours stay
  // apart; a single-candle chart has no width to measure, so it falls
  // back to a 6px interval (a ~4px bar).
  const intervalPx = points.length > 1 && Number.isFinite(intervalMs) ? x(first.time + intervalMs) - x(first.time) : 6
  const barWidth = Math.max(1, intervalPx * 0.7)

  // Hover state can outlive a data change (new range, new market), so an
  // out-of-range index simply means "nothing hovered".
  const hovered = hoverIndex !== null ? (points[hoverIndex] ?? null) : null
  const shown = hovered ?? last
  const shownIndex = hovered !== null && hoverIndex !== null ? hoverIndex : points.length - 1
  const lines = [
    { label: sideLabel, color: LINE_COLOR, points },
    ...(second !== null && secondLabel !== null ? [{ label: secondLabel, color: SECOND_COLOR, points: second }] : []),
  ]

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setHoverIndex(nearestIndex(points, xToTime(event.clientX - box.left)))
  }

  // The keyboard reads the chart too: ←/→ step through candles, Home and
  // End jump to the ends, Esc returns to the latest.
  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const current = hoverIndex ?? points.length - 1
    let next: number | null = null
    if (event.key === 'ArrowLeft') next = Math.max(current - 1, 0)
    else if (event.key === 'ArrowRight') next = Math.min(current + 1, points.length - 1)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = points.length - 1
    else if (event.key === 'Escape') {
      setHoverIndex(null)
      return
    }
    if (next !== null) {
      event.preventDefault()
      setHoverIndex(next)
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {/* The readout: the latest price, or the one at the crosshair. */}
      <div className="flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {lines.map((line) => (
          <span key={line.label} className="flex items-center gap-1.5 text-fg-2">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: line.color }} aria-hidden="true" />
            {line.label}
            <span className="font-mono text-fg tabular-nums">{formatPrice(line.points[shownIndex]?.value ?? null)}</span>
          </span>
        ))}
        {shown.trades !== null && (
          <span className="font-mono text-fg-3 tabular-nums">
            {shown.trades} {shown.trades === 1 ? 'trade' : 'trades'}
          </span>
        )}
        {shown.volume !== null && <span className="font-mono text-fg-3 tabular-nums">vol {formatVolume(shown.volume)}</span>}
        <span className="ml-auto font-mono text-xs text-fg-3 tabular-nums">
          {hovered !== null ? '' : 'Latest · '}
          {formatChartTime(shown.time, history.interval)}
        </span>
      </div>

      <div ref={ref} className="relative w-full" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label={`Price history${second !== null ? ` of ${sideLabel} and ${secondLabel}` : ''}, ${points.length} points, ${sideLabel} from ${formatPrice(first.value)} to ${formatPrice(last.value)}. Use the arrow keys to read earlier prices.`}
            className="block cursor-crosshair rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIndex(null)}
            onKeyDown={handleKeyDown}
            onBlur={() => setHoverIndex(null)}
          >
            {/* Recessive grid and y labels, in cents (M3 decision 2). */}
            {ticks(yDomain, 4).map((value) => (
              <g key={value}>
                <line x1={PAD.left} x2={plotRight} y1={y(value)} y2={y(value)} stroke="var(--color-line)" strokeDasharray="2 4" />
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

            {secondPath !== null && (
              <path d={secondPath} fill="none" stroke={SECOND_COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            )}
            <path d={path} fill="none" stroke={LINE_COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {lines.map((line) =>
              dots.map((index) => (
                <circle
                  key={`${line.label}:${line.points[index].time}`}
                  cx={x(line.points[index].time)}
                  cy={y(line.points[index].value)}
                  r={2}
                  fill={line.color}
                />
              )),
            )}
            {hovered === null &&
              lines.map((line) => (
                <circle
                  key={line.label}
                  cx={x(last.time)}
                  cy={y(line.points[line.points.length - 1].value)}
                  r={4}
                  fill={line.color}
                  stroke="var(--color-surface)"
                  strokeWidth={2}
                />
              ))}

            {/* Volume strip: one bar per candle that had trading volume. An
                interval with no volume has no bar, which is what makes "the
                line was flat because nobody traded" visible. */}
            {hasVolume && (
              <line x1={PAD.left} x2={plotRight} y1={VOLUME_AREA.bottom} y2={VOLUME_AREA.bottom} stroke="var(--color-line)" />
            )}
            {points.map((point, index) =>
              point.volume !== null && point.volume > 0 ? (
                <rect
                  key={point.time}
                  x={x(point.time) - barWidth / 2}
                  y={volumeY(point.volume)}
                  width={barWidth}
                  height={VOLUME_AREA.bottom - volumeY(point.volume)}
                  fill={index === hoverIndex ? 'var(--color-fg-3)' : 'var(--color-line-strong)'}
                />
              ) : null,
            )}
            {maxVolume > 0 && (
              <text
                x={width - 4}
                y={VOLUME_AREA.top}
                dominantBaseline="hanging"
                textAnchor="end"
                className="fill-fg-3 font-mono text-xs tabular-nums"
              >
                {`Vol ${formatVolume(maxVolume)}`}
              </text>
            )}

            {/* Time axis: first and last candle, UTC. */}
            <text x={PAD.left} y={TIME_LABEL_Y} className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(first.time, history.interval)}
            </text>
            <text x={plotRight} y={TIME_LABEL_Y} textAnchor="end" className="fill-fg-3 font-mono text-xs tabular-nums">
              {formatChartTime(last.time, history.interval)}
            </text>

            {hovered !== null && (
              <g aria-hidden="true">
                <line
                  x1={x(hovered.time)}
                  x2={x(hovered.time)}
                  y1={PRICE_AREA.top}
                  y2={VOLUME_AREA.bottom}
                  stroke="var(--color-fg-4)"
                  strokeWidth={1}
                />
                {lines.map((line) => (
                  <circle
                    key={line.label}
                    cx={x(hovered.time)}
                    cy={y(line.points[shownIndex]?.value ?? hovered.value)}
                    r={4}
                    fill={line.color}
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                ))}
              </g>
            )}
          </svg>
        )}
      </div>

      {history.source === 'recorded' && (
        <p className="text-sm text-fg-3">
          Recorded by this app every 5 minutes while the market was live: mid prices from usable books, not trades. Gaps
          are times the app was not running or the book was unusable. Hyperliquid deletes its own history when a market
          settles.
        </p>
      )}
    </div>
  )
}

// The honest message for a failed request: a 404 means the history no
// longer exists anywhere, anything else is (probably) temporary.
function errorMessage(error: Error): string {
  if (error instanceof ApiError && error.status === 404) {
    return 'Price history is unavailable: Hyperliquid deletes it when a market settles, and this app has no usable recording of this market.'
  }
  return `Could not load price history right now (${error.message}). It will retry automatically.`
}

interface PriceHistoryBodyProps {
  market: OutcomeMarket
  range: CandleRange
  // Both sides on one chart (an outcome row's Chart tab, M3b): the
  // second side's line is the first's mirrored.
  bothSides?: boolean
}

// The chart and its loading, error and empty states, without a panel:
// the Price history panel and an outcome row's Chart tab (M3b) share it.
export function PriceHistoryBody({ market, range, bothSides = false }: PriceHistoryBodyProps) {
  // Always asked now: the backend decides where the history comes from.
  const history = usePriceHistory(market.id, range, true)

  if (history.isPending) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading price history…</span>
        <Skeleton className="h-5 w-48" />
        <Skeleton style={{ height: HEIGHT }} className="w-full" />
      </div>
    )
  }
  if (history.isError) {
    const missing = history.error instanceof ApiError && history.error.status === 404
    return (
      <Callout variant={missing ? 'info' : 'error'} role={missing ? undefined : 'alert'}>
        {errorMessage(history.error)}
      </Callout>
    )
  }
  if (history.data.candles.length === 0) {
    return <p className="py-12 text-center text-base text-fg-3">No trading history yet.</p>
  }
  const firstLabel = market.sides[0]?.label ?? 'Yes'
  const secondLabel = bothSides ? (market.sides[1]?.label ?? 'No') : null
  return <ChartSvg history={history.data} sideLabel={firstLabel} secondLabel={secondLabel} />
}

interface PriceChartProps {
  market: OutcomeMarket
}

// Price history of the market's first side: Hyperliquid candles while
// it is live (19), this app's own recordings once it has settled (21.3).
// In cents for every market (M3 decision 2); the implied probability
// stays in the stat strip.
function PriceChart({ market }: PriceChartProps) {
  const [range, setRange] = useState<CandleRange>('1w')
  const matchup =
    market.category === 'sports' &&
    market.payout === 'binary' &&
    market.sides.length === 2 &&
    market.sides.every(({ label }) => label.trim() !== '' && !/^(yes|no)$/i.test(label.trim()))

  return (
    <Panel aria-labelledby="price-history-heading">
      <PanelHeader>
        <PanelTitle id="price-history-heading">Price history</PanelTitle>
        <SegmentedControl aria-label="Chart range" value={range} options={RANGES} onValueChange={setRange} />
      </PanelHeader>
      <PanelBody>
        <PriceHistoryBody market={market} range={range} bothSides={matchup} />
      </PanelBody>
    </Panel>
  )
}

export { RANGES as CHART_RANGES }
export default PriceChart
