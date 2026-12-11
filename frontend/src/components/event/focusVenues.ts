import type { MouseEvent } from 'react'

// The Venues panel's heading, the target of the ticket's "See Venues"
// (V-F11). Like focusTicket: focus moves there without a URL fragment.
export const VENUES_HEADING_ID = 'compare-heading'

export function focusVenues(event?: MouseEvent<HTMLAnchorElement>): void {
  event?.preventDefault()
  const heading = document.getElementById(VENUES_HEADING_ID)
  if (heading === null) return
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ block: 'start' })
}
