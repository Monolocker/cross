import { allInCost, VENUE_FULL } from '../../features/markets/crossVenue'
import { formatProbability, pricesAreProbabilities } from '../../features/markets/pricing'
import type { Network } from '../../features/trading/client'
import type { VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { formatMoney, formatPrice } from '../../utils/format'

function cents(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(2)}¢`
}

interface TradePanelProps {
  market: OutcomeMarket
  network: Network
  isSettled: boolean
  sizeText: string
  onSizeText: (text: string) => void
  // Hyperliquid's row of the shared execution estimate (null while it
  // loads, or when it failed), and the cheapest complete fill anywhere.
  hyperliquid: VenueCost | null
  cheapest: VenueCost | null
  loading: boolean
  onOpenPortfolio: () => void
  // The side the estimate prices (0 Yes, 1 No) and the switch between
  // them (M3b). The Yes/No pair are buttons now.
  side: 0 | 1
  onSide: (side: 0 | 1) => void
  // "Buffalo Bills", for an outcome of a multi-outcome question.
  outcomeName: string | null
}

// The Event page's ticket column (redesign). It shares the size with
// "Compare venues" and shows what that size costs on Hyperliquid.
// Orders themselves still go through the testnet ticket in Portfolio
// (27.5): mainnet order placement is not built yet, so the main button
// says so instead of pretending.
function TradePanel({
  market,
  network,
  isSettled,
  sizeText,
  onSizeText,
  hyperliquid,
  cheapest,
  loading,
  onOpenPortfolio,
  side,
  onSide,
  outcomeName,
}: TradePanelProps) {
  const first = market.sides[0] ?? null
  const second = market.sides[1] ?? null
  const chosen = market.sides[side] ?? first
  const asProbability = pricesAreProbabilities(market)
  const hl = hyperliquid !== null && hyperliquid.error === null ? hyperliquid : null
  const hlAllIn = hl !== null ? allInCost(hl) : null
  const cheaperElsewhere =
    cheapest !== null && cheapest.venue !== 'hyperliquid' && hlAllIn !== null && allInCost(cheapest) !== null
      ? cheapest
      : null
  const saving = cheaperElsewhere !== null && hlAllIn !== null ? hlAllIn - (allInCost(cheaperElsewhere) ?? hlAllIn) : null

  return (
    <section id="trade-panel" className="card card--padded trade" aria-label="Trade">
      <div className="segmented segmented--full" role="group" aria-label="Venue">
        <button type="button" className="segmented-item segmented-item--active" aria-pressed="true">
          Hyperliquid
        </button>
        <button type="button" className="segmented-item" disabled title="In-app trading on Polymarket comes later">
          Polymarket <small>soon</small>
        </button>
        <button type="button" className="segmented-item" disabled title="In-app trading on Kalshi comes later">
          Kalshi <small>soon</small>
        </button>
      </div>

      <div className="trade-tabs">
        <span className="trade-tab trade-tab--active">Buy</span>
        <span className="trade-tab" title="Exit estimates come later (22.4: buy-only first)">
          Sell
        </span>
      </div>

      {outcomeName !== null && (
        <p className="mt-4 truncate text-base font-semibold text-fg" title={market.question}>
          {outcomeName}
        </p>
      )}

      <div className="outcome-pair" role="group" aria-label="Side to buy">
        {first !== null && (
          <button
            type="button"
            aria-pressed={side === 0}
            onClick={() => onSide(0)}
            className={`outcome outcome--yes${side === 0 ? ' outcome--active' : ''} cursor-pointer text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary`}
          >
            <span className="outcome-label">{first.label}</span>
            <span className="outcome-price">{formatPrice(first.price)}</span>
          </button>
        )}
        {second !== null && (
          <button
            type="button"
            aria-pressed={side === 1}
            onClick={() => onSide(1)}
            className={`outcome outcome--no${side === 1 ? ' outcome--active' : ''} cursor-pointer text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary`}
          >
            <span className="outcome-label">{second.label}</span>
            <span className="outcome-price">{formatPrice(second.price)}</span>
          </button>
        )}
      </div>

      {isSettled ? (
        <p className="card-message">This market has settled: there is nothing left to buy.</p>
      ) : (
        <>
          <label className="stacked-field">
            Contracts
            <input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={sizeText}
              onChange={(event) => onSizeText(event.target.value)}
            />
          </label>

          {loading && hl === null ? (
            <p className="card-message">Walking the Hyperliquid book…</p>
          ) : hl === null ? (
            <p className="card-message card-message--error">{hyperliquid?.error ?? 'No Hyperliquid estimate for this size.'}</p>
          ) : (
            <dl className="summary">
              <div>
                <dt>Avg price (est.)</dt>
                <dd>{cents(hl.averagePrice)}</dd>
              </div>
              <div>
                <dt>Cost now</dt>
                <dd>{hl.costPerContract === null ? '—' : formatMoney(hl.costPerContract * hl.filled)}</dd>
              </div>
              <div>
                <dt>Fee if it wins</dt>
                <dd>{formatMoney(hl.feeIfWins)}</dd>
              </div>
              <div>
                <dt>Pays if {chosen?.label ?? 'it'} wins</dt>
                <dd className="up">{formatMoney(hl.filled)}</dd>
              </div>
              <div>
                <dt>Break-even</dt>
                <dd>{hl.breakEven === null ? '—' : asProbability ? formatProbability(hl.breakEven) : cents(hl.breakEven)}</dd>
              </div>
            </dl>
          )}

          {hl !== null && hl.unfilled > 0 && (
            <p className="callout callout--warn">
              The Hyperliquid book can fill only {hl.filled.toLocaleString('en-US')} contracts right now.
            </p>
          )}

          {cheaperElsewhere !== null && saving !== null && hl !== null && (
            <p className="callout callout--info">
              {VENUE_FULL[cheaperElsewhere.venue]} fills this {cents(saving)} cheaper per contract ({formatMoney(saving * hl.filled)}{' '}
              total). Open it there, or keep the convenience of trading here.
            </p>
          )}

          <button type="button" className="button button--primary button--block" disabled title="Mainnet order placement is not built yet">
            Mainnet orders not enabled yet
          </button>
          <button type="button" className="button button--secondary button--block" onClick={onOpenPortfolio}>
            Open the {network.name.toLowerCase()} ticket
          </button>
          <p className="trade-note">
            Orders run on {network.name} for now, with test funds, signed in your browser by your trading key.
          </p>
        </>
      )}
    </section>
  )
}

export default TradePanel