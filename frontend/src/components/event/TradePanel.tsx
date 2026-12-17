import { useApproval } from '../ticket/useApproval'
import { ArrowRight, Check } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { cn } from '@/lib/utils'
import { VENUE_FULL } from '../../features/markets/crossVenue'
import type { Network } from '../../features/trading/client'
import { formatMoney } from '../../utils/format'
import { formatAsk } from '../market/askFormat'
import type { OutcomeMarket } from '../../types/market'
import { Input } from '@/components/ui/input'
import SlippageField from './SlippageField'
import { BookTip } from './EstimateTip'
import { sideAsks } from './outcomes'
import VenueLogo from '../market/VenueLogo'
import TicketSafeguards from '../ticket/TicketSafeguards'
import { TICKET_ID } from '../ticket/focusTicket'
import { focusVenues, VENUES_HEADING_ID } from './focusVenues'
import { estimatedSlippage, ticketEstimate, estimatedAmounts } from './ticketEstimate'
import type { PositionView } from './venueVerdict'

interface Props {
  network: Network
  master: string | null
  position: PositionView
  title: string
  market: OutcomeMarket
  side: 0 | 1
  onSide: (value: 0 | 1) => void
  sizeText: string
  onSizeText: (value: string) => void
  error: boolean
  onRetry: () => void
  onOpenPortfolio: () => void
  onOpenSettings: () => void
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-0.5">
      <dt className="text-sm text-fg-3">{label}</dt>
      <dd className="font-mono tabular-nums">{children}</dd>
    </div>
  )
}

