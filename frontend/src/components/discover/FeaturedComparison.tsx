import { comparisonRows, rankComparison } from '../market/venueEstimate'
import { ArrowUpRight, Clock3 } from 'lucide-react'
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
  market: OutcomeMarket
  links: ElsewhereEntry[]
  linksUnavailable: boolean
  stale: boolean
  onOpenMarket: (id: string) => void
}

const number = 'font-mono tabular-nums whitespace-nowrap'
const cell = 'py-2 pl-3 text-right align-middle'
const heading = 'text-xs uppercase tracking-[0.06em] text-fg-3 font-medium'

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
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <VenueLogo venue={venue} />
            {VENUE_FULL[venue]}
          </span>
          {link && (
            <span className={cn('inline-flex items-center text-sm', auto || comparable ? 'text-warn-text' : 'text-fg-3')}>
              {auto ? 'Auto · unreviewed' : comparable ? 'Comparable' : 'Identical'}
              <HelpTip label={`${VENUE_FULL[venue]} settlement rules`}>{link.note || 'See the linked rules on Event.'}</HelpTip>
            </span>
          )}
        </div>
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
        className={cn(cell, number, lowestDisplayed ? LOWEST_BREAK_EVEN : 'text-base font-medium')}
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
      </th>
      <td className={cn(cell, number)}>{formatAsk(ask)}</td>
      <td colSpan={3} className={cn(cell, 'text-sm text-warn')}>
        Estimate unavailable
      </td>
    </tr>
  )
}

// Only the visible lead mounts an observer. Event shares the same query key.
export default function FeaturedComparison({ market, links, linksUnavailable, stale, onOpenMarket }: Props) {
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
  const ranking = rankComparison(rows, stale || query.isError || query.failureCount > 0 || query.isPlaceholderData)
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
          <h2 className="text-xl font-semibold tracking-tight text-balance">{title}</h2>
          {context && <p className="mt-1 font-medium text-primary-text text-balance">{context}</p>}
          <div className="mt-3 text-sm text-fg-2">
            <p>
              <span className={number}>{formatUsdVolume(market.volume24h)}</span> volume · 24h
            </p>
            <p>
              HIP-4 deployer · <span className="font-medium text-fg">{venueLabel(market.venue)}</span>
            </p>
            <p>
              Closes{' '}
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
      <div className="flex min-w-0 flex-col justify-center px-4 py-3 lg:min-h-[264px] xl:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-1.5 font-medium">
            <span>Estimate for</span>
            <span className={number}>{COMPARISON_SIZE}</span> <span className="text-up-text">{side}</span> contracts
            <HelpTip label="About this estimate">
              Selected by 24h volume, prioritizing outcomes with asks on multiple venues. Cost now includes opening fees.
              Break-even also includes fees if the position wins. Change size or side on Event.
            </HelpTip>
          </div>
          <span
            className={cn('inline-flex items-center gap-1.5 text-sm', old || stale || query.isError ? 'text-warn' : 'text-fg-3')}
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
                  {singleVenue &&
                    (['polymarket', 'kalshi'] as const).map((venue) => (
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
            <div className="flex flex-wrap items-center gap-x-2 border-t border-line-strong pt-2 text-sm text-fg-2">
              {!singleVenue && lowest.size > 0 && (!ranking.best || !lowest.has(ranking.best)) && (
                <span>Lowest shown in blue.</span>
              )}
              {singleVenue ? (
                <span>
                  {linksUnavailable ? 'Check linked venues on the market page.' : 'Open market to link Polymarket or Kalshi.'}
                </span>
              ) : ranking.reason !== undefined ? (
                <span>{ranking.reason}</span>
              ) : (
                <span>
                  <strong className={cn('font-medium', lowest.has(ranking.best) && 'text-primary-text')}>
                    {VENUE_FULL[ranking.best]}
                  </strong>{' '}
                  has the lowest eligible break-even · <span className={number}>{ranking.saving}</span> below{' '}
                  {VENUE_FULL[ranking.runner]}.
                </span>
              )}
              {rows.some((row) => row.comparable) && <span className="text-warn-text">Settlement rules differ.</span>}
              {market.book?.quality === 'wide' && <span className="text-warn">Wide Hyperliquid spread.</span>}
              {(query.isError || !data) && (
                <Button variant="link" onClick={() => void query.refetch()}>
                  Retry estimate
                </Button>
              )}
            </div>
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
