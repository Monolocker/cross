import { useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { cn } from '@/lib/utils'
import { useDeleteLink } from '../api/queries'
import { VENUE_NAMES } from '../features/markets/venues'
import type { OutcomeMarket } from '../types/market'
import type { ElsewhereEntry } from '../types/venue'
import { formatTime } from '../utils/format'
import { outcomeLabel } from './event/outcomes'
import CloseGapNote from './links/CloseGapNote'
import { canSuggest, closeGap, type LinkTool } from './links/linking'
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
        <LinkTypeBadge matchLevel={link.matchLevel} note={link.note} />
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
  onOpenTool: (tool: LinkTool) => void
}

// "Venue links" (M5): the confirmed links to the same event on other
// venues, how to add one (the linking sheet) and how to remove one (a
// confirmation naming exactly what goes).
function ElsewhereSection({ market, entries, loading, error, onRetry, onOpenTool }: ElsewhereSectionProps) {
  const [removing, setRemoving] = useState<ElsewhereEntry | null>(null)
  // What the last removal took away, said in a status line.
  const [removed, setRemoved] = useState<string | null>(null)
  const remove = useDeleteLink()
  const trigger = useRef<HTMLElement | null>(null)
  const justRemoved = useRef(false)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const isOpen = market.status === 'open'
  const label = outcomeLabel(market)

  if (loading) {
    return <p className="text-sm text-fg-3">Loading venue links…</p>
  }
  if (error !== null && entries.length === 0) {
    // Not "none yet": a failed request says nothing about what's linked,
    // so no tools either (they couldn't tell what's already linked).
    return (
      <Callout variant="error" role="alert">
        <p>Could not load the venue links: {error}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          Try again
        </Button>
      </Callout>
    )
  }
  // A settled market cannot gain links.
  if (!isOpen && entries.length === 0) {
    return <p className="text-sm text-fg-3">This market has settled and was never linked to another venue.</p>
  }

  const removingName = removing !== null ? VENUE_NAMES[removing.link.venue] : ''

  return (
    <div className="flex flex-col gap-3">
      {/* Always rendered, so a removal is announced when it fills. */}
      <p
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className={cn(
          'text-sm text-fg-2 outline-none empty:hidden',
          'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
        )}
      >
        {removed}
      </p>
      {entries.length > 0 ? (
        <ul className={cn('flex flex-col divide-y divide-line-soft')}>
          {entries.map((entry) => (
            <LinkRow
              key={entry.link.id}
              entry={entry}
              market={market}
              canRemove
              onRemove={(target, button) => {
                remove.reset()
                trigger.current = button
                setRemoving(target)
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="text-base text-fg-3">
          Not linked to Polymarket or Kalshi yet. Link the same market there and Compare venues ranks what it costs on each.
        </p>
      )}

      {isOpen && (
        <div className="flex flex-wrap gap-2">
          {canSuggest(market) && (
            <Button variant="secondary" size="sm" onClick={() => onOpenTool('suggestions')}>
              Find on other venues
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => onOpenTool('manual')}>
            Paste a market
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        title={`Remove the ${removingName} link for ${label}?`}
        confirmLabel="Remove link"
        pendingLabel="Removing…"
        pending={remove.isPending}
        onConfirm={() => {
          if (removing === null) return
          const target = removing
          remove.mutate(target.link.id, {
            onSuccess: () => {
              justRemoved.current = true
              setRemoved(`${VENUE_NAMES[target.link.venue]} link removed. Compare venues no longer ranks ${VENUE_NAMES[target.link.venue]} for ${label}.`)
              setRemoving(null)
            },
          })
        }}
        onCloseAutoFocus={(event) => {
          // Removed: the row's button is gone, so focus the line saying
          // what happened. Cancelled: back to the button that asked.
          event.preventDefault()
          if (justRemoved.current) {
            justRemoved.current = false
            statusRef.current?.focus()
          } else if (trigger.current?.isConnected === true) {
            trigger.current.focus()
          }
          trigger.current = null
        }}
        error={
          remove.isError ? (
            <Callout variant="error" role="alert">
              Could not remove it: {remove.error.message}
            </Callout>
          ) : undefined
        }
      >
        {removing !== null && (
          <>
            <p>
              {removingName} market: <span className="text-fg">{removing.quote?.title ?? removing.link.externalId}</span>
            </p>
            <p className="mt-2 text-fg-3">
              Compare venues stops ranking {removingName} for this outcome.{' '}
              {isOpen
                ? "To link it again you'll compare the rules and confirm from scratch."
                : 'This market has settled, so it cannot be linked again.'}
            </p>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}

export default ElsewhereSection
