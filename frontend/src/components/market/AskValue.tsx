import { TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { clockLabel } from './clock'
import type { QuoteVenue } from '../../features/markets/crossVenue'
import { formatAsk } from './askFormat'
import VenueBadge from './VenueBadge'

interface AskValueProps {
  ask: number | null
  // The venue the ask is on; a badge shows when it isn't Hyperliquid.
  venue: QuoteVenue | null
  comparableNote: string | null
  unreliable: boolean
  // Other venues were compared: a Hyperliquid ask carries "HL" too, so
  // every row says where its best ask is (owner, 2026-12-11).
  compared?: boolean
  // When the ask was read (askTime), shown in its tooltip (M3d, D-F1).
  at?: string | null
  className?: string
}

// An ask that says where it comes from (M3c, critique D-F3): "PM 15.00¢"
// when another venue is cheapest, "HL 15.90¢" when Hyperliquid beat its
// linked venues, plain "15.90¢" on a market with no links. A book
// with no reliable price says so in words with a warning mark, instead
// of a bare dash that reads as missing data (D-F2).
export default function AskValue({ ask, venue, comparableNote, unreliable, compared = false, at = null, className }: AskValueProps) {
  if (unreliable && ask === null) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-sm whitespace-nowrap text-fg-3', className)}>
        <TriangleAlert className="size-3.5 shrink-0 text-warn" aria-hidden="true" />
        No usable book
      </span>
    )
  }
  if (ask === null) {
    return <span className={cn('text-fg-4', className)}>—</span>
  }
  const checked = clockLabel(at)
  const price = (
    <span className="font-mono tabular-nums" title={checked !== null ? `Ask as of ${checked}` : undefined}>
      {formatAsk(ask)}
    </span>
  )
  if (venue === null || (venue === 'hyperliquid' && !compared)) {
    return <span className={className}>{price}</span>
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <VenueBadge venue={venue} comparableNote={comparableNote ?? undefined} />
      {price}
    </span>
  )
}
