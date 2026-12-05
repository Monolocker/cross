import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import type { MatchLevel } from '../../types/venue'

interface LinkTypeBadgeProps {
  // null: Hyperliquid itself, the market the others are compared to.
  matchLevel: MatchLevel | null
  // How a comparable link differs (shown on hover, and to screen readers).
  note?: string
}

// How a venue's market relates to this one (DESIGN.md, Badges: link
// type). Comparable is amber: the venues can pay differently at the
// edges, which is worth a second look.
function LinkTypeBadge({ matchLevel, note = '' }: LinkTypeBadgeProps) {
  if (matchLevel === null) {
    return <Badge variant="neutral">Source</Badge>
  }
  if (matchLevel === 'identical') {
    return <Badge variant="neutral" title="Same rules on both venues">Identical</Badge>
  }
  const badge = (
    <Badge variant="warn" tabIndex={note === '' ? undefined : 0}>
      <span aria-hidden="true">≈</span> Comparable
      {note !== '' && <span className="sr-only">: {note}</span>}
    </Badge>
  )
  if (note === '') {
    return badge
  }
  return (
    <Tooltip
      content={
        <>
          <span className="font-medium text-fg">Comparable link.</span> {note}
        </>
      }
    >
      {badge}
    </Tooltip>
  )
}

export default LinkTypeBadge
