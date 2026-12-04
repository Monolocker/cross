import type { MouseEvent } from 'react'

// Whole-surface clicks (M2c): the featured panel and the market cards
// open their market from a click anywhere on them, except on their own
// controls (buttons, links, the pager, the range switch), which do their
// own thing. Keyboard users get the title button instead, so a whole
// panel never reads as one giant link.
const CONTROLS = 'button, a, input, select, textarea, [role="radio"], [role="radiogroup"], [role="group"]'

export function isSurfaceClick(event: MouseEvent<HTMLElement>): boolean {
  if (event.defaultPrevented) return false
  const target = event.target
  if (!(target instanceof Element)) return false
  const control = target.closest(CONTROLS)
  // A control outside this surface (the surface itself inside a group)
  // doesn't count.
  return control === null || !event.currentTarget.contains(control)
}
