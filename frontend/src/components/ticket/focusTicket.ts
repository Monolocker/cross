import type { MouseEvent } from 'react'

// The Event page's ticket (M4, critique E-F28): the "Skip to ticket" link
// and Compare venues' "Ticket" action move focus into it, without adding
// a fragment to the URL (the app's own routing owns the URL, as with
// "Skip to content").
export const TICKET_ID = 'trade-panel'

export function focusTicket(event?: MouseEvent<HTMLAnchorElement>): void {
  event?.preventDefault()
  const ticket = document.getElementById(TICKET_ID)
  if (ticket === null) return
  ticket.focus({ preventScroll: true })
  ticket.scrollIntoView({ block: 'nearest' })
}
