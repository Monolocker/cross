import { entryMembers, type ListEntry } from '../../features/markets/grouping'

export interface CardWatch {
  // The card's outcomes on the watchlist, in the card's order.
  watched: { id: string; name: string }[]
  // What a press does: the outcomes to stop watching (every watched one),
  // or the lead to start watching when none is.
  toggle: string[]
  // Who the star is about, for its label and tooltip.
  names: string
}

// The Watch star on a Discover card (M3d decision 2a, critique D-F3).
// The watchlist holds outcomes, and a card can list several: the star is
// filled when any of them is watched, so it no longer empties when the
// favourite changes. Pressing it stops watching those, or starts watching
// the lead outcome when none is. Pure, tested in watchState.test.ts.
export function cardWatch(entry: ListEntry, lead: { marketId: string; label: string }, watchedIds: ReadonlySet<string>): CardWatch {
  const watched = entryMembers(entry)
    .filter((market) => watchedIds.has(market.id))
    .map((market) => ({ id: market.id, name: market.parent?.outcomeLabel ?? market.question }))
  if (watched.length > 0) {
    return { watched, toggle: watched.map((one) => one.id), names: watched.map((one) => one.name).join(', ') }
  }
  return { watched, toggle: [lead.marketId], names: entry.kind === 'question' ? lead.label : '' }
}
