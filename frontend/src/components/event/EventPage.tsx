import { useState, type MouseEvent, type ReactNode } from 'react'
import { Check, Link as LinkIcon, Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Fold } from '@/components/ui/collapsible'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { Stat } from '@/components/ui/stat'
import { cn } from '@/lib/utils'
import { useElsewhere, useExecution } from '../../api/queries'
import {
  bestNoAsk,
  cheapestCost,
  crossVenueView,
  dearestQuote,
  formatGap,
  gapTone,
  VENUE_FULL,
  VENUE_SHORT,
} from '../../features/markets/crossVenue'
import { venueLabel } from '../../features/markets/discovery'
import { formatUsdVolume, type DiscoverFilters } from '../../features/markets/discoverView'
import { formatProbability, isPriceUnreliable, pricesAreProbabilities, visibleChange } from '../../features/markets/pricing'
import type { Network } from '../../features/trading/client'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useNow } from '../../hooks/useNow'
import type { ExecutionVenue } from '../../types/execution'
import type { OutcomeMarket, OutcomeMarketDetail } from '../../types/market'
import { formatPrice, formatTime, shortAddress } from '../../utils/format'
import BookQualityNote from '../BookQualityNote'
import ElsewhereSection from '../ElsewhereSection'
import LookalikesSection from '../LookalikesSection'
import { formatAsk } from '../market/askFormat'
import ChangeValue from '../market/ChangeValue'
import { clockTime } from '../market/clock'
import OrderBookPanel from '../OrderBookPanel'
import PriceChart from '../PriceChart'
import { discoverHref, isModifiedClick } from '../shell/location'
import TimeValue from '../TimeValue'
import { eventCrumbs } from './crumbs'
import { isOldQuote, quoteTimes } from './eventText'
import RulesPanel from './RulesPanel'
import OutcomesPanel from './OutcomesPanel'
import { outcomeLabel, type SideIndex } from './outcomes'
import TradePanel from './TradePanel'
import VenueComparison from './VenueComparison'

const COPIED_MS = 1500

// A market time in the header's meta line: UTC, then local, fainter.
function MetaTime({ label, value }: { label: string; value: string | null }) {
  const time = formatTime(value)
  if (time === null) {
    return null
  }
  return (
    <span>
      {label} <span className="font-mono text-fg-2 tabular-nums">{time.utc}</span>
      {time.local !== null && <span className="font-mono text-fg-4 tabular-nums"> ({time.local})</span>}
    </span>
  )
}

// One fact in the "About this market" list.
function Fact({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-2 py-1.5">
      <dt className="text-sm text-fg-3">{label}</dt>
      <dd className={cn('min-w-0 text-sm break-words text-fg-2', mono && 'font-mono tabular-nums')}>{children}</dd>
    </div>
  )
}

interface EventPageProps {
  market: OutcomeMarket
  detail: OutcomeMarketDetail | null
  detailError: string | null
  network: Network
  // The connected wallet, or null: the ticket's safeguards name its key.
  master: string | null
  watched: boolean
  onToggleWatch: () => void
  // Back to Discover as the trader left it, and where that link points.
  onBack: () => void
  backHref: string
  // Discover with the given filters (the breadcrumb's category, sport
  // or asset).
  onOpenDiscover: (filters: DiscoverFilters) => void
  onSelectMarket: (marketId: string) => void
  onOpenPortfolio: () => void
  // Every outcome of this market's question, in table order (empty for a
  // market outside a question), and how to make another one the page's
  // outcome without leaving the page (M3b decision 1).
  outcomes: OutcomeMarket[]
  onPickOutcome: (marketId: string) => void
}

