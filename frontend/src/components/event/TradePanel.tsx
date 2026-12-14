import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { allInCost, VENUE_FULL } from '../../features/markets/crossVenue'
import { isPriceUnreliable } from '../../features/markets/pricing'
import type { Network } from '../../features/trading/client'
import { useNow } from '../../hooks/useNow'
import type { VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { formatMoney } from '../../utils/format'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { cn } from '@/lib/utils'
import { formatAsk } from '../market/askFormat'
import { clockLabel, clockTime } from '../market/clock'
import TicketSafeguards from '../ticket/TicketSafeguards'
import { TICKET_ID } from '../ticket/focusTicket'
import type { SideTimes } from './latestAsk'
import { sideAsks, type SideIndex } from './outcomes'
import { estimateState, MAX_CONTRACTS, ticketEstimate } from './ticketEstimate'
import { focusVenues, VENUES_HEADING_ID } from './focusVenues'
import { isOldBook } from './venueRows'

interface TradePanelProps {
  // The market to read the side asks from (withLatestWalk), and when
  // each was read.
  market: OutcomeMarket
  askTimes: SideTimes
  network: Network
  // The connected wallet (null without one): the safeguards name its
  // trading key.
  master: string | null
  isSettled: boolean
  sizeText: string
  onSizeText: (text: string) => void
  // Hyperliquid's row of the shared execution estimate (null while it
  // loads, or when it failed), and the cheapest complete fill anywhere.
  hyperliquid: VenueCost | null
  cheapest: VenueCost | null
  // The size the estimate on screen was made for (null before the first
  // one), so the ticket never presents it as the cost of another size.
  estimateSize: number | null
  loading: boolean
  onOpenPortfolio: () => void
  // The side the estimate prices (0 Yes, 1 No) and the switch between
  // them (M3b).
  side: SideIndex
  onSide: (side: SideIndex) => void
  // "Buffalo Bills", for an outcome of a multi-outcome question.
  outcomeName: string | null
}

// One side of the pair: its label over its ask (M4, critique E-F6). A
// book with no reliable price has no ask to show, so the button says "—"
// rather than a mid that no fill would get (E-F7).
function SideChoice({
  index,
  label,
  ask,
  asOf,
  selected,
  outcome,
  onSide,
}: {
  index: SideIndex
  label: string
  ask: number | null
  asOf: string | null
  selected: boolean
  outcome: string
  onSide: (side: SideIndex) => void
}) {
  const yes = index === 0
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Buy ${label} on ${outcome}, ask ${formatAsk(ask)}`}
      title={ask === null ? 'No reliable ask on the book' : asOf === null ? undefined : `Ask as of ${asOf}`}
      onClick={() => onSide(index)}
      className={cn(
        'flex h-12 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-control px-3 text-left outline-none',
        'transition-colors duration-100',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
        yes
          ? selected
            ? 'bg-up text-primary-foreground'
            : 'bg-up-soft text-up-text hover:bg-up/25'
          : selected
            ? 'bg-down text-primary-foreground'
            : 'bg-down-soft text-down-text hover:bg-down/25',
      )}
    >
      <span className="max-w-full truncate text-sm font-medium">{label}</span>
      <span className="font-mono text-lg leading-none tabular-nums">{formatAsk(ask)}</span>
    </button>
  )
}

// The warnings, estimate and cheaper-venue line, dimmed with a status
// line while they are for a size other than the one in the box (M4 audit
// P1). The status is announced politely; the old numbers stay readable.
function EstimateBody({
  updating,
  size,
  shownSize,
  children,
}: {
  updating: boolean
  size: number
  shownSize: number | null
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4">
      {updating && shownSize !== null && (
        <p className="text-sm text-fg-3" role="status">
          Updating for <span className="font-mono tabular-nums">{size.toLocaleString('en-US')}</span> contracts… Showing{' '}
          <span className="font-mono tabular-nums">{shownSize.toLocaleString('en-US')}</span>.
        </p>
      )}
      <div className={cn('flex flex-col gap-4 transition-opacity duration-100', updating && shownSize !== null && 'opacity-stale')} aria-busy={updating}>
        {children}
      </div>
    </div>
  )
}

// One line of the estimate.
function Row({ label, children, strong = false, muted = false }: { label: string; children: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1">
      <dt className="text-sm text-fg-3">{label}</dt>
      <dd className={cn('font-mono tabular-nums', strong ? 'font-semibold text-fg' : 'text-fg-2', muted && 'text-fg-3')}>{children}</dd>
    </div>
  )
}

// The Event page's ticket (M4, decision 2b): an honest estimate of what
// the shared size costs on Hyperliquid, then the hand-off to the testnet
// ticket. Mainnet order placement is not built, so the working path is
// the main button and the mainnet state is a plain line, not a disabled
// button (E-F10). Other venues are compared in Compare venues, so the
// ticket has no venue tabs.
function TradePanel({
  market,
  askTimes,
  network,
  master,
  isSettled,
  sizeText,
  onSizeText,
  hyperliquid,
  cheapest,
  estimateSize,
  loading,
  onOpenPortfolio,
  side,
  onSide,
  outcomeName,
}: TradePanelProps) {
  const now = useNow(15_000)
  const first = market.sides[0] ?? null
  const second = market.sides[1] ?? null
  const chosen = market.sides[side] ?? first
  const unreliable = isPriceUnreliable(market)
  const asks = sideAsks(market)
  const outcome = outcomeName ?? market.question
  const estimate = ticketEstimate(hyperliquid, cheapest, unreliable)
  const hl = estimate.row
  const bookTime = clockTime(hl?.bookTime ?? null)
  const oldBook = isOldBook(hl?.bookTime ?? null, now)
  const sideLabel = chosen?.label ?? 'it'
  const state = estimateState(sizeText, estimateSize, loading)
  const updating = state.kind === 'updating'

  return (
    <Panel
      id={TICKET_ID}
      tabIndex={-1}
      aria-labelledby="ticket-heading"
      className="outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <PanelHeader>
        <PanelTitle id="ticket-heading">Hyperliquid ticket</PanelTitle>
        {/* Buy only for now (22.4): Sell is a real, disabled control that
            says why (E-F48). */}
        <div role="group" aria-label="Order direction" className="inline-flex h-8 items-center gap-0.5 rounded-control border border-line bg-bg-sunk p-0.5">
          <button
            type="button"
            aria-pressed="true"
            className="inline-flex h-6 cursor-default items-center rounded-control bg-primary-soft px-2 text-sm font-medium text-primary-text outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-primary"
          >
            Buy
          </button>
          <button
            type="button"
            disabled
            title="Exit estimates come later: buy-only first"
            className="inline-flex h-6 cursor-not-allowed items-center gap-1 rounded-control px-2 text-sm font-medium text-fg-4"
          >
            Sell <span className="text-sm font-normal">soon</span>
          </button>
        </div>
      </PanelHeader>

      <PanelBody className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          {outcomeName !== null && (
            <p className="truncate text-base font-semibold text-fg" title={market.question}>
              {outcomeName}
            </p>
          )}
          {!isSettled && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Side to buy">
              {first !== null && (
                <SideChoice index={0} label={first.label} ask={asks.yes} asOf={clockLabel(askTimes.yes)} selected={side === 0} outcome={outcome} onSide={onSide} />
              )}
              {second !== null && (
                <SideChoice index={1} label={second.label} ask={asks.no} asOf={clockLabel(askTimes.no)} selected={side === 1} outcome={outcome} onSide={onSide} />
              )}
            </div>
          )}
        </div>

        {isSettled ? (
          <p className="text-sm text-fg-3">This market has settled: there is nothing left to buy.</p>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-sm text-fg-3">
              Contracts of {sideLabel}
              <Input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className="font-mono tabular-nums"
                value={sizeText}
                aria-invalid={state.kind === 'invalid'}
                onChange={(event) => onSizeText(event.target.value)}
              />
            </label>

            {state.kind === 'invalid' ? (
              <p className="text-sm text-fg-2" role="status">
                Enter a number of contracts between 1 and {MAX_CONTRACTS.toLocaleString('en-US')}.
              </p>
            ) : (
              <EstimateBody updating={updating} size={state.size} shownSize={hl !== null ? estimateSize : null}>
                {estimate.warnings.length > 0 && (
                  <Callout variant="warn" role="status">
                    {estimate.warnings.map((warning) => (
                      <p key={warning}>{warning}</p>
                    ))}
                  </Callout>
                )}

                {loading && hl === null ? (
                  <p className="text-sm text-fg-3" role="status">
                    Walking the Hyperliquid book…
                  </p>
                ) : hl === null ? (
                  <p className="text-sm text-down-text">{hyperliquid?.error ?? 'No Hyperliquid estimate for this size.'}</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    <dl className="flex flex-col divide-y divide-line-soft">
                      <Row label="Avg fill (est.)">{formatAsk(hl.averagePrice)}</Row>
                      <Row label="Cost now">{hl.costPerContract === null ? '—' : formatMoney(hl.costPerContract * hl.filled)}</Row>
                      <Row label="Fee if it wins">{formatMoney(hl.feeIfWins)}</Row>
                      <Row label="Break-even" strong={!unreliable} muted={unreliable}>
                        {formatAsk(allInCost(hl))}
                      </Row>
                    </dl>
                    {bookTime !== null && (
                      <p className={cn('text-sm', oldBook ? 'text-warn-text' : 'text-fg-3')}>
                        Book <span className="font-mono whitespace-nowrap tabular-nums">{bookTime.utc}</span>{' '}
                        <span className="font-mono whitespace-nowrap tabular-nums">({bookTime.local})</span>
                        {oldBook && ' · over a minute old'}
                      </p>
                    )}
                    {/* The payout, last and largest (owner's call after M4): what the
                        trader gets if the side wins, in buy green. */}
                    <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line-soft pt-3">
                      <span className="text-base text-fg-2">Payout if {sideLabel}</span>
                      <span className="font-mono text-xl font-semibold text-up-text tabular-nums">{formatMoney(hl.filled)}</span>
                    </div>
                  </div>
                )}

                {estimate.cheaper !== null && hl !== null && (
                  <p className="text-sm text-fg-2">
                    {VENUE_FULL[estimate.cheaper.venue]} breaks even{' '}
                    <span className="font-mono tabular-nums">{formatAsk(estimate.cheaper.saving)}</span> lower per contract (
                    <span className="font-mono tabular-nums">{formatMoney(estimate.cheaper.saving * hl.filled)}</span> on this size).{' '}
                    <a
                      href={`#${VENUES_HEADING_ID}`}
                      onClick={focusVenues}
                      className="rounded-control text-primary-text underline underline-offset-2 outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      See Venues
                    </a>
                  </p>
                )}
              </EstimateBody>
            )}
          </>
        )}

        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" className="w-full" onClick={onOpenPortfolio}>
            Trade on {network.name}
            <ArrowRight aria-hidden="true" />
          </Button>
          <p className="text-sm text-fg-3">
            Mainnet orders aren't built yet. The {network.name.toLowerCase()} ticket in Portfolio trades {network.name.toLowerCase()}{' '}
            outcomes with test funds, signed in your browser by your trading key.
          </p>
        </div>

        <TicketSafeguards network={network} master={master} className="border-t border-line-soft pt-4" />
      </PanelBody>
    </Panel>
  )
}

export default TradePanel
