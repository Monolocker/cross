import { formatTime } from '../../utils/format'

// Portfolio's figures (M6, decision 4a): the Cents Rule's two decimals
// for prices, dollars to the cent, signed gains and losses with a real
// minus sign. The 3- and 5-decimal values (`cents` and `dollars` in
// features/trading/account.ts) stay in each cell's tooltip.

// 0.75212 -> "75.21¢"
export function priceCents(price: number | null): string {
  if (price === null || !Number.isFinite(price)) return '—'
  return `${(price * 100).toFixed(2)}¢`
}

// 225.636 -> "$225.64"; signed: "+$28.00" / "−$14.36". A value that
// rounds to zero carries no sign ("$0.00", never "−$0.00").
export function usd(value: number | null, signed = false): string {
  if (value === null || !Number.isFinite(value)) return '—'
  const fixed = Math.abs(value).toFixed(2)
  const zero = Number(fixed) === 0
  const sign = zero ? '' : value < 0 ? '−' : signed ? '+' : ''
  return `${sign}$${Number(fixed).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// 0.3415 -> "+34.15%"; -0.0598 -> "−5.98%".
export function percent(fraction: number | null): string {
  if (fraction === null || !Number.isFinite(fraction)) return '—'
  const fixed = Math.abs(fraction * 100).toFixed(2)
  const sign = Number(fixed) === 0 ? '' : fraction < 0 ? '−' : '+'
  return `${sign}${fixed}%`
}

export type Tone = 'up' | 'down' | 'flat'

// Which color a gain or loss wears; an amount that rounds to zero cents
// is neither.
export function tone(value: number | null): Tone {
  if (value === null || !Number.isFinite(value) || Math.abs(value) < 0.005) return 'flat'
  return value > 0 ? 'up' : 'down'
}

export const TONE_TEXT: Record<Tone, string> = {
  up: 'text-up-text',
  down: 'text-down-text',
  flat: 'text-fg-2',
}

// 300 -> "300"; 1250.5 -> "1,250.5". Contracts as Hyperliquid sends them.
export function contracts(value: number | string): string {
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString('en-US', { maximumFractionDigits: 6 }) : String(value)
}

// "0 / 100": filled of the original size.
export function filledOfSize(originalSize: string, remainingSize: string): string {
  const original = Number(originalSize)
  return `${contracts(original - Number(remainingSize))} / ${contracts(original)}`
}

// A time in ms, UTC first and local second (the UTC Rule):
// { utc: "Dec 04, 2026 19:05 UTC", local: "Dec 4, 1:05 PM CST" }.
export function stamp(ms: number): { utc: string; local: string | null } {
  if (!Number.isFinite(ms) || ms <= 0) return { utc: '—', local: null }
  return formatTime(new Date(ms).toISOString()) ?? { utc: '—', local: null }
}

export type StatusVariant = 'selected' | 'neutral' | 'down'

// Order history status as a Badge: still open is selected, a rejected
// order is red, everything else (filled, canceled, ...) is neutral.
export function statusVariant(status: string): StatusVariant {
  if (status === 'open') return 'selected'
  if (status === 'rejected' || status.endsWith('Rejected')) return 'down'
  return 'neutral'
}

// "filled" -> "Filled"; Hyperliquid's camelCase statuses
// ("marginCanceled") read as words ("Margin canceled").
export function statusLabel(status: string): string {
  const words = status.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