// Below 1024px wide (not a target: desktop-only) the rail stacks under
// the main column instead of squeezing it.
//
// One market (M3, read side): header and stat strip, then "Compare
// venues", the price chart, the order book, the rules beside the facts,
// and the spec and links folded below. An outcome of a multi-outcome
// question (M3b) gets the Outcomes panel instead of the chart and book:
// every outcome charted and listed, each with its books and Yes/No. The ticket rail on the right
// (M4) estimates the cost on Hyperliquid and hands off to the testnet ticket.
function EventPage({
  market,
  detail,
  detailError,
  network,
  master,
  watched,
  onToggleWatch,
  onBack,
  backHref,
  onOpenDiscover,
  onSelectMarket,
  onOpenPortfolio,
  outcomes,
  onPickOutcome,
}: EventPageProps) {
  // One size drives both the comparison table and the ticket.
  const [sizeText, setSizeText] = useState('500')
  // Which side the ticket and the comparison price (M3b): 0 Yes, 1 No.
  const [side, setSide] = useState<SideIndex>(0)
  const [copied, setCopied] = useState(false)
  const debouncedText = useDebouncedValue(sizeText, 400)
  const parsed = Number(debouncedText)
  const size = Number.isFinite(parsed) && parsed > 0 && parsed <= 1_000_000 ? parsed : null

  // The detail response is fresher than the list item: a market can
  // settle between page load and opening it.
  const status = detail?.status ?? market.status
  const isSettled = status === 'settled'

  const execution = useExecution(market.id, isSettled ? null : size, side)
  const elsewhere = useElsewhere(market.id)
  const view = crossVenueView(market, elsewhere.data)
  const dearest = dearestQuote(view)
  const noAsk = market.payout === 'binary' && market.sides.length === 2 ? bestNoAsk(view) : null
  const now = useNow(15_000)
  // The strip's asks are snapshots (book check, venue quote fetch); the
  // order book below streams live. Their times say which is which.
  const stripTimes = quoteTimes(
    market,
    elsewhere.data,
    [view.best?.ask != null ? view.best.venue : null, noAsk?.venue ?? null].filter((venue) => venue !== null),
  )

  const notes = new Map<ExecutionVenue, string>()
  for (const entry of elsewhere.data ?? []) {
    notes.set(entry.link.venue, entry.link.note)
  }
  const venues = execution.data?.venues ?? []
  const hlCost = venues.find((cost) => cost.venue === 'hyperliquid') ?? null
  const cheapest = cheapestCost(venues)

  const first = market.sides[0] ?? null
  const second = market.sides[1] ?? null
  const unreliable = isPriceUnreliable(market)
  const change = visibleChange(market)

  const settlement = detail?.settlement ?? null
  const winningSide =
    settlement !== null && settlement.winningSideIndex !== null ? (market.sides[settlement.winningSideIndex] ?? null) : null

  const crumbs = eventCrumbs(market)
  const pathname = window.location.pathname

  function copyLink() {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), COPIED_MS)
    })
  }

  // Crumbs are real links (Cmd-click opens a tab); a plain click stays
  // in the app.
  function follow(event: MouseEvent<HTMLAnchorElement>, open: () => void) {
    if (isModifiedClick(event)) return
    event.preventDefault()
    open()
  }

  // --- Stat strip ------------------------------------------------------
  let bestValue = '—'
  let bestNote = 'No usable book'
  if (view.best !== null && view.best.ask !== null) {
    bestValue = formatAsk(view.best.ask)
    bestNote = `ask on ${VENUE_FULL[view.best.venue]}${view.best.matchLevel === 'comparable' ? ' ≈' : ''}`
  } else if (!unreliable && first?.price != null) {
    bestValue = formatPrice(first.price)
    bestNote = 'mid on Hyperliquid'
  }

  let impliedValue = '—'
  let impliedNote: string | undefined = unreliable ? 'Unreliable book' : 'No price yet'
  if (market.payout === 'scalar') {
    impliedNote = 'Scalar payout: not a probability'
  } else if (pricesAreProbabilities(market) && first?.price != null) {
    impliedValue = formatProbability(first.price)
    // Says which kind of number it is (M3d, E-F3): a mid, beside asks.
    impliedNote = 'Hyperliquid mid'
  }

  // The gap reads by contrast, not hue (M2 decision 3, as GapBadge): a
  // small gap is faint, a notable or large one gets a badge.
  const tone = view.gap !== null ? gapTone(view.gap) : null
  // Until the links load, "not linked" would be a guess.
  const linksPending = elsewhere.isPending
  let gapNote = linksPending ? 'Checking linked venues…' : view.linked === 0 ? 'Not linked yet' : 'Needs two quotes'
  if (view.gap !== null && view.best !== null && dearest !== null) {
    gapNote = `${VENUE_SHORT[view.best.venue]} ${formatAsk(view.best.ask)} → ${VENUE_SHORT[dearest.venue]} ${formatAsk(dearest.ask)}`
  }

  const deployerAddress = detail?.deployer ?? null

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-6 pt-6 pb-12">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-fg-3">
          <li>
            <a href={backHref} onClick={(event) => follow(event, onBack)} className="text-fg-2 hover:text-fg hover:underline">
              Discover
            </a>
          </li>
          {crumbs.map((crumb) => (
            <li key={crumb.label} className="flex items-center gap-2">
              <span aria-hidden="true" className="text-fg-4">
                /
              </span>
              {crumb.filters === null ? (
                <span>{crumb.label}</span>
              ) : (
                <a
                  href={discoverHref(crumb.filters, pathname)}
                  onClick={(event) => {
                    const filters = crumb.filters
                    if (filters !== null) follow(event, () => onOpenDiscover(filters))
                  }}
                  className="text-fg-2 hover:text-fg hover:underline"
                >
                  {crumb.label}
                </a>
              )}
            </li>
          ))}
          {market.parent !== null && (
            <li className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="text-fg-4">
                /
              </span>
              <span aria-current="page" className="truncate text-fg-3">
                {market.parent.title ?? `Question ${market.parent.id}`}
              </span>
            </li>
          )}
        </ol>
      </nav>

      <header className="flex items-start justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-xl font-semibold text-fg">{market.question}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-3">
            <span className="flex flex-wrap items-center gap-2">
              {isSettled && <Badge variant="neutral">Settled</Badge>}
              <Badge variant="neutral">{market.payout === 'binary' ? 'Binary' : 'Scalar'}</Badge>
              {!linksPending && (
                <Badge variant="neutral">{view.linked > 0 ? `Linked on ${view.linked + 1} venues` : 'Hyperliquid only'}</Badge>
              )}
            </span>
            <MetaTime label="Event" value={market.eventAt} />
            {market.resolvesBy !== market.eventAt && <MetaTime label="Resolves by" value={market.resolvesBy} />}
            <span>
              Vol 24h <span className="font-mono text-fg-2 tabular-nums">{formatUsdVolume(market.volume24h)}</span>
            </span>
            <span>
              Deployer <span className="text-fg-2">{venueLabel(market.venue)}</span>
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            aria-pressed={watched}
            onClick={onToggleWatch}
            className={watched ? 'text-primary-text' : undefined}
          >
            <Star fill={watched ? 'currentColor' : 'none'} aria-hidden="true" />
            {watched ? 'Watching' : 'Watch'}
          </Button>
          <Button variant="secondary" onClick={copyLink}>
            {copied ? <Check aria-hidden="true" /> : <LinkIcon aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
          </Button>
        </div>
      </header>

      {settlement !== null && (
        <Callout variant="info" title={winningSide !== null ? `Settled: ${winningSide.label} won` : 'Settled'}>
          {winningSide === null && <p>Settle fraction: {settlement.settleFraction ?? 'unknown'}.</p>}
        </Callout>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="Prices" className="flex flex-col gap-2">
            <Panel className="grid grid-cols-4 divide-x divide-line">
              <Stat className="p-4" label={`Best ${first?.label ?? 'Yes'}`} value={bestValue} note={bestNote} muted={bestValue === '—'} />
              <Stat
                className="p-4"
                label={`Best ${second?.label ?? 'No'}`}
                value={noAsk !== null ? formatAsk(noAsk.ask) : '—'}
                muted={noAsk === null}
                note={
                  noAsk !== null
                    ? `ask on ${VENUE_FULL[noAsk.venue]}`
                    : market.payout === 'binary'
                      ? // The last book check's reading, not the live book (E-F30).
                        unreliable
                        ? 'No reliable price in the last check'
                        : 'No bids in the last check'
                      : 'Binary markets only'
                }
              />
              <Stat
                className="p-4"
                label={`${first?.label ?? 'Yes'} price gap`}
                value={view.gap !== null ? `+${formatGap(view.gap)}` : '—'}
                muted={tone === null || tone === 'small'}
                extra={
                  tone === 'large' ? (
                    <Badge variant="neutral" className="border-fg-3 bg-raised-2 text-fg">
                      Large gap
                    </Badge>
                  ) : tone === 'notable' ? (
                    <Badge variant="neutral">Notable gap</Badge>
                  ) : null
                }
                note={gapNote}
              />
              <Stat
                className="p-4"
                label="Implied probability"
                value={impliedValue}
                muted={impliedValue === '—'}
                extra={
                  change !== null && impliedValue !== '—' ? (
                    <span className="text-sm text-fg-3">
                      <ChangeValue change={change} /> 24h
                    </span>
                  ) : null
                }
                note={impliedNote}
              />
            </Panel>
            {stripTimes.length > 0 && (
              <p className="px-1 text-sm text-fg-3">
                Asks as of{' '}
                {stripTimes.map(({ venue, at }, index) => {
                  const time = clockTime(at)
                  const old = isOldQuote(at, now)
                  return (
                    <span key={venue} className={cn(old && 'text-warn-text')}>
                      {index > 0 && ', '}
                      {VENUE_FULL[venue]}{' '}
                      {time !== null ? (
                        <>
                          <span className="font-mono tabular-nums">{time.utc}</span>{' '}
                          <span className="font-mono tabular-nums">({time.local})</span>
                          {old && ', over 10 min old'}
                        </>
                      ) : (
                        'time unknown'
                      )}
                    </span>
                  )
                })}
                . The order book streams live, so its prices can differ.
              </p>
            )}
            <BookQualityNote book={market.book} now={now} />
            <LookalikesSection lookalikes={market.lookalikes} onSelectMarket={onSelectMarket} />
          </section>

          {!isSettled && (
            <VenueComparison
              market={market}
              side={side}
              sizeText={sizeText}
              onSizeText={setSizeText}
              size={size}
              execution={execution}
              notes={notes}
            />
          )}

          {outcomes.length >= 2 ? (
            <OutcomesPanel
              outcomes={outcomes}
              current={market}
              ticketSide={side}
              isSettled={isSettled}
              onPick={(marketId, picked) => {
                setSide(picked)
                if (marketId !== market.id) onPickOutcome(marketId)
              }}
            />
          ) : (
            <>
              <PriceChart market={market} />
              <OrderBookPanel key={market.id} marketId={market.id} sides={market.sides} isSettled={isSettled} />
            </>
          )}

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <RulesPanel detail={detail} detailError={detailError} />

            <div className="flex min-w-0 flex-col gap-4">
              <Panel aria-labelledby="about-heading">
                <PanelHeader>
                  <PanelTitle id="about-heading">About this market</PanelTitle>
                </PanelHeader>
                <dl className="flex flex-col divide-y divide-line-soft px-4 py-2">
                  <Fact label="Market ID" mono>
                    {market.id}
                  </Fact>
                  <Fact label="Deployer" mono>
                    <span title={deployerAddress ?? undefined}>
                      {detail === null ? '…' : deployerAddress !== null ? shortAddress(deployerAddress) : '—'}
                    </span>
                  </Fact>
                  <Fact label="Quote token">{market.quoteToken}</Fact>
                  <Fact label="Coins" mono>
                    {market.sides.map((side) => `${side.label} ${side.coin}`).join(' · ')}
                  </Fact>
                  <Fact label="Event">
                    <TimeValue value={market.eventAt} />
                  </Fact>
                  {market.resolvesBy !== market.eventAt && (
                    <Fact label="Resolves by">
                      <TimeValue value={market.resolvesBy} />
                    </Fact>
                  )}
                </dl>
              </Panel>

              {detail !== null && Object.keys(detail.spec).length > 0 && (
                <Fold title="Market spec">
                  <dl className="flex flex-col divide-y divide-line-soft">
                    {Object.entries(detail.spec).map(([key, value]) => (
                      <Fact key={key} label={key} mono>
                        {value}
                      </Fact>
                    ))}
                  </dl>
                  {market.description !== '' && <p className="mt-2 text-sm text-fg-3">{market.description}</p>}
                </Fold>
              )}

              <Fold title="Venue links" meta={`· ${view.linked === 0 ? 'none yet' : `${view.linked} confirmed`}`}>
                {/* M5 restyles the linking tools; until then they keep
                    their legacy look inside the fold. */}
                <div className="legacy-dark">
                  <ElsewhereSection key={`elsewhere-${market.id}`} market={market} />
                </div>
              </Fold>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
          <TradePanel
            market={market}
            network={network}
            master={master}
            isSettled={isSettled}
            sizeText={sizeText}
            onSizeText={setSizeText}
            hyperliquid={hlCost}
            cheapest={cheapest}
            estimateSize={execution.data?.size ?? null}
            loading={execution.isPending || execution.isPlaceholderData}
            onOpenPortfolio={onOpenPortfolio}
            side={side}
            onSide={setSide}
            outcomeName={market.parent !== null ? outcomeLabel(market) : null}
          />
        </aside>
      </div>
    </div>
  )
}

export default EventPage
