import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { VENUE_NAMES } from '../features/markets/venues'
import type { OutcomeMarket } from '../types/market'
import type { ElsewhereEntry } from '../types/venue'
import { formatTime } from '../utils/format'
import CloseGapNote from './links/CloseGapNote'
import { closeGap } from './links/linking'
import { useRemoveLink } from './links/useRemoveLink'
import VenueSiteLink from './links/VenueSiteLink'
import { clockTime } from './market/clock'
import LinkTypeBadge from './market/LinkTypeBadge'
import VenueBadge from './market/VenueBadge'

interface LinkRowProps {
  entry: ElsewhereEntry
  // This market's times, for the close-date check (critique F2).
  market: OutcomeMarket
  // The button that asked, so focus can go back to it on Cancel.
  onRemove: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  canRemove: boolean
}

// One confirmed link (M5, decision 2a): what it points at and how it was
// judged, with no prices (Compare venues, above, has them).
function LinkRow({ entry, market, onRemove, canRemove }: LinkRowProps) {
  const { link, quote, error } = entry
  const name = VENUE_NAMES[link.venue]
  const quoted = clockTime(quote?.fetchedAt ?? null)
  const closes = formatTime(quote?.closesAt ?? null)
  const gap = closeGap(market, quote?.closesAt ?? null)
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <VenueBadge venue={link.venue} />
        <span className="font-medium text-fg">{name}</span>
        <LinkTypeBadge matchLevel={link.matchLevel} note={link.note} source={link.source} />
      </div>
      {quote === null ? (
        <p className="text-sm text-fg-3">{error ?? 'No quote available right now.'}</p>
      ) : (
        <>
          <p className="text-base text-fg-2">{quote.title}</p>
          <p className="text-sm text-fg-3">
            {quoted !== null && (
              <>
                Last read <span className="font-mono tabular-nums">{quoted.utc}</span>{' '}
                <span className="font-mono tabular-nums">({quoted.local})</span>
              </>
            )}
            {closes !== null && (
              <>
                {quoted !== null && ' · '}
                Closes <span className="font-mono tabular-nums">{closes.utc}</span>
                {closes.local !== null && <span className="font-mono tabular-nums"> ({closes.local})</span>}
              </>
            )}
          </p>
          {gap !== null && <CloseGapNote gap={gap} variant="line" />}
        </>
      )}
      {link.note !== '' && <p className="max-w-[72ch] text-sm text-fg-2">{link.note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {quote?.url != null && <VenueSiteLink venue={link.venue} url={quote.url} />}
        {canRemove && (
          <Button variant="ghost" size="sm" aria-label={`Remove the ${name} link`} onClick={(event) => onRemove(entry, event.currentTarget)}>
            Remove link
          </Button>
        )}
      </div>
    </li>
  )
}

interface ElsewhereSectionProps {
  market: OutcomeMarket
  entries: ElsewhereEntry[]
  loading: boolean
  // The links request failed: the list can't say what's linked.
  error: string | null
  onRetry: () => void
}

// A settled market's venue links (M5; since the M5 extension, open
// markets show their links as rows in Venues): what each link pointed at
// and how it was judged, with Remove. A settled market can't gain links.
function ElsewhereSection({ market, entries, loading, error, onRetry }: ElsewhereSectionProps) {
  const removal = useRemoveLink(market)

  if (loading) {
    return <p className="text-sm text-fg-3">Loading venue links…</p>
  }
  if (error !== null && entries.length === 0) {
    // Not "none": a failed request says nothing about what's linked.
    return (
      <Callout variant="error" role="alert">
        <p>Could not load the venue links: {error}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          Try again
        </Button>
      </Callout>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {removal.status}
      {entries.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line-soft">
          {entries.map((entry) => (
            <LinkRow key={entry.link.id} entry={entry} market={market} canRemove onRemove={removal.request} />
          ))}
        </ul>
      ) : (
        <p className="text-base text-fg-3">This market has settled and was never linked to another venue.</p>
      )}
      {removal.dialog}
    </div>
  )
}

export default ElsewhereSection
