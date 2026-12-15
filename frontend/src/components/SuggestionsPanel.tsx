import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSuggestions } from '../api/queries'
import { VENUE_NAMES } from '../features/markets/venues'
import type { OutcomeMarket } from '../types/market'
import type { Suggestion, Venue } from '../types/venue'
import LinkConfirmForm from './LinkConfirmForm'
import RulesCompare from './links/RulesCompare'
import CloseGapNote from './links/CloseGapNote'
import { closeGap } from './links/linking'
import VenueSiteLink from './links/VenueSiteLink'
import { formatAsk } from './market/askFormat'
import { clockLabel } from './market/clock'
import VenueBadge from './market/VenueBadge'

interface SuggestionCardProps {
  suggestion: Suggestion
  // The page's outcome: its question's outcomes share its event time and
  // resolve-by, which the close-date check measures against.
  market: OutcomeMarket
  alreadyLinked: boolean
  ourRules: string | null
}

// One venue's candidate match, with everything needed to judge it: the
// outcome pairs with their asks, both venues' rules side by side, and
// the confirm form. Nothing is saved until the person confirms.
function SuggestionCard({ suggestion, market, alreadyLinked, ourRules }: SuggestionCardProps) {
  const venue = VENUE_NAMES[suggestion.venue]
  const url = suggestion.pairs.find((pair) => pair.quote.url != null)?.quote.url ?? null
  // Keep the submitted card mounted as the venue list refreshes.
  const [submitted, setSubmitted] = useState(false)
  // Critique F2: the first pair whose market closes far from this
  // question's event (the pairs usually share one close time).
  const gaps = suggestion.pairs.map((pair) => closeGap(market, pair.quote.closesAt))
  const firstGap = gaps.findIndex((gap) => gap !== null)
  const gap = firstGap === -1 ? null : gaps[firstGap]

  return (
    <section aria-label={`${venue} match`} className="flex flex-col gap-4 border-b border-line pb-6 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 text-base font-semibold text-fg">
          <VenueBadge venue={suggestion.venue} />
          <span className="truncate">{suggestion.eventTitle}</span>
        </h3>
        {url !== null && <VenueSiteLink venue={suggestion.venue} url={url} />}
      </div>

      {/* Critique F1: what each row compares, side for side. */}
      <p className="text-sm text-fg-3">
        Confirming links all <span className="font-mono tabular-nums">{suggestion.pairs.length}</span> listed
        {suggestion.pairs.length === 1 ? ' pair' : ' pairs'}. Match Hyperliquid’s Yes to the side shown on {venue}.
      </p>
      <div className="relative overflow-x-auto">
        <Table className="min-w-[30rem]">
          <TableHeader>
            <TableRow>
              <TableHead>This question</TableHead>
              <TableHead>{venue} market</TableHead>
              <TableHead numeric>Side · ask before fees</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {suggestion.pairs.map((pair, index) => (
              <TableRow key={pair.marketId}>
                <TableCell className="font-medium text-fg">{pair.outcomeLabel}</TableCell>
                <TableCell className="text-fg-2">
                  {pair.quote.title}
                  {gaps[index] != null && <span className="sr-only"> (closes far from this question's event)</span>}
                </TableCell>
                <TableCell numeric>
                  <span className="font-sans text-fg-2">{pair.quote.sideLabel}</span> {formatAsk(pair.quote.ask)}
                  <span className="block text-xs text-fg-3">{clockLabel(pair.quote.fetchedAt) ?? 'Time unavailable'}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {alreadyLinked && !submitted ? (
        // 22.5: no confirm form for a venue this outcome is already linked
        // to; confirming again could only be refused (409).
        <Callout variant="info">
          Already linked on {venue}. Choose Review link from the {venue} menu in Compare venues to check the match.
        </Callout>
      ) : (
        <>
          {suggestion.unmatched.length > 0 && (
            <p className="text-sm text-fg-3">
              Not linked, no equivalent on {venue}: {suggestion.unmatched.join(', ')}
            </p>
          )}
          {gap != null && (
            <CloseGapNote
              gap={gap}
              variant="callout"
              venueName={`The ${venue} market`}
              closesAt={suggestion.pairs[firstGap]?.quote.closesAt ?? null}
            />
          )}
          <p className="text-sm text-fg-2">
            Read both rules before confirming, especially what happens if the match is postponed or cancelled.
          </p>
          <RulesCompare ours={ourRules} venue={suggestion.venue} theirs={suggestion.rules} headingLevel={4} />
          <LinkConfirmForm
            venue={suggestion.venue}
            links={suggestion.pairs.map((pair) => ({ marketId: pair.marketId, externalId: pair.quote.externalId }))}
            onSubmitted={setSubmitted}
            identicalUnavailable={
              gap != null ? 'Unavailable: the close dates differ, so the payout cannot match in every case' : null
            }
          />
        </>
      )}
    </section>
  )
}

interface SuggestionsPanelProps {
  questionId: string
  market: OutcomeMarket
  // Venues this outcome already has a confirmed link to.
  linkedVenues: Venue[]
  ourRules: string | null
}

// "Find on other venues" (22.3b): candidate matches for this football
// question, searched once when the sheet opens.
function SuggestionsPanel({ questionId, market, linkedVenues, ourRules }: SuggestionsPanelProps) {
  const suggestions = useSuggestions(questionId, true)

  if (suggestions.isPending) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <p className="text-sm text-fg-3">
          Searching Polymarket and Kalshi… The first search can take several seconds while Kalshi's series list loads.
        </p>
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (suggestions.isError) {
    return (
      <Callout variant="error" role="alert">
        <p>Search failed: {suggestions.error.message}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => void suggestions.refetch()}>
          Try again
        </Button>
      </Callout>
    )
  }
  if (suggestions.data.length === 0) {
    return <p className="text-base text-fg-3">No matching event found on Polymarket or Kalshi. Paste a market instead.</p>
  }
  return (
    <div className="flex flex-col gap-6">
      {suggestions.data.map((suggestion) => (
        <SuggestionCard
          key={suggestion.venue}
          suggestion={suggestion}
          market={market}
          alreadyLinked={linkedVenues.includes(suggestion.venue)}
          ourRules={ourRules}
        />
      ))}
    </div>
  )
}

export default SuggestionsPanel
