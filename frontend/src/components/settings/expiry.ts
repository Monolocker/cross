// How long a trading key has left (M7 decision 7): "in 23h 12m",
// amber under an hour, "expired" once past. The expiry is a safeguard,
// so it is always shown, UTC first, local second, with this beside it.

const MINUTE = 60_000
const HOUR = 60 * MINUTE
export const SOON_MS = HOUR

export interface TimeLeft {
  text: string // "in 23h 12m", "in 45m", "expired"
  soon: boolean // under an hour left (and not yet expired)
  expired: boolean
}

export function timeLeft(validUntil: number, now: number): TimeLeft {
  const left = validUntil - now
  if (!Number.isFinite(left) || left <= 0) return { text: 'expired', soon: false, expired: true }
  const days = Math.floor(left / (24 * HOUR))
  const hours = Math.floor((left % (24 * HOUR)) / HOUR)
  const minutes = Math.floor((left % HOUR) / MINUTE)
  let text
  if (days > 0) text = `in ${days}d ${hours}h`
  else if (hours > 0) text = `in ${hours}h ${minutes}m`
  else text = minutes > 0 ? `in ${minutes}m` : 'in under a minute'
  return { text, soon: left < SOON_MS, expired: false }
}

// A key can expire while the Settings page stays open.
export function keyStatus(left: TimeLeft | null) {
  if (!left) return { label: 'Not approved', variant: 'neutral' } as const
  if (left.expired) return { label: 'Expired', variant: 'down' } as const
  if (left.soon) return { label: 'Expiring soon', variant: 'warn' } as const
  return { label: 'Approved', variant: 'up' } as const
}
