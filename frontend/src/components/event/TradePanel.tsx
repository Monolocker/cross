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
}: TradePanelProps) {
  const first = market.sides[0] ?? null
  const second = market.sides[1] ?? null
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

      <div className="outcome-pair">
        {first !== null && (
          <div className="outcome outcome--yes outcome--active">
            <span className="outcome-label">{first.label}</span>
            <span className="outcome-price">{formatPrice(first.price)}</span>
          </div>
        )}
        {second !== null && (
          <div className="outcome" title={`Cost estimates cover ${first?.label ?? 'the first side'} for now`}>
            <span className="outcome-label">{second.label}</span>
            <span className="outcome-price">{formatPrice(second.price)}</span>
          </div>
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
                <dt>Pays if {first?.label ?? 'it'} wins</dt>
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