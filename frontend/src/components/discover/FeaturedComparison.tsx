import { useState } from 'react'
import { Tooltip } from '@/components/ui/tooltip'
import { comparisonRows } from '../market/venueEstimate'
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HelpTip } from '@/components/ui/help-tip'
import { Panel } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useExecution } from '../../api/queries'
import { hyperliquidQuote, VENUE_FULL } from '../../features/markets/crossVenue'
import { venueLabel } from '../../features/markets/discovery'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { useNow } from '../../hooks/useNow'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { formatMoney, formatTime } from '../../utils/format'
import { formatAsk } from '../market/askFormat'
import { LOWEST_BREAK_EVEN, lowestBreakEvens } from '../market/breakEven'
import { clockLabel } from '../market/clock'
import MarketLink from '../market/MarketLink'
import VenueLogo from '../market/VenueLogo'
import { searchIdentity } from '../shell/searchIdentity'
import MarketArt from './MarketArt'
import { COMPARISON_SIZE, currentEstimate } from './comparison'

interface Props {
  live: boolean
  markets: OutcomeMarket[]
  elsewhereByMarket: ReadonlyMap<string, ElsewhereEntry[]>
  linksUnavailable: boolean
  stale: boolean
  onOpenMarket: (id: string) => void
}

const number = 'font-mono tabular-nums whitespace-nowrap'
const cell = 'py-2 pl-3 text-right align-middle'
const heading = 'text-sm font-normal tracking-[0.01em] text-fg-3'

function QuoteRow({
  row,
  lowestDisplayed,
  allOld,
}: {
  row: ReturnType<typeof comparisonRows>[number]
  lowestDisplayed: boolean
  allOld: boolean
}) {
  const { venue, cost, link, age, problem, auto, comparable, highSlippage, complete, total } = row
  return (
    <tr className="border-t border-line-strong">
      <th scope="row" className="py-2 text-left font-normal">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <VenueLogo venue={venue} />
          {link ? (
            <Tooltip
              className="max-w-[min(26rem,calc(100vw-2rem))] wrap-anywhere"
              content={
                <>
                  <span className="font-medium text-fg">
                    {auto ? 'Auto · unreviewed' : comparable ? 'Comparable' : 'Identical'}:{' '}
                  </span>
                  {link.note.trim() ||
                    (auto
                      ? 'Matched automatically. Rules not reviewed.'
                      : comparable
                        ? 'Payouts match in the normal case but may differ in edge cases.'
                        : 'Reviewed as having the same settlement rules.')}
                </>
              }
            >
              <span
                tabIndex={0}
                role="group"
                aria-label={VENUE_FULL[venue]}
                className="cursor-help rounded-control underline decoration-dashed decoration-fg-4 underline-offset-4 hover:decoration-fg focus-visible:decoration-fg"
              >
                {VENUE_FULL[venue]}
              </span>
            </Tooltip>
          ) : (
            VENUE_FULL[venue]
          )}
        </span>
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-fg-3">
          {cost?.bookTime && (
            <span className={number} title={formatTime(cost.bookTime)?.utc}>
              {clockLabel(cost.bookTime)}
            </span>
          )}
          {age && !allOld && <span className="text-warn">{age}</span>}
          {row.quality === 'wide' && <span className="text-warn">Wide spread</span>}
          {highSlippage && <span className="text-warn">High slippage</span>}
          {problem && (
            <span className="text-warn">
              {problem}
              {cost && !complete && (
                <span className={number}>
                  {' '}
                  · {cost.filled}/{COMPARISON_SIZE}
                </span>
              )}
            </span>
          )}
        </div>
      </th>
      <td className={cn(cell, number)}>{formatAsk(cost?.bestAsk ?? null)}</td>
      <td className={cn(cell, number)}>{formatAsk(cost?.averagePrice ?? null)}</td>
      <td className={cn(cell, number)}>{total === null ? '—' : formatMoney(total)}</td>
      <td
        className={cn(cell, number, lowestDisplayed ? cn(LOWEST_BREAK_EVEN, 'text-base leading-6 font-bold') : 'text-base font-medium')}
        aria-description={lowestDisplayed ? 'Lowest displayed break-even' : undefined}
      >
        {formatAsk(complete ? (cost?.breakEven ?? null) : null)}
      </td>
    </tr>
  )
}

