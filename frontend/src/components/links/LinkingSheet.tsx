import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Sheet } from '@/components/ui/sheet'
import { formatTime } from '../../utils/format'
import { VENUE_NAMES } from '../../features/markets/venues'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry, Venue } from '../../types/venue'
import LinkConfirmForm from '../LinkConfirmForm'
import ManualLinkPanel from '../ManualLinkPanel'
import SuggestionsPanel from '../SuggestionsPanel'
import { outcomeLabel } from '../event/outcomes'
import { AUTO_MATCH_TEXT } from '../market/LinkTypeBadge'
import CloseGapNote from './CloseGapNote'
import { canSuggest, closeGap, hyperliquidSides, type LinkTool } from './linking'
import RulesCompare from './RulesCompare'
import VenueSiteLink from './VenueSiteLink'

interface LinkingSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tool: LinkTool
  onTool: (tool: LinkTool) => void
  market: OutcomeMarket
  linkedVenues: Venue[]
  // The links request failed, so linkedVenues can't be trusted: the
  // tools wait rather than offer a link that may already exist.
  linksError: string | null
  onRetryLinks: () => void
  ourRules: string | null
  // "Paste a market" starts on this venue (a "Find on …" row).
  venue: Venue
  // An existing link being reviewed: the
  // sheet shows both rule texts and the review form instead of the tools.
  reviewing: ElsewhereEntry | null
  // Focus goes back here on close (the "More for the … link" trigger when
  // Review opened from its menu; Event audit, 2026-12-10).
  returnFocus?: HTMLElement | null
}

function ReviewBody({ market, entry, ourRules }: { market: OutcomeMarket; entry: ElsewhereEntry; ourRules: string | null }) {
  const [saved, setSaved] = useState(false)
  const { link, quote } = entry
  const name = VENUE_NAMES[link.venue]
  const sides = hyperliquidSides(market)
  const gap = closeGap(market, quote?.closesAt ?? null)
  return (
    <div className="flex flex-col gap-4">
      {link.source === 'auto' && !saved && (
        <Callout variant="info" title="Auto-matched">
          {AUTO_MATCH_TEXT}
        </Callout>
      )}
      <div className="flex flex-col gap-1">
        <p className="text-base text-fg">{quote?.title ?? link.externalId}</p>
        <p className="text-sm text-fg-2">
          Hyperliquid's <span className="font-medium text-fg">{sides.first}</span> is compared with{' '}
          <span className="font-medium text-fg">{quote?.sideLabel ?? 'Yes'}</span> on this {name} market, and {sides.second} with
          its other side. Check both pay out in the same case.
        </p>
        {quote?.url != null && (
          <div className="mt-1">
            <VenueSiteLink venue={link.venue} url={quote.url} />
          </div>
        )}
      </div>
      {gap !== null && quote !== null && <CloseGapNote gap={gap} variant="review" venueName={name} closesAt={quote.closesAt} />}
      <RulesCompare ours={ourRules} venue={link.venue} theirs={quote?.rules ?? ''} headingLevel={3} />
      <LinkConfirmForm
        venue={link.venue}
        links={[{ marketId: link.marketId, externalId: link.externalId }]}
        identicalUnavailable={gap !== null ? 'Unavailable because the close dates differ' : null}
        existing={{ link, gap, onSaved: () => setSaved(true) }}
      />
    </div>
  )
}

// The linking tools in a sheet over the Event page (M5, decision 1a):
// room for both venues' rules side by side. Opened from Venues' "Find on
// …" rows and "Review" (M5 extension). Suggestions exist only for
// football matches, so the switch shows only there.
function LinkingSheet({
  open,
  onOpenChange,
  tool,
  onTool,
  market,
  linkedVenues,
  linksError,
  onRetryLinks,
  ourRules,
  venue,
  reviewing,
  returnFocus = null,
}: LinkingSheetProps) {
  const suggest = canSuggest(market)
  const active: LinkTool = suggest ? tool : 'manual'
  const label = outcomeLabel(market)
  const grouped = active === 'suggestions' && market.parent !== null
  const sides = hyperliquidSides(market)
  const event = formatTime(market.eventAt)
  const deadline = market.resolvesBy !== market.eventAt ? formatTime(market.resolvesBy) : null
  if (reviewing !== null) {
    return (
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        returnFocus={returnFocus}
        title={`Review the ${VENUE_NAMES[reviewing.link.venue]} link for ${label}`}
        description="Compare the rules, then say whether the markets are identical or comparable."
      >
        <ReviewBody key={reviewing.link.id} market={market} entry={reviewing} ourRules={ourRules} />
      </Sheet>
    )
  }
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      returnFocus={returnFocus}
      title={grouped ? `Link outcomes for ${market.parent?.title}` : `Link ${label} to another venue`}
      description={
        grouped
          ? 'Confirming a venue links all the outcome pairs shown for that venue.'
          : `Match the same payout and check the rules before confirming. Hyperliquid sides are ${sides.first} and ${sides.second}.`
      }
      actions={
        suggest ? (
          <SegmentedControl
            aria-label="How to find it"
            value={active}
            options={[
              { value: 'suggestions', label: 'Suggested' },
              { value: 'manual', label: 'Paste a market' },
            ]}
            onValueChange={onTool}
          />
        ) : undefined
      }
    >
      {(event || deadline) && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-fg-3">
          {(
            [
              ['Event', event],
              ['Resolves by', deadline],
            ] as const
          ).map(
            ([name, time]) =>
              time && (
                <div key={name} className="flex flex-wrap gap-x-2">
                  <dt>{name}</dt>
                  <dd className="font-mono tabular-nums text-fg-2">
                    {time.utc}
                    {time.local && <span className="text-fg-3"> ({time.local})</span>}
                  </dd>
                </div>
              ),
          )}
        </dl>
      )}
      {linksError !== null ? (
        <Callout variant="error" role="alert">
          <p>Could not load this market's venue links, so the tools can't tell what's already linked: {linksError}</p>
          <Button variant="secondary" size="sm" className="mt-2" onClick={onRetryLinks}>
            Try again
          </Button>
        </Callout>
      ) : active === 'suggestions' && market.parent !== null ? (
        <SuggestionsPanel questionId={market.parent.id} market={market} linkedVenues={linkedVenues} ourRules={ourRules} />
      ) : (
        <ManualLinkPanel key={venue} market={market} linkedVenues={linkedVenues} ourRules={ourRules} initialVenue={venue} />
      )}
    </Sheet>
  )
}

export default LinkingSheet
