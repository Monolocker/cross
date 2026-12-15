import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { SegmentedControl, type SegmentedOption } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { usePriceHistories } from '../../api/queries'
import { toPoints } from '../../features/markets/chart'
import { categoryLabel, venueLabel } from '../../features/markets/discovery'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'
import type { CandleRange } from '../../types/candle'
import type { ElsewhereEntry } from '../../types/venue'
import LineChart, { type LineSeries } from '../charts/LineChart'
import { SERIES_COLORS, mirrorPoints } from '../charts/series'
import AskValue from '../market/AskValue'
import ChangeValue from '../market/ChangeValue'
import MarketFlags from '../market/MarketFlags'
import MarketLink from '../market/MarketLink'
import {
  entryTitle,
  entryVolume,
  featuredOutcomes,
  formatMultiple,
  largestGap,
  payoutMultiple,
  type FeaturedOutcome,
} from './featured'
import { isSurfaceClick } from './panelClick'

const RANGES: SegmentedOption<CandleRange>[] = [
  { value: '1d', label: '1D' },
  { value: '1w', label: '1W' },
  { value: '1m', label: '1M' },
]

const CHART_HEIGHT = 196

interface FeaturedPanelProps {
  candidates: ListEntry[]
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  now: number
  stale: boolean
  onOpenMarket: (marketId: string) => void
}

// The featured chart panel at the top of Discover (M2b): one of the
// busiest markets in the current view, with its outcomes and their price
// history, paged by hand. Nothing moves on its own.
export default function FeaturedPanel({ candidates, elsewhereByMarket, now, stale, onOpenMarket }: FeaturedPanelProps) {
  const [index, setIndex] = useState(0)
  const [range, setRange] = useState<CandleRange>('1w')
  // The candidates change with the filters; the page number must never
  // point past them.
  const position = Math.min(index, candidates.length - 1)
  const entry = candidates[position]
  if (entry === undefined) return null

  function step(delta: number) {
    setIndex((position + delta + candidates.length) % candidates.length)
  }

  function handlePagerKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  const members = entryMembers(entry)
  const first = members[0]
  const closes = closesLabel(first, now)
  const { outcomes, hidden } = featuredOutcomes(entry, elsewhereByMarket)
  // The market the panel opens: its first outcome.
  const primaryId = outcomes[0]?.marketId ?? first.id

  function handleSurfaceClick(event: MouseEvent<HTMLElement>) {
    if (isSurfaceClick(event)) onOpenMarket(primaryId)
  }

  return (
    <Panel
      aria-label="Featured market"
      onClick={handleSurfaceClick}
      className={cn(
        'cursor-pointer transition-[opacity,border-color] duration-200 hover:border-line-strong',
        stale && 'opacity-stale',
      )}
    >
      <header className="flex flex-col items-start justify-between gap-2 border-b border-line px-4 py-3 sm:flex-row sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-pretty text-fg wrap-anywhere lg:truncate" title={entryTitle(entry)}>
            <MarketLink
              marketId={primaryId}
              onOpenMarket={onOpenMarket}
              className="cursor-pointer rounded-control text-left outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {entryTitle(entry)}
            </MarketLink>
          </h2>
          <p className="mt-0.5 text-sm text-fg-3">
            {categoryLabel(first.category ?? 'uncategorized')} · Deployer: {venueLabel(first.venue)} ·{' '}
            <span className="font-mono tabular-nums">{formatUsdVolume(entryVolume(entry))}</span> vol 24h · closes{' '}
            <span className="font-mono tabular-nums" title={closes.full ?? undefined}>
              {closes.when}
            </span>
          </p>
          {/* The same warnings as the cards (D-F2): the busiest market is the
              most prominent price on the page. */}
          <MarketFlags markets={members} gap={largestGap(outcomes)} className="mt-2" />
        </div>
        {candidates.length > 1 && (
          <div
            role="group"
            aria-label="Featured markets"
            onKeyDown={handlePagerKey}
            className="flex shrink-0 items-center gap-1"
          >
            <Button variant="ghost" size="icon-sm" aria-label="Previous featured market" onClick={() => step(-1)}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <span className="min-w-10 text-center font-mono text-sm text-fg-2 tabular-nums" aria-live="polite">
              {position + 1} / {candidates.length}
            </span>
            <Button variant="ghost" size="icon-sm" aria-label="Next featured market" onClick={() => step(1)}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <OutcomeTable outcomes={outcomes} hidden={hidden} onOpenMarket={onOpenMarket} />
        <div className="flex min-w-0 flex-col gap-2">
          {/* The chart is Hyperliquid's own price history, which can differ
              from the best ask beside it when another venue is cheaper. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-fg-3">Hyperliquid price</span>
            <SegmentedControl value={range} options={RANGES} onValueChange={setRange} aria-label="Chart range" />
          </div>
          {/* Keyed by entry, so a new market starts its chart fresh. */}
          <FeaturedChart key={entry.key} outcomes={outcomes} range={range} />
        </div>
      </div>
    </Panel>
  )
}

// Shaped like the panel, so the table below doesn't jump when it lands.
export function FeaturedSkeleton({ comparison }: { comparison: boolean }) {
  // Reserve the lead comparison's space while venue coverage loads.
  if (comparison) {
    return (
      <Panel aria-hidden="true" className="grid gap-6 p-6 lg:h-[266px] lg:grid-cols-[39%_minmax(0,1fr)]">
        <div className="flex flex-col justify-center gap-4">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="flex flex-col justify-evenly gap-4">
          {[0, 1, 2].map(n => <Skeleton key={n} className="h-8" />)}
        </div>
      </Panel>
    )
  }
  return (
    <Panel aria-hidden="true">
      <div className="flex flex-col gap-2 border-b border-line px-4 py-3">
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-3.5 w-1/3" />
      </div>
      <div className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-4" />
          ))}
        </div>
        <Skeleton style={{ height: CHART_HEIGHT + 36 }} />
      </div>
    </Panel>
  )
}

