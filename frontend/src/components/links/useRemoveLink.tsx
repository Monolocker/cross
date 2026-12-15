import { Check } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog } from '@/components/ui/alert-dialog'
import { Callout } from '@/components/ui/callout'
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
  // Keep the live region mounted next to the venue heading.
  status: ReactNode
}

// Removing a link (M5, decision 4a), shared by the Venues rows and the
// settled list: a styled confirmation naming exactly what goes, then a
// status line. An automatic link is also remembered as rejected, so the
// auto-linker never makes it again (M5 extension, decision 3a).
export function useRemoveLink(market: OutcomeMarket, headingId: string): RemoveLink {
  const [removing, setRemoving] = useState<ElsewhereEntry | null>(null)
  const [removed, setRemoved] = useState<ElsewhereEntry | null>(null)
  const remove = useDeleteLink()
  const trigger = useRef<HTMLElement | null>(null)
  const justRemoved = useRef(false)
  const isOpen = market.status === 'open'
  const label = outcomeLabel(market)
  const name = removing !== null ? VENUE_NAMES[removing.link.venue] : ''
  const auto = removing?.link.source === 'auto'

  // Focus stays on the permanent heading when the receipt clears.
  useEffect(() => {
    if (!removed) return
    const timeout = window.setTimeout(() => setRemoved(null), 6000)
    return () => window.clearTimeout(timeout)
  }, [removed])

  const status = (
    <span role="status" aria-atomic="true" className="inline-flex items-center gap-1.5 pl-2 text-sm text-fg-2 empty:sr-only">
      {removed && removed.link.marketId === market.id && (
        <>
          <Check aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
          {VENUE_NAMES[removed.link.venue]} link removed
          <span className="sr-only"> for {label}</span>
        </>
      )}
    </span>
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
        remove.mutate(target.link.id, {
          onSuccess: () => {
            justRemoved.current = true
            setRemoved(target)
            setRemoving(null)
          },
        })
      }}
      onCloseAutoFocus={(event) => {
        // On removal the row's button disappears. Cancel keeps it.
        event.preventDefault()
        if (justRemoved.current) {
          justRemoved.current = false
          document.getElementById(headingId)?.focus()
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
      setRemoved(null)
      remove.reset()
      trigger.current = button
      setRemoving(entry)
    },
    dialog,
    status,
  }
}