// A list ask is a background book check. Never use it to imply a full fill.
function ListAskRow({ market }: { market: OutcomeMarket }) {
  const ask = hyperliquidQuote(market).ask
  return (
    <tr className="border-t border-line-strong">
      <th scope="row" className="py-2 text-left font-normal">
        <span className="flex items-center gap-1.5 font-medium">
          <VenueLogo venue="hyperliquid" /> Hyperliquid
        </span>
        <span className={cn(number, 'text-sm text-fg-3')}>
          {ask === null ? 'No reliable ask' : (clockLabel(market.book?.checkedAt ?? null) ?? 'Time unavailable')}
        </span>
        {market.book?.quality === 'wide' && <span className="ml-2 text-sm text-warn">Wide spread</span>}
      </th>
      <td className={cn(cell, number)}>{formatAsk(ask)}</td>
      <td colSpan={3} className={cn(cell, 'text-sm text-warn')}>
        Estimate unavailable
      </td>
    </tr>
  )
}

export function FeaturedSkeleton() {
  return (
    <Panel
      aria-hidden="true"
      className="grid h-[560px] gap-6 p-6 sm:h-[512px] lg:h-[312px] lg:grid-cols-[39%_minmax(0,1fr)] min-[72rem]:h-[280px]"
    >
      <div className="flex flex-col justify-center gap-4">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="flex flex-col justify-evenly gap-4">
        {[0, 1, 2].map((n) => (
          <Skeleton key={n} className="h-8" />
        ))}
      </div>
    </Panel>
  )
}

