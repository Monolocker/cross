import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Sheet } from '@/components/ui/sheet'
import type { OutcomeMarket } from '../../types/market'
import type { Venue } from '../../types/venue'
import ManualLinkPanel from '../ManualLinkPanel'
import SuggestionsPanel from '../SuggestionsPanel'
import { outcomeLabel } from '../event/outcomes'
import { canSuggest, type LinkTool } from './linking'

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
}

// The linking tools in a sheet over the Event page (M5, decision 1a):
// room for both venues' rules side by side. Opened from Venue links and
// from Compare venues' "Link a venue". Suggestions exist only for
// football matches, so the switch shows only there.
function LinkingSheet({ open, onOpenChange, tool, onTool, market, linkedVenues, linksError, onRetryLinks, ourRules }: LinkingSheetProps) {
  const suggest = canSuggest(market)
  const active: LinkTool = suggest ? tool : 'manual'
  const label = outcomeLabel(market)
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Link ${label} to another venue`}
      description="Find the same market on Polymarket or Kalshi, compare the rules, then confirm. Compare venues ranks every linked venue."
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
        <ManualLinkPanel market={market} linkedVenues={linkedVenues} ourRules={ourRules} />
      )}
    </Sheet>
  )
}

export default LinkingSheet
