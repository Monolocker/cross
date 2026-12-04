// Discover polls the market list every 30 s (api/queries.ts). When the
// last good list is older than two polls, at least one refresh has
// failed, and the prices on screen should say how old they are.
export const STALE_AFTER_MS = 60_000

// updatedAt: when the list last arrived (ms since epoch); 0 = never.
export function isStale(updatedAt: number, now: number): boolean {
  return updatedAt > 0 && now - updatedAt > STALE_AFTER_MS
}

// "23:49:23 UTC": the clock time of an update, UTC (the app's rule:
// UTC first, local second).
export function utcClock(ms: number): string {
  return `${new Date(ms).toISOString().slice(11, 19)} UTC`
}
