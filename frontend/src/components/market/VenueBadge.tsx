import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { VENUE_FULL, VENUE_SHORT, type QuoteVenue } from '../../features/markets/crossVenue'

interface VenueBadgeProps {
  venue: QuoteVenue
  // A price (or "—") after the venue code: "HL 30.9¢".
  value?: string
  // A comparable link: shows ≈ and the note on how the venues differ.
  comparableNote?: string
  // Hover note for everything else (an error, "identical rules").
  title?: string
  className?: string
}

// The small venue mark (DESIGN.md: venue colors only here). A comparable
// link carries ≈ and its note in a tooltip, plus sr-only text so the
// note is never hover-only for screen readers.
function VenueBadge({ venue, value, comparableNote, title, className }: VenueBadgeProps) {
  const comparable = comparableNote !== undefined
  const badge = (
    <Badge variant={venue} className={cn('relative font-mono tabular-nums', className)} title={comparable ? undefined : title}>
      <span className="sr-only">{VENUE_FULL[venue]}</span>
      <span className="font-semibold" aria-hidden="true">
        {VENUE_SHORT[venue]}
      </span>
      {comparable && <span aria-hidden="true">≈</span>}
      {value !== undefined && <span>{value}</span>}
      {comparable && <span className="sr-only">, comparable link: {comparableNote}</span>}
    </Badge>
  )
  if (!comparable) {
    return badge
  }
  return (
    <Tooltip
      content={
        <>
          <span className="font-medium text-fg">Comparable link.</span> {comparableNote}
        </>
      }
    >
      {badge}
    </Tooltip>
  )
}

export default VenueBadge
