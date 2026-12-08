import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VENUE_FULL, type QuoteVenue } from '../../features/markets/crossVenue'
import { safeVenueUrl } from './linking'

interface VenueSiteLinkProps {
  venue: QuoteVenue
  url: string
  // Compare venues' cheapest row gets the primary button, whichever
  // venue it is (M5, decision 3b: no nudge toward one venue).
  variant?: 'primary' | 'secondary' | 'link'
  // In a table row that already names the venue, the visible label is
  // just "Open"; the accessible name still says where it goes.
  compact?: boolean
  className?: string
}

// "Open on Kalshi" (M5, decision 3b): the market's page on the venue's
// own site, in a new tab. The icon and the name say it leaves Cross.
function VenueSiteLink({ venue, url, variant = 'secondary', compact = false, className }: VenueSiteLinkProps) {
  const href = safeVenueUrl(url)
  if (href === null) return null
  return (
    <Button asChild variant={variant} size="sm" className={className}>
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open on ${VENUE_FULL[venue]} (new tab)`}>
        {compact ? 'Open' : `Open on ${VENUE_FULL[venue]}`}
        <ExternalLink aria-hidden="true" />
      </a>
    </Button>
  )
}

export default VenueSiteLink
