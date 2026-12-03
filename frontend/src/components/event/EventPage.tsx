import { useState, type ReactNode } from 'react'
import { useElsewhere, useExecution } from '../../api/queries'
import {
  bestNoAsk,
  cheapestCost,
  crossVenueView,
  dearestQuote,
  formatGap,
  VENUE_FULL,
  VENUE_SHORT,
} from '../../features/markets/crossVenue'
import { categoryLabel, venueLabel } from '../../features/markets/discovery'
import { formatUsdVolume } from '../../features/markets/discoverView'
import { formatProbability, isPriceUnreliable, pricesAreProbabilities, visibleChange } from '../../features/markets/pricing'
import type { Network } from '../../features/trading/client'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { ExecutionVenue } from '../../types/execution'
import type { OutcomeMarket, OutcomeMarketDetail } from '../../types/market'
import { formatPrice, formatTime, shortAddress } from '../../utils/format'
import BookQualityNote from '../BookQualityNote'
import ChangeBadge from '../ChangeBadge'
import ElsewhereSection from '../ElsewhereSection'
import LookalikesSection from '../LookalikesSection'
import OrderBookPanel from '../OrderBookPanel'
import PriceChart from '../PriceChart'
import TimeValue from '../TimeValue'
import TradePanel from './TradePanel'
import VenueComparison from './VenueComparison'

const COPIED_MS = 1500

function TimeChip({ label, value }: { label: string; value: string | null }) {
  const time = formatTime(value)
  if (time === null) {
    return null
  }
  return (
    <span className="meta-chip" title={value ?? undefined}>
      {label} {time.utc}
      {time.local !== null && <span className="muted"> ({time.local})</span>}
    </span>
  )
}

interface StatProps {
  label: string
  value: string
  note: string
  tone?: 'warn'
  extra?: ReactNode
}

function Stat({ label, value, note, tone, extra }: StatProps) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className={tone === 'warn' ? 'stat-value warn' : 'stat-value'}>
        {value} <span className="stat-note">{note}</span>
        {extra}
      </div>
    </div>
  )
}

interface EventPageProps {
  market: OutcomeMarket
  detail: OutcomeMarketDetail | null
  detailError: string | null
  network: Network
  watched: boolean
  onToggleWatch: () => void
  onBack: () => void
  onSelectMarket: (marketId: string) => void
  onOpenPortfolio: () => void
}

