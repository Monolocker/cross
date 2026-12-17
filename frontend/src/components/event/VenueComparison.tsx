import { Ellipsis, Info, Search } from 'lucide-react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { HelpTip } from '@/components/ui/help-tip'
import { Tooltip } from '@/components/ui/tooltip'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { VENUE_FULL } from '../../features/markets/crossVenue'
import { venueLabel } from '../../features/markets/discovery'
import type { ExecutionVenue } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry, Venue } from '../../types/venue'
import { formatMoney, formatTime } from '../../utils/format'
import { LOWEST_BREAK_EVEN } from '../market/breakEven'
import { clockTime } from '../market/clock'
import VenueLogo from '../market/VenueLogo'
import { VENUES_HEADING_ID } from './focusVenues'
import VenueSiteLink from '../links/VenueSiteLink'

import { formatAsk } from '../market/askFormat'
import type { ComparisonRow } from '../market/venueEstimate'
import { BookTip, EstimateTip } from './EstimateTip'
import { isUnavailableRow } from './venueRows'
import type { PositionView } from './venueVerdict'

// Keep the formula beside the column it explains.
const FORMULA =
  'Blue marks the lowest full fill from a reliable book, even when ranking is paused. Per $1 contract, break-even = (avg fill + fee now) ÷ (1 − fee if wins). Use fees per contract in this formula. Cost now includes opening fees. A winning fee is deducted at settlement.'