// Only the displayed market subscribes to execution. Keep the pager mounted
// so navigation retains focus, and verify response identity before showing a price.
export default function FeaturedComparison({ live, markets, elsewhereByMarket, linksUnavailable, stale, onOpenMarket }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const index = markets.findIndex((item) => item.id === picked)
  const position = Math.max(0, index)
  if (picked !== null && index < 0) setPicked(null)
  const market = markets[position]
  const links = elsewhereByMarket.get(market.id) ?? []
  function step(delta: number) {
    setPicked(markets[(position + delta + markets.length) % markets.length].id)
  }
  const query = useExecution(market.id, COMPARISON_SIZE, 0)
  const now = useNow(1000)
  const data = currentEstimate(query.data, market.id)
  const singleVenue = links.length === 0
  const loading = query.isPending || query.isPlaceholderData
  const rows = data ? comparisonRows(market, links, data, now) : []
  const lowest = lowestBreakEvens(
    rows.flatMap(({ cost }) => (cost?.breakEven != null ? [cost] : [])),
    COMPARISON_SIZE,
  )
  const { title, context } = searchIdentity(market)
  const closes = closesLabel(market, now)
  const localClose = formatTime(closes.full)?.local
  const side = market.sides[0].label
  const old = rows.some((row) => row.age === 'Old book')
  const allOld = rows.length > 0 && rows.every((row) => row.age === 'Old book')
  return (
    <Panel aria-label="Featured comparison" className="grid min-w-0 overflow-clip lg:grid-cols-[39%_minmax(0,1fr)]">
      <div className="relative flex flex-col items-start justify-center gap-5 bg-primary-tint p-6 lg:pr-[45%]">
        <MarketArt market={market} />
        <div className="relative min-w-0 max-w-full wrap-anywhere">
          <h2 className="text-xl leading-[1.3] font-bold tracking-[-0.01em] text-balance">{title}</h2>
          {context && <p className="mt-1 text-balance text-fg-2 italic">{context}</p>}
          <div className="mt-3 text-sm leading-[1.5] text-fg-2">
            <p>
              <span className={number}>{formatUsdVolume(market.volume24h)}</span> volume · 24h
            </p>
            <p>
              HIP-4 deployer · <span className="font-medium text-fg">{venueLabel(market.venue)}</span>
            </p>
            <p>
              {live ? 'Started' : 'Closes'}{' '}
              <span className={number} title={closes.full ?? undefined}>
                {closes.when}
              </span>
            </p>
            {localClose && <p className="font-mono tabular-nums text-fg-3">({localClose})</p>}
          </div>
        </div>
        <Button asChild variant="primary" size="lg">
          <MarketLink
            className="relative"
            marketId={market.id}
            onOpenMarket={onOpenMarket}
            aria-label={`Open market: ${market.question}`}
          >
            Open market <ArrowUpRight aria-hidden="true" />
          </MarketLink>
        </Button>
      </div>
      <div className="flex min-w-0 flex-col px-4 pt-4 pb-3 lg:min-h-[264px] xl:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-1.5 text-base leading-6 font-semibold">
            <span>Estimate for</span>
            <span className={number}>{COMPARISON_SIZE}</span> <span className="text-up-text">{side}</span> contracts
            <HelpTip label="About this estimate">
              Up to five markets by 24h volume. Blue marks the lowest displayed full break-even, including older books and
              unreviewed links. Cost now includes opening fees. Break-even also includes fees if the position wins. Change size or
              side on Event.
            </HelpTip>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 text-sm',
                old || stale || query.isError ? 'text-warn' : 'text-fg-3',
              )}
            >
              <Clock3 className="size-3.5" aria-hidden="true" />
              {query.isError && data
                ? 'Refresh failed'
                : stale
                  ? 'Stale snapshot'
                  : old
                    ? 'Old books'
                    : singleVenue && !data && !loading
                      ? 'Market list ask'
                      : 'Book times below'}
            </span>
            {markets.length > 1 && (
              <div
                role="group"
                aria-label="Featured markets"
                className="flex items-center gap-1 border-l border-line-strong pl-2"
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                  event.preventDefault()
                  step(event.key === 'ArrowLeft' ? -1 : 1)
                }}
              >
                <Button variant="ghost" size="icon-sm" aria-label="Previous featured market" onClick={() => step(-1)}>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <span
                  className="min-w-10 text-center font-mono text-sm text-fg-2 tabular-nums"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {position + 1} / {markets.length}
                  <span className="sr-only"> {market.question}</span>
                </span>
                <Button variant="ghost" size="icon-sm" aria-label="Next featured market" onClick={() => step(1)}>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </div>
        {data || (singleVenue && !loading) ? (
          <>
            <p className="mt-1 text-xs text-fg-3 sm:hidden">Scroll for cost and break-even →</p>
            <div className="relative overflow-x-auto">
              <table className="mt-1 w-full min-w-[35rem]">
                <caption className="sr-only">
                  Estimated cost for {COMPARISON_SIZE} {side} contracts on {market.question}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={cn(heading, 'py-2 text-left')}>
                      Venue
                    </th>
                    {['Best ask', 'Avg fill', 'Cost now', 'Break-even'].map((label) => (
                      <th key={label} scope="col" className={cn(heading, cell, 'whitespace-nowrap')}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!data && <ListAskRow market={market} />}
                  {rows.map((row) => (
                    <QuoteRow key={row.venue} row={row} allOld={allOld} lowestDisplayed={lowest.has(row.venue)} />
                  ))}
                  {(['polymarket', 'kalshi'] as const)
                    .filter((venue) => !links.some((entry) => entry.link.venue === venue))
                    .map((venue) => (
                      <tr key={venue} className="border-t border-line-strong">
                        <th scope="row" className="py-3 text-left font-medium">
                          <span className="flex items-center gap-1.5">
                            <VenueLogo venue={venue} /> {VENUE_FULL[venue]}
                          </span>
                        </th>
                        <td colSpan={4} className={cn(cell, 'text-sm text-fg-3')}>
                          {linksUnavailable ? 'Link status unavailable' : 'Not linked'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {(query.isError || !data) && (
              <Button variant="link" className="self-end" onClick={() => void query.refetch()}>
                Retry estimate
              </Button>
            )}
          </>
        ) : loading ? (
          <div role="status" className="flex min-h-48 flex-col justify-evenly text-sm text-fg-3">
            Loading estimates…
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div role="status" className="flex min-h-48 items-center justify-center gap-3 text-fg-2">
            Estimate unavailable. <Button onClick={() => void query.refetch()}>Retry estimate</Button>
          </div>
        )}
      </div>
    </Panel>
  )
}