export default function TradePanel({
  network,
  master,
  title,
  side,
  position,
  market,
  onSide,
  sizeText,
  onSizeText,
  error,
  onRetry,
  onOpenPortfolio,
  onOpenSettings,
}: Props) {
  const approval = useApproval(network, master)
  const rail = useRef<HTMLElement>(null)
  const [maxSlippage, setMaxSlippage] = useState(8)
  const [fits, setFits] = useState(false)
  useLayoutEffect(() => {
    const el = rail.current
    if (!el) return
    const measure = () => setFits(el.offsetHeight + 32 <= window.innerHeight)
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])
  const { state, rows, current, stale, winner, data } = position
  const hl = rows.find((row) => row.venue === 'hyperliquid')
  const cost = hl?.cost
  const amounts = cost && estimatedAmounts(cost, market.payout === 'binary')
  const asks = sideAsks(market)
  const sideName = market.sides[side]?.label
  const { warnings, cheaper } = ticketEstimate(cost ?? null, winner, hl?.unreliable ?? false)
  const slippage = current && !error ? estimatedSlippage(cost ?? null) : null
  const overMaximum = slippage !== null && slippage > maxSlippage + 1e-9
  const caution =
    overMaximum ||
    stale ||
    !current ||
    !cost ||
    hl?.age ||
    hl?.problem ||
    hl?.quality === 'wide' ||
    warnings.length ||
    amounts?.warnings.length
  return (
    <aside ref={rail} className={cn('min-w-0', fits && 'lg:sticky lg:top-4')}>
      <Panel
        id={TICKET_ID}
        tabIndex={-1}
        aria-labelledby="ticket-heading"
        className="outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <PanelHeader>
          <PanelTitle id="ticket-heading">
            Buy <span className="sr-only">on Hyperliquid</span>
          </PanelTitle>
          <span className="flex items-center gap-1.5 text-sm text-fg-2">
            <VenueLogo venue="hyperliquid" />
            Hyperliquid <span className="text-fg-3">· Mainnet estimate</span>
          </span>
        </PanelHeader>
        <div className="space-y-3 px-4 py-4">
          <p className="text-lg font-bold text-pretty wrap-anywhere">{title}</p>
          <div role="group" aria-label="Price side" className="grid grid-cols-2 gap-2">
            {market.sides.slice(0, 2).map((outcome, index) => {
              const selected = side === index
              const ask = selected && current && cost?.bestAsk != null ? cost.bestAsk : index === 0 ? asks.yes : asks.no
              return (
                <button
                  key={outcome.coin}
                  type="button"
                  aria-pressed={selected}
                  aria-label={outcome.label}
                  aria-describedby={'event-ask-' + index}
                  onClick={() => onSide(index === 0 ? 0 : 1)}
                  className={cn(
                    'inline-flex min-h-10 cursor-pointer flex-wrap items-center justify-center gap-1.5 rounded-control border px-2 py-1 font-medium wrap-anywhere outline-none transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
                    selected
                      ? index === 0
                        ? 'border-up/60 bg-up-soft text-up-text'
                        : 'border-down/60 bg-down-soft text-down-text'
                      : 'border-line-strong text-fg-2 hover:border-fg-4 hover:bg-row-hover hover:text-fg',
                  )}
                >
                  {selected && <Check className="size-3.5" aria-hidden="true" />}
                  {outcome.label}
                  <span id={'event-ask-' + index} className="font-mono tabular-nums">
                    <span className="sr-only">Hyperliquid ask </span>
                    {formatAsk(ask)}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="relative">
            <label htmlFor="event-size" className="absolute inset-y-0 left-3 flex items-center font-medium text-fg-2">
              Contracts
            </label>
            <Input
              id="event-size"
              type="text"
              autoComplete="off"
              inputMode="decimal"
              value={sizeText}
              aria-invalid={state.kind === 'invalid'}
              aria-describedby={state.kind === 'invalid' ? 'size-error' : undefined}
              onChange={(event) => onSizeText(event.target.value)}
              className="h-11 bg-transparent pr-3 pl-24 text-right font-mono text-lg font-medium tabular-nums"
            />
          </div>
          <SlippageField estimate={slippage} maximum={maxSlippage} over={overMaximum} onChange={setMaxSlippage} />
          {state.kind === 'invalid' ? (
            <p id="size-error" className="text-sm text-warn-text">
              Enter more than zero and up to 1,000,000 contracts.
            </p>
          ) : error && !data ? (
            <p className="text-warn-text">
              Estimate unavailable.{' '}
              <Button variant="link" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </p>
          ) : !current ? (
            <p className="text-sm text-fg-2">Walking the Hyperliquid book…</p>
          ) : !cost || !amounts ? (
            <p className="text-warn-text">
              {hl?.error ?? hl?.problem ?? 'No usable estimate'}.{' '}
              <Button variant="link" size="sm" onClick={onRetry}>
                Refresh
              </Button>
            </p>
          ) : (
            <div className="space-y-2">
              {hl.complete && amounts.total !== null && (
                <dl className={cn('space-y-1', stale && 'opacity-stale')}>
                  <Row label="Cost now">{formatMoney(amounts.total)}</Row>
                  {amounts.net !== null && <Row label="Net result if it wins">{formatMoney(amounts.net)}</Row>}
                  <div className="flex items-baseline justify-between gap-2 pt-1 font-medium">
                    <dt>{amounts.net === null ? 'Break-even' : 'Payout if ' + sideName + ' wins'}</dt>
                    <dd className="font-mono text-xl font-bold tabular-nums">
                      {amounts.net === null ? formatAsk(cost.breakEven) : formatMoney(cost.filled)}
                    </dd>
                  </div>
                </dl>
              )}
              {stale && <p className="text-sm text-warn-text">Snapshot stale. Refresh before comparing.</p>}
              {hl.age && (
                <p className="text-sm text-warn-text">
                  {hl.age === 'Old book' ? 'Book over 60 seconds old' : hl.age}{' '}
                  <Button size="sm" variant="link" onClick={onRetry}>
                    Refresh
                  </Button>
                </p>
              )}
              {(hl.unreliable || hl.quality === 'wide') && (
                <div>
                  <BookTip row={hl} />
                </div>
              )}
              {hl.problem && !hl.unreliable && (hl.complete || cost.unfilled === 0) && (
                <p className="text-sm text-warn-text">{hl.problem}</p>
              )}
              {[...warnings, ...amounts.warnings].map((warning) => (
                <p key={warning} className="text-sm text-warn-text">
                  {warning}
                </p>
              ))}
              {cheaper && (
                <p className="text-sm text-fg-2">
                  {VENUE_FULL[cheaper.venue]} breaks even{' '}
                  <span className="font-mono tabular-nums">{formatAsk(cheaper.saving)}</span> below Hyperliquid.{' '}
                  <a className="text-primary-text underline" href={'#' + VENUES_HEADING_ID} onClick={focusVenues}>
                    See venues
                  </a>
                </p>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Button className="w-full" size="lg" variant={caution ? 'secondary' : 'primary'} onClick={onOpenPortfolio}>
              Open Testnet ticket <ArrowRight aria-hidden="true" />
            </Button>
            <p className="text-center text-sm text-fg-3">Choose a separate outcome on Testnet.</p>
          </div>
        </div>
      </Panel>
      <TicketSafeguards
        compact
        keyValidUntil={approval?.validUntil ?? null}
        network={network}
        master={master}
        onOpenSettings={onOpenSettings}
        className="px-4 pt-3"
      />
    </aside>
  )
}