const FORMULA_LABEL = 'How break-even is worked out'
const LINKABLE: Venue[] = ['polymarket', 'kalshi']
const number = 'font-mono tabular-nums whitespace-nowrap'
interface LinkActions {
  onReview: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  onRemove: (entry: ElsewhereEntry, trigger: HTMLElement) => void
}
function LinkMenu({
  entry,
  onReview,
  onRemove,
  trigger,
}: LinkActions & { entry: ElsewhereEntry; trigger: RefObject<HTMLButtonElement | null> }) {
  const name = VENUE_FULL[entry.link.venue]
  // Focus comes back here after the dialog or sheet: the menu item that
  // opened it is gone by then.
  const from = (event: Event) => trigger.current ?? (event.currentTarget as HTMLElement)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="ghost" size="icon-sm" aria-label={`More for the ${name} link`}>
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={(event) => onReview(entry, from(event))}>Review link…</DropdownMenuItem>
        <DropdownMenuItem onSelect={(event) => onRemove(entry, from(event))}>Remove link…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface Props extends LinkActions {
  market: OutcomeMarket
  position: PositionView
  side: 0 | 1
  onInspect: (venue: ExecutionVenue) => void
  estimateError: boolean
  onRetry: () => void
  linksLoading: boolean
  linksError: boolean
  onRetryLinks: () => void
  links: ElsewhereEntry[]
  onFindVenue: (venue: Venue) => void
  removalStatus: ReactNode
}

function Inspection({ row, size }: { row: ComparisonRow; size: number }) {
  const { cost, entry, venue } = row
  const quote = entry?.quote
  return (
    <section
      id="venue-details"
      aria-label="Venue details"
      className="border-t border-line-strong bg-bg-sunk/40 px-4 py-3 text-sm text-fg-2"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <strong className="text-base font-medium text-fg">{VENUE_FULL[venue]}</strong>
        {cost && (
          <>
            <span>
              Filled{' '}
              <span className={number}>
                {cost.filled.toLocaleString('en-US')} / {size.toLocaleString('en-US')}
              </span>
            </span>
            {entry && (
              <span>
                Slippage <span className={number}>{formatAsk(cost.slippage)}</span> / contract
              </span>
            )}
            <span>
              Fee now <span className={number}>{formatMoney(cost.feeNow)}</span>
            </span>
            <span>
              Fee if it wins <span className={number}>{formatMoney(cost.feeIfWins)}</span>
            </span>
          </>
        )}
        {!entry && cost && (
          <EstimateTip label="Fee calculation">Fees shown are totals for the estimated fill. {cost.feeBasis}</EstimateTip>
        )}
        {venue !== 'hyperliquid' && quote?.url && <VenueSiteLink venue={venue} url={quote.url} compact className="ml-auto" />}
      </div>
      {entry && <p className="mt-1 text-fg">{quote?.title ?? cost?.title ?? entry.link.externalId}</p>}
      {cost?.warnings.map((warning, i) => (
        <p key={i} className="mt-1 text-warn-text">
          {warning}
        </p>
      ))}
      {entry && (cost || quote?.rules) && (
        <details className="mt-1">
          <summary className="w-fit cursor-pointer text-primary-text">Fees and contract rules</summary>
          <div className="mt-2 max-w-[85ch] space-y-2 wrap-anywhere">
            {cost && <p>Fees shown are totals for the estimated fill. {cost.feeBasis}</p>}
            {quote?.rules && <p>{quote.rules}</p>}
          </div>
        </details>
      )}
    </section>
  )
}

function Quote({ row, props }: { row: ComparisonRow; props: Props }) {
  const { position, onInspect, onReview, onRemove } = props
  const { venue, cost, entry, problem, age, complete } = row
  // The direct Review shortcut disappears after approval. Its menu stays mounted.
  const menu = useRef<HTMLButtonElement>(null)
  const selected = position.active === row
  const lowest = position.lowest.has(venue)
  const time = clockTime(cost?.bookTime ?? null)
  const unavailable = row.error === null ? false : isUnavailableRow({ error: row.error })
  return (
    <tr className={cn('border-t border-line-strong', selected ? 'bg-primary-tint' : 'hover:bg-row-hover')}>
      <th scope="row" className="py-2 pl-4 text-left font-normal">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <VenueLogo venue={venue} />
            {VENUE_FULL[venue]}
          </span>
          {venue === 'hyperliquid' && (
            <span className="text-sm whitespace-nowrap text-fg-3">
              Deployer: <span className="text-fg-2">{venueLabel(props.market.venue)}</span>
            </span>
          )}
          {entry && (
            <>
              <span className="text-sm text-fg-3">{row.auto ? 'Unreviewed' : row.comparable ? 'Comparable' : 'Identical'}</span>
              {row.auto && (
                <Button
                  variant="link"
                  size="sm"
                  className="px-0"
                  aria-label={'Review ' + VENUE_FULL[venue] + ' link'}
                  onClick={(e) => onReview(entry, menu.current ?? e.currentTarget)}
                >
                  Review
                </Button>
              )}
              <LinkMenu trigger={menu} entry={entry} onReview={onReview} onRemove={onRemove} />
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-warn-text">
          {time && (
            <span className={cn(number, 'text-fg-3')} title={formatTime(cost?.bookTime ?? null)?.utc}>
              {time.utc} ({time.local})
            </span>
          )}
          {age && !position.allOld && <span>{age}</span>}
          <BookTip row={row} />
          {row.unreliable && cost && !complete && (
            <span className={number}>
              Filled {cost.filled} / {position.data?.size}
            </span>
          )}
          {problem && !row.error && !row.unreliable && (
            <span>
              {problem}
              {cost && !complete && (
                <span className={number}>
                  {' '}
                  · {cost.filled} / {position.data?.size}
                </span>
              )}
            </span>
          )}
        </div>
      </th>
      {row.error ? (
        <td colSpan={4} className={cn('pl-3 text-sm', unavailable ? 'text-fg-3' : 'text-down-text')}>
          {row.error}
        </td>
      ) : (
        <>
          <td className={number}>{formatAsk(cost?.bestAsk ?? null)}</td>
          <td className={number}>{formatAsk(cost?.averagePrice ?? null)}</td>
          <td className={number}>{row.total === null ? '—' : formatMoney(row.total)}</td>
          <td
            className={cn(number, lowest ? LOWEST_BREAK_EVEN : 'font-medium')}
            aria-description={lowest ? 'Lowest displayed break-even' : undefined}
          >
            {formatAsk(complete ? (cost?.breakEven ?? null) : null)}
          </td>
        </>
      )}
      <td className="pr-3">
        <Button
          size="sm"
          variant="ghost"
          aria-controls="venue-details"
          aria-pressed={selected}
          aria-label={'Inspect ' + VENUE_FULL[venue]}
          className={cn('w-20', selected && 'text-primary-text')}
          onClick={() => onInspect(venue)}
        >
          {selected ? 'Inspecting' : 'Inspect'}
        </Button>
      </td>
    </tr>
  )
}

export default function VenueComparison(props: Props) {
  const { market, side, position, links, linksLoading, linksError, estimateError } = props
  const { ranking, rows, data, state, current, active } = position
  const sideLabel = market.sides[side]?.label
  const missing = linksError || linksLoading ? [] : LINKABLE.filter((venue) => !links.some((e) => e.link.venue === venue))
  const comparable = LINKABLE.flatMap((v) => links.filter((e) => e.link.venue === v && e.link.matchLevel === 'comparable'))
  const short = position.stale
    ? 'Snapshot stale. Ranking paused.'
    : position.allOld
      ? rows.length === 1
        ? 'Execution book over 60 seconds old.'
        : 'All execution books are over 60 seconds old. Ranking paused.'
      : linksLoading
        ? 'Checking links…'
        : ranking.reason
  return (
    <Panel aria-labelledby={VENUES_HEADING_ID} className="overflow-clip">
      <PanelHeader className="flex-wrap gap-3 py-3">
        <div className="flex flex-wrap items-center gap-1">
          <PanelTitle id={VENUES_HEADING_ID} tabIndex={-1}>
            Compare venues
          </PanelTitle>
          <HelpTip label="What these estimates assume" side="bottom">
            {data?.assumptions.join(' ') || 'Buying at the available asks, including base fees.'} Execution estimates use separate
            snapshots from streaming depth. Books over 60 seconds old cannot be ranked.
            {data?.settlesAt && ' Settlement: ' + formatTime(data.settlesAt)?.utc}
          </HelpTip>
          {props.removalStatus}
        </div>
        {comparable.length > 0 && (
          <Tooltip
            align="end"
            side="bottom"
            className="max-w-[min(28rem,calc(100vw-2rem))] space-y-2 p-3 leading-relaxed wrap-anywhere"
            content={
              <>
                <strong className="block font-medium text-fg">Settlement rules differ</strong>
                {comparable.map(({ link }) => (
                  <span key={link.venue} className="block">
                    <strong className="font-medium text-fg">{VENUE_FULL[link.venue]}</strong> ·{' '}
                    {link.note || 'Review the contract rules before comparing.'}
                  </span>
                ))}
              </>
            }
          >
            <Button type="button" variant="ghost" size="sm" className="text-sm text-fg-3">
              <Info aria-hidden="true" /> Settlement rules differ
            </Button>
          </Tooltip>
        )}
      </PanelHeader>
      {linksError && (
        <p className="px-4 py-2 text-warn-text">
          Link status unavailable.{' '}
          <Button variant="link" size="sm" onClick={props.onRetryLinks}>
            Retry links
          </Button>
        </p>
      )}
      {state.kind === 'invalid' ? (
        <p className="p-4 text-fg-3">Enter a valid size in the ticket to compare venues.</p>
      ) : !data ? (
        estimateError ? (
          <p className="p-4 text-warn-text">
            Estimate unavailable.{' '}
            <Button variant="link" onClick={props.onRetry}>
              Retry estimate
            </Button>
          </p>
        ) : (
          <div role="status" className="px-4 pb-3">
            <span className="sr-only">Walking the order books for {sideLabel}…</span>
            {(['hyperliquid', ...LINKABLE.filter((venue) => links.some((entry) => entry.link.venue === venue))] as const).map(
              (venue) => (
                <div key={venue} className="flex items-center gap-2 border-b border-line py-4">
                  <VenueLogo venue={venue} />
                  <span className="w-28">{VENUE_FULL[venue]}</span>
                  <Skeleton className="h-4 flex-1" />
                </div>
              ),
            )}
          </div>
        )
      ) : (
        <>
          {(!current || short || estimateError) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3">
              {!current ? (
                <span className="text-warn-text">
                  Updating · previous estimate for <span className={number}>{data.size.toLocaleString('en-US')}</span> contracts
                </span>
              ) : short ? (
                <span className={cn('text-sm', position.allOld || position.stale ? 'text-warn-text' : 'text-fg-2')}>{short}</span>
              ) : null}
              {estimateError && (
                <Button variant="link" size="sm" onClick={props.onRetry}>
                  Retry estimate
                </Button>
              )}
            </div>
          )}
          <p className="px-4 pt-2 text-sm text-fg-3 min-[690px]:hidden">Scroll for break-even and Inspect →</p>
          <div className={cn('relative overflow-x-auto pt-3', (!current || position.stale) && 'opacity-stale')}>
            <table className="w-full min-w-[634px] text-right xl:min-w-[690px] [&_td]:pl-3 [&_td]:align-middle">
              <caption className="sr-only">
                Execution estimates for {data.size} {sideLabel} contracts
              </caption>
              <thead className="text-xs tracking-[0.04em] text-fg-3 uppercase [&_th]:pb-2 [&_th]:font-medium">
                <tr>
                  <th scope="col" className="pl-4 text-left">
                    Venue
                  </th>
                  {['Best ask', 'Avg fill', 'Cost now', 'Break-even'].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      aria-sort={label === 'Break-even' ? 'ascending' : undefined}
                      className="whitespace-nowrap pl-3"
                    >
                      {label === 'Break-even' ? (
                        <span className="inline-flex items-center">
                          <HelpTip label={FORMULA_LABEL}>{FORMULA}</HelpTip>
                          {label}
                        </span>
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                  <th scope="col" className="w-24 xl:w-28">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Quote key={row.venue} row={row} props={props} />
                ))}
              </tbody>
            </table>
          </div>
          {active && <Inspection row={active} size={data.size} />}
        </>
      )}
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-2 text-sm text-fg-3">
          Link another venue
          {missing.map((venue) => (
            <Button variant="ghost" key={venue} size="sm" onClick={() => props.onFindVenue(venue)}>
              <Search aria-hidden="true" />
              Find on {VENUE_FULL[venue]}
            </Button>
          ))}
        </div>
      )}
    </Panel>
  )
}
