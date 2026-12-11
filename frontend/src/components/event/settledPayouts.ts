import type { Settlement } from '../../types/market'

// What each side paid per $1 contract once a market settled (Event
// critique V-F13: a settled page quoted a stale "Best Yes" ask instead).
// A winning side pays $1 and the others $0; with no winner, the first
// side pays the settle fraction and the second the rest. null when the
// settlement doesn't say.
export function settledPayouts(settlement: Settlement, sideCount: number): (number | null)[] {
  return Array.from({ length: sideCount }, (_, index) => {
    if (settlement.winningSideIndex !== null) return index === settlement.winningSideIndex ? 1 : 0
    const fraction = settlement.settleFraction
    if (fraction === null || sideCount !== 2) return null
    return index === 0 ? fraction : 1 - fraction
  })
}
