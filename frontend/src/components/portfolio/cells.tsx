import { Badge } from '@/components/ui/badge'
import { stamp } from './format'

// Cells the Portfolio tables share (M6).

// A time, UTC first and local under it (the UTC Rule).
export function TimeCell({ ms }: { ms: number }) {
  const time = stamp(ms)
  return (
    <div className="flex flex-col font-mono text-sm whitespace-nowrap tabular-nums">
      <span className="text-fg-2">{time.utc}</span>
      {time.local !== null && <span className="text-fg-3">{time.local}</span>}
    </div>
  )
}

// The outcome's name, clamped to two lines, full name on hover.
export function OutcomeName({ name }: { name: string }) {
  return (
    <span className="line-clamp-2 max-w-[40ch] font-medium text-fg" title={name}>
      {name}
    </span>
  )
}

// "Buy Yes" / "Sell No": the direction as an up/down Badge, then the side.
export function DirectionBadge({ isBuy, side, note }: { isBuy: boolean; side: string; note?: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap">
      <Badge variant={isBuy ? 'up' : 'down'}>
        {isBuy ? 'Buy' : 'Sell'} {side}
      </Badge>
      {note !== undefined && <span className="text-sm text-fg-3">{note}</span>}
    </span>
  )
}
