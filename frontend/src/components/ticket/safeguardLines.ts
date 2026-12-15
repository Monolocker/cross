import { MAX_ORDER_VALUE, MIN_ORDER_VALUE, PRICE_BAND } from '../../features/trading/ticket'
import { clockTime } from '../market/clock'

// What both tickets show about the rules an order must pass (M4, critique
// E-F11; DESIGN.md: safeguards are visible, not hidden in a tooltip). The
// values come from features/trading/ticket.ts, which enforces them, so the
// words can't drift from the checks. Pure, tested in safeguardLines.test.ts.

export interface SafeguardLine {
  label: string
  value: string
  // 'warn' when the line blocks trading or soon will (no key, key about
  // to expire).
  tone: 'normal' | 'warn'
}

export interface SafeguardInput {
  // The connected wallet; null when none.
  master: string | null
  // When the stored trading key stops working (ms), or null without one.
  keyValidUntil: number | null
  now: number
}

// A key with less than this left is called out: an order signed now
// still goes through, but the next session will need a new approval.
const KEY_SOON_MS = 60 * 60 * 1000

function cents(value: number): string {
  return `${Math.round(value * 100)}¢`
}

function timeLeft(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  if (minutes < 60) return `${minutes} min left`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h left` : `${hours}h ${rest}m left`
}

export function keyLine({ master, keyValidUntil, now }: SafeguardInput): SafeguardLine {
  if (master === null) {
    return { label: 'Trading key', value: 'Connect a wallet to approve one', tone: 'warn' }
  }
  if (keyValidUntil === null || keyValidUntil <= now) {
    return { label: 'Trading key', value: 'None: approve one in Settings', tone: 'warn' }
  }
  const time = clockTime(new Date(keyValidUntil).toISOString())
  const at = time === null ? '' : `${time.utc} (${time.local}), `
  return {
    label: 'Trading key',
    value: `Expires ${at}${timeLeft(keyValidUntil - now)}`,
    tone: keyValidUntil - now < KEY_SOON_MS ? 'warn' : 'normal',
  }
}

// The order rules, in the order a trader meets them.
export function orderRuleLines(): SafeguardLine[] {
  return [
    { label: 'Order cap', value: `Buys up to ${MAX_ORDER_VALUE.toLocaleString('en-US')} USDC`, tone: 'normal' },
    { label: 'Price band', value: `Fills at most ${cents(PRICE_BAND)} past the best price`, tone: 'normal' },
    { label: 'Minimum', value: `${MIN_ORDER_VALUE} USDC per order`, tone: 'normal' },
  ]
}

export function ticketSafeguards(input: SafeguardInput): SafeguardLine[] {
  return [...orderRuleLines(), keyLine(input)]
}

// Keep the same enforced limits visible beneath the Event estimate.
export function compactOrderLimits() {
  return [
    { label: 'Buy cap', value: MAX_ORDER_VALUE + ' USDC' },
    { label: 'Price band', value: '±' + cents(PRICE_BAND) },
    { label: 'Minimum', value: MIN_ORDER_VALUE + ' USDC' },
  ]
}
