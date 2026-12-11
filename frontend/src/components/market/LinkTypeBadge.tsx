import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import type { LinkSource, MatchLevel } from '../../types/venue'

// What an automatic link is, in one place (M5 extension, decision 1a).
export const AUTO_MATCH_TEXT = 'Matched automatically on team names and dates. No one has compared the rules yet.'

interface LinkTypeBadgeProps {
  // null: Hyperliquid itself, the market the others are compared to.
  matchLevel: MatchLevel | null
  // How a comparable link differs (shown on hover, and to screen readers).
  note?: string
  // "auto": made by the auto-linker and not reviewed (M5 extension). It
  // shows instead of the level, which no person has judged yet.
  source?: LinkSource
}

// How a venue's market relates to this one (DESIGN.md, Badges: link
// type). Comparable is amber: the venues can pay differently at the
// edges, which is worth a second look.
function LinkTypeBadge({ matchLevel, note = '', source = 'person' }: LinkTypeBadgeProps) {
  if (matchLevel !== null && source === 'auto') {
    // Dashed: provisional, not a judgement (DESIGN.md, Badges: link type).
    return (
      <Tooltip
        content={
          <>
            <span className="font-medium text-fg">Auto-matched.</span> {AUTO_MATCH_TEXT}
          </>
        }
      >
        <Badge variant="neutral" tabIndex={0} className="border-dashed whitespace-nowrap">
          Auto-matched
          <span className="sr-only">: {AUTO_MATCH_TEXT}</span>
        </Badge>
      </Tooltip>
    )
  }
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
