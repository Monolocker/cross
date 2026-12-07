import type { OrderKind, TicketTif } from '../../features/trading/ticket'

// Words for the testnet ticket (M4): prices are typed and signed as
// Hyperliquid decimals (0.42), and shown in cents beside them, as every
// other price in the app is. Pure, tested in orderText.test.ts.

// "42.00¢" for a typed price strictly between 0 and 1; null otherwise
// (empty, not a number, out of range), so nothing shows while typing.
export function priceInCents(text: string): string | null {
  if (text.trim() === '') return null
  const value = Number(text)
  if (!Number.isFinite(value) || value <= 0 || value >= 1) return null
  return `${(value * 100).toFixed(2)}¢`
}

export interface OrderWords {
  kind: OrderKind
  isBuy: boolean
  size: string
  sideName: string
  price: string
  tif: TicketTif
  notional: number | null
}

// The reviewed order in words, the way it will be signed: "Buy 100 Yes at
// 0.42 (42.00¢), good till canceled (GTC). Order value 42.00 USDC." The
// outcome and network are shown above it, since outcome titles often end
// in a question mark.
export function orderSentence(order: OrderWords): string {
  const cents = priceInCents(order.price)
  const at = `${order.price}${cents === null ? '' : ` (${cents})`}`
  const verb = order.kind === 'market' ? `Market ${order.isBuy ? 'buy' : 'sell'}` : order.isBuy ? 'Buy' : 'Sell'
  const where = order.kind === 'market' ? `no worse than ${at}` : `at ${at}`
  const tif = order.kind === 'market' || order.tif === 'Ioc' ? 'fill now or cancel (IOC)' : 'good till canceled (GTC)'
  let value = ''
  if (order.notional !== null) {
    const usdc = `${order.notional.toFixed(2)} USDC`
    value =
      order.kind === 'market'
        ? ` ${order.isBuy ? 'Costs at most' : 'Receives at least'} ${usdc}, before fees.`
        : ` Order value ${usdc}.`
  }
  return `${verb} ${order.size} ${order.sideName} ${where}, ${tif}.${value}`
}
