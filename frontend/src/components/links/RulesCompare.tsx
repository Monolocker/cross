import { VENUE_FULL, type QuoteVenue } from '../../features/markets/crossVenue'
import VenueBadge from '../market/VenueBadge'

interface RulesCompareProps {
  // This market's rules (ourRules), null while loading or when it has none.
  ours: string | null
  venue: QuoteVenue
  theirs: string
  // Under the sheet's h2 directly (Paste a market) or under a venue's h3
  // (Suggested), so the outline never skips a level.
  headingLevel: 3 | 4
}

// The two rule texts side by side (M5, decision 1a): judging whether a
// link is identical or comparable is reading these against each other,
// so neither depends on the page behind the sheet. Each column scrolls
// on its own.
function RulesCompare({ ours, venue, theirs, headingLevel }: RulesCompareProps) {
  const subject = headingLevel === 4 ? 'This question' : 'This market'
  const Heading = headingLevel === 3 ? 'h3' : 'h4'
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <section aria-label={`${subject} rules`} className="flex min-w-0 flex-col gap-2">
        <Heading className="flex items-center gap-2 text-sm font-medium text-fg-2">
          <span aria-hidden="true">
            <VenueBadge venue="hyperliquid" />
          </span>
          {subject}
        </Heading>
        <div className="max-h-72 overflow-y-auto rounded-control border border-line bg-bg-sunk p-3 text-sm whitespace-pre-line text-fg-2" tabIndex={0}>
          {ours ?? 'No rules text for this market. Check its spec on the page before confirming.'}
        </div>
      </section>
      <section aria-label={`${VENUE_FULL[venue]}'s rules`} className="flex min-w-0 flex-col gap-2">
        <Heading className="flex items-center gap-2 text-sm font-medium text-fg-2">
          <span aria-hidden="true">
            <VenueBadge venue={venue} />
          </span>
          {VENUE_FULL[venue]}
        </Heading>
        <div className="max-h-72 overflow-y-auto rounded-control border border-line bg-bg-sunk p-3 text-sm whitespace-pre-line text-fg-2" tabIndex={0}>
          {theirs.trim() !== '' ? theirs : `${VENUE_FULL[venue]} returned no rules text for this market.`}
        </div>
      </section>
    </div>
  )
}

export default RulesCompare
