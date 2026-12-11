import { ExchangeError } from '../../features/trading/client'
import type { OrderResult } from '../../features/trading/orders'

// What one sell in the Sell / Close all dialog came to (PF-2), so each
// result line wears a label and a color instead of reading alike:
//   sold        filled in full
//   partly      filled in part; IOC cancels the rest
//   resting     on the book (an IOC sell should never rest)
//   refused     Hyperliquid said no (an `error` status or an ExchangeError)
//   unconfirmed something else threw; the order may or may not have landed
//   not-sent    nothing left the browser (no trading key)
export type SellOutcome = 'sold' | 'partly' | 'resting' | 'refused' | 'unconfirmed' | 'not-sent'

export function sellOutcome(result: OrderResult, requested: number): SellOutcome {
  if (result.kind === 'error') return 'refused'
  if (result.kind === 'resting') return 'resting'
  return Number(result.totalSz) < requested ? 'partly' : 'sold'
}

export function thrownOutcome(error: unknown): SellOutcome {
  return error instanceof ExchangeError ? 'refused' : 'unconfirmed'
}

export const SELL_OUTCOME_BADGE: Record<SellOutcome, { label: string; variant: 'up' | 'warn' | 'selected' | 'down' | 'neutral' }> = {
  sold: { label: 'Sold', variant: 'up' },
  partly: { label: 'Partly sold', variant: 'warn' },
  resting: { label: 'Resting', variant: 'selected' },
  refused: { label: 'Not sold', variant: 'down' },
  unconfirmed: { label: 'Not confirmed', variant: 'warn' },
  'not-sent': { label: 'Not sent', variant: 'neutral' },
}