function OutcomeTable({
  outcomes,
  hidden,
  onOpenMarket,
}: {
  outcomes: FeaturedOutcome[]
  hidden: number
  onOpenMarket: (marketId: string) => void
}) {
  let colorIndex = 0
  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full min-w-80 text-sm">
        <thead>
          <tr className="text-left text-xs font-medium tracking-wide text-fg-3 uppercase">
            <th className="pb-2 font-medium">Outcome</th>
            <th className="w-px pb-2 pl-3 text-right font-medium whitespace-nowrap" title="Cheapest ask across linked venues">
              Best ask
            </th>
            <th className="w-px pb-2 pl-3 text-right font-medium" title="1 ÷ the ask: what $1 returns if it wins, before fees">
              Pays
            </th>
            <th className="w-px pb-2 pl-3 text-right font-medium">24h</th>
          </tr>
        </thead>
        <tbody>
          {outcomes.map((outcome) => {
            const color = outcome.charted ? SERIES_COLORS[colorIndex++] : null
            const multiple = payoutMultiple(outcome.ask)
            return (
              <tr key={outcome.key} className="border-t border-line-soft">
                <td className="max-w-0 py-2 pr-2">
                  <MarketLink
                    marketId={outcome.marketId}
                    onOpenMarket={onOpenMarket}
                    className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-control text-left text-fg outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span
                      className={cn('size-2 shrink-0 rounded-full', color === null && 'border border-fg-4')}
                      style={color !== null ? { backgroundColor: color } : undefined}
                      aria-hidden="true"
                    />
                    <span className="truncate" title={outcome.label}>
                      {outcome.label}
                    </span>
                  </MarketLink>
                </td>
                <td className="py-2 pl-3 text-right whitespace-nowrap text-fg">
                  <AskValue
                    ask={outcome.ask}
                    venue={outcome.venue}
                    comparableNote={outcome.comparableNote}
                    compared={outcome.compared}
                    at={outcome.askAt}
                    unreliable={outcome.unreliable}
                  />
                </td>
                <td className="py-2 pl-3 text-right font-mono whitespace-nowrap text-fg-2 tabular-nums">
                  {multiple !== null ? formatMultiple(multiple) : <span className="text-fg-4">—</span>}
                </td>
                <td className="py-2 pl-3 text-right whitespace-nowrap">
                  {outcome.change !== null ? <ChangeValue change={outcome.change} /> : <span className="text-fg-4">—</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {hidden > 0 && (
        <p className="mt-2 text-sm text-fg-3">
          + <span className="font-mono tabular-nums">{hidden}</span> more {hidden === 1 ? 'outcome' : 'outcomes'} on the
          market page
        </p>
      )}
    </div>
  )
}

function FeaturedChart({ outcomes, range }: { outcomes: FeaturedOutcome[]; range: CandleRange }) {
  const charted = outcomes.filter((outcome) => outcome.charted)
  // A game's two sides share one history; fetch each market once.
  const marketIds = [...new Set(charted.map((outcome) => outcome.marketId))]
  const { histories, pending, error } = usePriceHistories(marketIds, range)

  if (pending) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading price history…</span>
        <Skeleton className="h-5 w-48" />
        <Skeleton style={{ height: CHART_HEIGHT }} />
      </div>
    )
  }

  const byMarket = new Map(marketIds.map((id, i) => [id, histories[i]]))
  const series: LineSeries[] = charted.map((outcome, i) => {
    const points = toPoints(byMarket.get(outcome.marketId)?.candles ?? [])
    return {
      key: outcome.key,
      label: outcome.label,
      color: SERIES_COLORS[i],
      points: outcome.mirrored ? mirrorPoints(points) : points,
    }
  })
  const interval = histories.find((history) => history !== undefined)?.interval ?? '1h'
  const drawable = series.filter((one) => one.points.length >= 2)

  if (drawable.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-control border border-dashed border-line px-6 text-center text-sm text-fg-3"
        style={{ height: CHART_HEIGHT + 28 }}
      >
        {error !== null
          ? `Price history unavailable: ${error.message}. It retries on its own.`
          : 'Not enough price history to chart yet.'}
      </div>
    )
  }

  return <LineChart series={drawable} interval={interval} height={CHART_HEIGHT} label={`Price history, ${range.toUpperCase()}`} />
}