// One market, comparison first (redesign): the venue table and the
// ticket at the top, then the chart, the book, and the rules and links
// folded away. Replaces the old MarketDetail panel.
function EventPage({
  market,
  detail,
  detailError,
  network,
  watched,
  onToggleWatch,
  onBack,
  onSelectMarket,
  onOpenPortfolio,
}: EventPageProps) {
  // One size drives both the comparison table and the ticket.
  const [sizeText, setSizeText] = useState('500')
  const [copied, setCopied] = useState(false)
  const debouncedText = useDebouncedValue(sizeText, 400)
  const parsed = Number(debouncedText)
  const size = Number.isFinite(parsed) && parsed > 0 && parsed <= 1_000_000 ? parsed : null

  // The detail response is fresher than the list item: a market can
  // settle between page load and opening it.
  const status = detail?.status ?? market.status
  const isSettled = status === 'settled'

  const execution = useExecution(market.id, isSettled ? null : size)
  const elsewhere = useElsewhere(market.id)
  const view = crossVenueView(market, elsewhere.data)
  const dearest = dearestQuote(view)
  const noAsk = market.payout === 'binary' && market.sides.length === 2 ? bestNoAsk(view) : null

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

  function copyLink() {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), COPIED_MS)
    })
  }

  // --- Stats strip ----------------------------------------------------
  let bestValue = '—'
  let bestNote = 'No usable book'
  if (view.best !== null && view.best.ask !== null) {
    bestValue = formatPrice(view.best.ask)
    bestNote = `ask on ${VENUE_FULL[view.best.venue]}${view.best.matchLevel === 'comparable' ? ' ≈' : ''}`
  } else if (!unreliable && first?.price != null) {
    bestValue = formatPrice(first.price)
    bestNote = 'mid on Hyperliquid'
  }

  let impliedValue = '—'
  let impliedNote = unreliable ? 'Unreliable book' : 'No price yet'
  if (market.payout === 'scalar') {
    impliedNote = 'Scalar payout: not a probability'
  } else if (pricesAreProbabilities(market) && first?.price != null) {
    impliedValue = formatProbability(first.price)
    impliedNote = 'market-implied'
  }

  const deployerAddress = detail?.deployer ?? null

  return (
    <div className="page ev">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="breadcrumb-link" onClick={onBack}>
          Discover
        </button>
        <span aria-hidden="true">/</span>
        <span>{categoryLabel(market.category ?? 'uncategorized')}</span>
        {market.parent !== null && (
          <>
            <span aria-hidden="true">/</span>
            <span className="breadcrumb-current">{market.parent.title ?? `Question ${market.parent.id}`}</span>
          </>
        )}
      </nav>

      <div className="ev-head">
        <div className="ev-head-main">
          <h1 className="ev-title">{market.question}</h1>
          <div className="meta-chips">
            {isSettled && <span className="meta-chip meta-chip--warn">Settled</span>}
            <span className="meta-chip">{market.payout === 'binary' ? 'Binary' : 'Scalar'}</span>
            <span className="meta-chip">{view.linked > 0 ? `Linked on ${view.linked + 1} venues` : 'Hyperliquid only'}</span>
            <TimeChip label="Event" value={market.eventAt} />
            {market.resolvesBy !== market.eventAt && <TimeChip label="Resolves by" value={market.resolvesBy} />}
            <span className="meta-chip">Vol 24h {formatUsdVolume(market.volume24h)}</span>
            <span className="meta-chip">Deployer: {venueLabel(market.venue)}</span>
          </div>
        </div>
        <div className="ev-head-actions">
          <button type="button" className={watched ? 'button button--secondary button--on' : 'button button--secondary'} aria-pressed={watched} onClick={onToggleWatch}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill={watched ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 17.3 5.8 21l1.6-7L2 9.3l7.2-.6L12 2l2.8 6.7 7.2.6-5.4 4.7 1.6 7z" />
            </svg>
            {watched ? 'Watching' : 'Watch'}
          </button>
          <button type="button" className="button button--secondary" onClick={copyLink}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </div>

      {settlement !== null && (
        <div className="callout callout--warn ev-banner">
          <strong>Settled.</strong>{' '}
          {winningSide !== null ? `${winningSide.label} won.` : `Settle fraction: ${settlement.settleFraction ?? 'unknown'}.`}
        </div>
      )}

      <div className="stats">
        <Stat label={`Best ${first?.label ?? 'Yes'}`} value={bestValue} note={bestNote} />
        <Stat
          label={`Best ${second?.label ?? 'No'}`}
          value={noAsk !== null ? formatPrice(noAsk.ask) : '—'}
          note={noAsk !== null ? `ask on ${VENUE_FULL[noAsk.venue]}` : market.payout === 'binary' ? 'No bids to price it' : 'Binary markets only'}
        />
        <Stat
          label={`${first?.label ?? 'Yes'} price gap`}
          value={view.gap !== null ? formatGap(view.gap) : '—'}
          tone={view.gap !== null && view.gap >= 0.015 ? 'warn' : undefined}
          note={
            view.gap !== null && view.best !== null && dearest !== null
              ? `${VENUE_SHORT[view.best.venue]} ${formatPrice(view.best.ask)} → ${VENUE_SHORT[dearest.venue]} ${formatPrice(dearest.ask)}`
              : view.linked === 0
                ? 'Not linked yet'
                : 'Needs two quotes'
          }
        />
        <Stat
          label="Market-implied chance"
          value={impliedValue}
          note={impliedNote}
          extra={change !== null ? <ChangeBadge change={change} /> : null}
        />
      </div>
      <BookQualityNote book={market.book} />

      <div className="ev-grid">
        <div className="ev-main">
          {!isSettled && (
            <VenueComparison
              market={market}
              sizeText={sizeText}
              onSizeText={setSizeText}
              size={size}
              execution={execution}
              notes={notes}
            />
          )}

          <section className="card card--padded legacy-dark">
            <PriceChart market={market} />
          </section>

          <div className="ev-two">
            <section className="card card--padded legacy-dark">
              <OrderBookPanel key={market.id} marketId={market.id} sides={market.sides} isSettled={isSettled} />
            </section>

            <div className="ev-stack">
              {market.lookalikes.length > 0 && (
                <div className="card card--padded legacy-dark legacy-dark--warn">
                  <LookalikesSection lookalikes={market.lookalikes} onSelectMarket={onSelectMarket} />
                </div>
              )}

              <details className="card fold" open>
                <summary>Resolution rules</summary>
                <div className="fold-body">
                  {detailError !== null ? (
                    <p className="card-message card-message--error">Could not load the rules: {detailError}</p>
                  ) : detail === null ? (
                    <p className="card-message">Loading rules…</p>
                  ) : detail.rules === null && detail.questionGroup?.rules == null ? (
                    <p className="card-message">No rules template for this market. See the spec below.</p>
                  ) : (
                    <>
                      {detail.rules !== null && <p className="rules">{detail.rules}</p>}
                      {detail.questionGroup?.rules != null && (
                        <>
                          <p className="fold-label">Rules for the whole question{detail.questionGroup.title !== null && `: ${detail.questionGroup.title}`}</p>
                          <p className="rules">{detail.questionGroup.rules}</p>
                        </>
                      )}
                      <p className="fold-label">Rendered from Hyperliquid's validator-approved market template.</p>
                    </>
                  )}
                </div>
              </details>

              {detail !== null && Object.keys(detail.spec).length > 0 && (
                <details className="card fold">
                  <summary>Market spec</summary>
                  <div className="fold-body">
                    <dl className="kv">
                      {Object.entries(detail.spec).map(([key, value]) => (
                        <div key={key}>
                          <dt>{key}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    {market.description !== '' && <p className="fold-label">{market.description}</p>}
                  </div>
                </details>
              )}

              {detail !== null && detail.questionGroup !== null && (
                <details className="card fold">
                  <summary>
                    Part of a question <span className="muted">· {detail.questionGroup.siblingIds.length} other outcomes</span>
                  </summary>
                  <div className="fold-body">
                    <dl className="kv">
                      <div>
                        <dt>Question</dt>
                        <dd>{detail.questionGroup.title ?? detail.questionGroup.name}</dd>
                      </div>
                      <div>
                        <dt>This outcome</dt>
                        <dd>{detail.questionGroup.isFallback ? 'Fallback outcome' : 'Named outcome'}</dd>
                      </div>
                    </dl>
                    {detail.questionGroup.description !== '' && <p className="fold-label">{detail.questionGroup.description}</p>}
                  </div>
                </details>
              )}

              <details className="card fold legacy-dark">
                <summary>
                  Venue links <span className="muted">· {view.linked === 0 ? 'none yet' : `${view.linked} confirmed`}</span>
                </summary>
                <div className="fold-body">
                  <ElsewhereSection key={`elsewhere-${market.id}`} market={market} />
                </div>
              </details>
            </div>
          </div>
        </div>

        <aside className="ev-aside">
          <TradePanel
            market={market}
            network={network}
            isSettled={isSettled}
            sizeText={sizeText}
            onSizeText={setSizeText}
            hyperliquid={hlCost}
            cheapest={cheapest}
            loading={execution.isPending || execution.isPlaceholderData}
            onOpenPortfolio={onOpenPortfolio}
          />

          <section className="card card--padded">
            <h2 className="rail-title">About this market</h2>
            <dl className="kv kv--compact">
              <div>
                <dt>Market ID</dt>
                <dd className="mono">{market.id}</dd>
              </div>
              <div>
                <dt>Deployer</dt>
                <dd className="mono" title={deployerAddress ?? undefined}>
                  {detail === null ? '…' : deployerAddress !== null ? shortAddress(deployerAddress) : '—'}
                </dd>
              </div>
              <div>
                <dt>Quote token</dt>
                <dd>{market.quoteToken}</dd>
              </div>
              <div>
                <dt>Coins</dt>
                <dd className="mono">{market.sides.map((side) => `${side.label} ${side.coin}`).join(' · ')}</dd>
              </div>
              <div>
                <dt>Event</dt>
                <dd>
                  <TimeValue value={market.eventAt} />
                </dd>
              </div>
              {market.resolvesBy !== market.eventAt && (
                <div>
                  <dt>Resolves by</dt>
                  <dd>
                    <TimeValue value={market.resolvesBy} />
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default EventPage