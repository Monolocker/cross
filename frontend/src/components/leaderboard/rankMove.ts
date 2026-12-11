// Rank movement on the Leaderboard (M7, owner's request): where a trader
// ranks now against where they ranked in the same window 24 hours
// earlier (the backend's previousRank).
//   up / down  moved that many places (`places` is always positive)
//   same       no change
//   new        not ranked 24 hours earlier
//   unknown    the response has no movement data (fixtures before M7)
export type RankMove =
  | { kind: 'up' | 'down'; places: number; previous: number }
  | { kind: 'same'; previous: number }
  | { kind: 'new' }
  | { kind: 'unknown' }

export function rankMove(rank: number, previousRank: number | null | undefined, hasMovement: boolean): RankMove {
  if (!hasMovement || previousRank === undefined) return { kind: 'unknown' }
  if (previousRank === null) return { kind: 'new' }
  if (previousRank === rank) return { kind: 'same', previous: previousRank }
  return previousRank > rank
    ? { kind: 'up', places: previousRank - rank, previous: previousRank }
    : { kind: 'down', places: rank - previousRank, previous: previousRank }
}

// What a screen reader hears, and the tooltip: "Up 3 places (rank 7 then)".
export function rankMoveText(move: RankMove): string {
  switch (move.kind) {
    case 'up':
    case 'down':
      return `${move.kind === 'up' ? 'Up' : 'Down'} ${move.places} ${move.places === 1 ? 'place' : 'places'} (rank ${move.previous} then)`
    case 'same':
      return `No change (rank ${move.previous} then)`
    case 'new':
      return 'Not ranked 24 hours earlier'
    case 'unknown':
      return ''
  }
}
