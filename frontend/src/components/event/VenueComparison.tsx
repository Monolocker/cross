import type { useExecution } from '../../api/queries'
import { allInCost, cheapestCost, VENUE_FULL, VENUE_SHORT } from '../../features/markets/crossVenue'
import type { ExecutionVenue, VenueCost } from '../../types/execution'
import type { OutcomeMarket } from '../../types/market'
import { formatMoney, formatTime } from '../../utils/format'

const QUICK_SIZES = [100, 500, 1000, 5000]
const COLUMNS = 10

// Costs differ by fractions of a cent, so two decimals: 38.81¢ vs 39.34¢
// is the whole story here.
function cents(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(2)}¢`
}

function contracts(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// One sentence on what the table says, so nobody has to read every
// column to find the answer.
function verdict(venues: VenueCost[], size: number, sideLabel: string): string {
  const hl = venues.find((cost) => cost.venue === 'hyperliquid') ?? null
  const cheapest = cheapestCost(venues)
  const amount = `${contracts(size)} ${sideLabel}`

  if (venues.length === 1) {
    return 'Only Hyperliquid quotes this market so far. Link it to Polymarket or Kalshi under Venue links to compare costs.'
  }
  if (cheapest === null) {
    return `No two venues can fill all ${amount} right now, so there is no like-for-like winner. Partial fills are shown below.`
  }
  const best = allInCost(cheapest)
  if (cheapest.venue === 'hyperliquid' || best === null) {
    return `Hyperliquid is cheapest for ${amount} at ${cents(best)} all-in.`
  }

  let sentence = `${VENUE_FULL[cheapest.venue]} is cheapest for ${amount} at ${cents(best)} all-in`
  const hlCost = hl !== null && hl.error === null && hl.unfilled === 0 ? allInCost(hl) : null
  if (hlCost !== null) {
    sentence += `, ${cents(hlCost - best)} per contract (${formatMoney((hlCost - best) * size)}) less than Hyperliquid`
  }
  sentence += '.'

  // The trap the table exists to show: the lowest ask is not always the
  // cheapest fill once depth and fees are counted.
  const quoted = venues.filter((cost) => cost.error === null && cost.bestAsk !== null)
  const lowestAsk = quoted.reduce<VenueCost | null>(
    (low, cost) => (low === null || (cost.bestAsk ?? Infinity) < (low.bestAsk ?? Infinity) ? cost : low),
    null,
  )
  if (lowestAsk !== null && lowestAsk.venue !== cheapest.venue) {
    sentence += ` ${VENUE_FULL[lowestAsk.venue]} shows the lowest ask, but fees and depth erase it at this size.`
  }
  return sentence
}

interface VenueRowProps {
  cost: VenueCost
  size: number
  note: string
  isCheapest: boolean
}

function VenueRow({ cost, size, note, isCheapest }: VenueRowProps) {
  const badge = (
    <span className={`venue-badge venue-badge--${cost.venue}`}>{VENUE_SHORT[cost.venue]}</span>
  )

  if (cost.error !== null) {
    return (
      <tr className="vc-row">
        <td>
          <div className="vc-venue">
            {badge}
            <span className="vc-venue-name">{VENUE_FULL[cost.venue]}</span>
          </div>
        </td>
        <td colSpan={COLUMNS - 1} className="vc-error">
          {cost.error}
        </td>
      </tr>
    )
  }

  const allIn = allInCost(cost)
  const fees = cost.feeNow + cost.feeIfWins
  const feeTitle = [
    cost.feeBasis,
    cost.feeIfWins > 0 ? `${formatMoney(cost.feeNow)} now, ${formatMoney(cost.feeIfWins)} if it wins` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <tr className={isCheapest ? 'vc-row vc-row--best' : 'vc-row'}>
      <td>
        <div className="vc-venue">
          {badge}
          <span className="vc-venue-name">{VENUE_FULL[cost.venue]}</span>
          {isCheapest && <span className="best-badge">Cheapest</span>}
          {cost.warnings.length > 0 && (
            <span className="warn-icon" title={cost.warnings.join('\n')} aria-label={`Warnings: ${cost.warnings.join('; ')}`}>
              ⚠
            </span>
          )}
        </div>
        {note !== '' && <p className="vc-note">{note}</p>}
      </td>
      <td>
        {cost.matchLevel === null ? (
          <span className="match match--source">Source</span>
        ) : cost.matchLevel === 'identical' ? (
          <span className="match match--identical">Identical</span>
        ) : (
          <span className="match match--comparable">≈ Comparable</span>
        )}
      </td>
      <td className="num mono">{cents(cost.bestAsk)}</td>
      <td className="num mono">{cents(cost.averagePrice)}</td>
      <td className="num mono muted">{cost.slippage === null ? '—' : `+${cents(cost.slippage)}`}</td>
      <td className="num mono muted" title={feeTitle}>
        {formatMoney(fees)}
      </td>
      <td className={isCheapest ? 'num mono vc-allin vc-allin--best' : 'num mono vc-allin'} title="Break-even price per $1 contract after every fee">
        {cents(allIn)}
      </td>
      <td className="num mono">{cost.costPerContract === null ? '—' : formatMoney(cost.costPerContract * cost.filled)}</td>
      <td className={cost.unfilled > 0 ? 'num mono warn' : 'num mono'}>
        {cost.unfilled > 0 ? `${contracts(cost.filled)} of ${contracts(size)}` : contracts(cost.filled)}
      </td>
      <td className="num">
        {cost.venue === 'hyperliquid' ? (
          <a className="button button--primary button--sm" href="#trade-panel">
            Ticket
          </a>
        ) : (
          <span className="muted small">In-app soon</span>
        )}
      </td>
    </tr>
  )
}

interface VenueComparisonProps {
  market: OutcomeMarket
  sizeText: string
  onSizeText: (text: string) => void
  size: number | null
  execution: ReturnType<typeof useExecution>
  // Each confirmed link's note, by venue ("" for identical links).
  notes: Map<ExecutionVenue, string>
}

// "Compare venues" (redesign of 22.4's "Cost to buy"): what buying the
// chosen size costs on Hyperliquid and every confirmed link, all fees
// included, with the cheapest complete fill highlighted.
function VenueComparison({ market, sizeText, onSizeText, size, execution, notes }: VenueComparisonProps) {
  const sideLabel = market.sides[0]?.label ?? 'Yes'

  let summary: string | null = null
  let body
  if (size === null) {
    body = <p className="card-message">Enter a number of contracts between 1 and 1,000,000.</p>
  } else if (execution.isPending) {
    body = <p className="card-message">Walking the order books…</p>
  } else if (execution.isError) {
    body = <p className="card-message card-message--error">Could not estimate costs: {execution.error.message}</p>
  } else {
    const estimate = execution.data
    const cheapest = cheapestCost(estimate.venues)
    summary = verdict(estimate.venues, estimate.size, sideLabel)
    body = (
      <div className={execution.isPlaceholderData ? 'vc-scroll vc-scroll--updating' : 'vc-scroll'}>
        <table className="vc">
          <thead>
            <tr>
              <th>Venue</th>
              <th>Match</th>
              <th className="num">Best ask</th>
              <th className="num">Avg fill</th>
              <th className="num">Slippage</th>
              <th className="num">Fees</th>
              <th className="num">All-in</th>
              <th className="num">Cost now</th>
              <th className="num">Filled</th>
              <th className="num">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {estimate.venues.map((cost) => (
              <VenueRow
                key={`${cost.venue}-${cost.externalId ?? ''}`}
                cost={cost}
                size={estimate.size}
                note={notes.get(cost.venue) ?? ''}
                isCheapest={cheapest !== null && cost.venue === cheapest.venue}
              />
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const settlesAt = execution.data?.settlesAt ?? null

  return (
    <section className="card" aria-labelledby="compare-heading">
      <div className="card-head">
        <div>
          <h2 id="compare-heading" className="card-title">
            Compare venues
          </h2>
          <p className="card-subtitle">All-in cost to buy {sideLabel} at current books, every fee included</p>
        </div>
        <div className="vc-controls">
          <span className="side-pill">Buy {sideLabel}</span>
          <div className="segmented" role="group" aria-label="Quick sizes">
            {QUICK_SIZES.map((quick) => (
              <button
                key={quick}
                type="button"
                className={sizeText === String(quick) ? 'segmented-item segmented-item--active' : 'segmented-item'}
                aria-pressed={sizeText === String(quick)}
                onClick={() => onSizeText(String(quick))}
              >
                {quick.toLocaleString('en-US')}
              </button>
            ))}
          </div>
          <label className="inline-field">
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
        </div>
      </div>

      {summary !== null && (
        <div className="verdict" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <p>{summary}</p>
        </div>
      )}

      {body}

      <p className="card-footnote">
        {execution.data?.assumptions.join(' ') ?? 'Buying the Yes side by crossing each book now, at base fee rates.'}
        {settlesAt !== null && ` Capital is held until settlement: ${formatTime(settlesAt)?.utc}.`} Polymarket and Kalshi orders
        are placed on their own sites for now.
      </p>
    </section>
  )
}

export default VenueComparison