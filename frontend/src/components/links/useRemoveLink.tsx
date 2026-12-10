import { useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog } from '@/components/ui/alert-dialog'
import { Callout } from '@/components/ui/callout'
import { cn } from '@/lib/utils'
import { useDeleteLink } from '../../api/queries'
import { VENUE_NAMES } from '../../features/markets/venues'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { outcomeLabel } from '../event/outcomes'

interface RemoveLink {
  // Ask to remove a link; `trigger` gets focus back on Cancel.
  request: (entry: ElsewhereEntry, trigger: HTMLElement) => void
  // The confirmation, rendered once wherever the caller likes.
  dialog: ReactNode
  // The line that says what the last removal took away. Always rendered
  // (empty until then), so it's announced, and focused after a removal.
  status: ReactNode
}

// Removing a link (M5, decision 4a), shared by the Venues rows and the
// settled list: a styled confirmation naming exactly what goes, then a
// status line. An automatic link is also remembered as rejected, so the
// auto-linker never makes it again (M5 extension, decision 3a).
export function useRemoveLink(market: OutcomeMarket): RemoveLink {
  const [removing, setRemoving] = useState<ElsewhereEntry | null>(null)
  const [removed, setRemoved] = useState<string | null>(null)
  const remove = useDeleteLink()
  const trigger = useRef<HTMLElement | null>(null)
  const justRemoved = useRef(false)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const isOpen = market.status === 'open'
  const label = outcomeLabel(market)
  const name = removing !== null ? VENUE_NAMES[removing.link.venue] : ''
  const auto = removing?.link.source === 'auto'

  const status = (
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
  )

  const dialog = (
    <ConfirmDialog
      open={removing !== null}
      onOpenChange={(open) => {
        if (!open) setRemoving(null)
      }}
      title={`Remove the ${name} link for ${label}?`}
      confirmLabel="Remove link"
      pendingLabel="Removing…"
      pending={remove.isPending}
      onConfirm={() => {
        if (removing === null) return
        const target = removing
        const venue = VENUE_NAMES[target.link.venue]
        remove.mutate(target.link.id, {
          onSuccess: () => {
            justRemoved.current = true
            setRemoved(`${venue} link removed. Venues no longer compares ${venue} for ${label}.`)
            setRemoving(null)
          },
        })
      }}
      onCloseAutoFocus={(event) => {
        // Removed: the row's button is gone, so focus the line saying what
        // happened. Cancelled: back to the button that asked.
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
            {name} market: <span className="text-fg">{removing.quote?.title ?? removing.link.externalId}</span>
          </p>
          <p className="mt-2 text-fg-3">
            Venues stops comparing {name} for this outcome.{' '}
            {auto
              ? "It was matched automatically: it won't be matched again, but you can still link it by hand."
              : isOpen
                ? "To link it again you'll compare the rules and confirm from scratch."
                : 'This market has settled, so it cannot be linked again.'}
          </p>
        </>
      )}
    </ConfirmDialog>
  )

  return {
    request: (entry, button) => {
      remove.reset()
      trigger.current = button
      setRemoving(entry)
    },
    dialog,
    status,
  }
}
