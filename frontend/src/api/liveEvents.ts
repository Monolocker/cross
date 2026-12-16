import { useQuery } from '@tanstack/react-query'

const BATCH_SIZE = 50
const POLL_MS = 15_000
const DAY_MS = 86_400_000
const STOPPED = /final|postponed|cancel|suspend|delay|abandon|^ft$|^ended$|^pre$/i

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// Gamma's list endpoint includes the parent event. The individual market
// endpoint and its trading status alone cannot tell us a game is underway.
export function liveEventIds(payload: unknown[], now: number): Set<string> {
  const ids = new Set<string>()
  for (const market of payload) {
    if (!record(market) || typeof market.id !== 'string' || market.active !== true || market.closed !== false) continue
    if (!Array.isArray(market.events) || market.events.length !== 1) continue
    const event: unknown = market.events[0]
    if (!record(event) || event.live !== true || event.ended !== false || event.closed !== false || event.finishedTimestamp)
      continue
    if (event.active !== true || typeof event.startTime !== 'string' || typeof event.updatedAt !== 'string') continue
    if ([event.period, event.gameStatus].some((value) => typeof value === 'string' && STOPPED.test(value))) continue
    const start = Date.parse(event.startTime)
    const update = Date.parse(event.updatedAt)
    // An abandoned game can retain a live flag even as its metadata refreshes.
    if (start <= now && now - start < DAY_MS && update >= start && update <= now && now - update < 60_000) {
      ids.add(market.id)
    }
  }
  return ids
}

async function fetchEvents(ids: string[], signal: AbortSignal) {
  const markets: unknown[] = []
  for (let offset = 0; offset < ids.length; offset += BATCH_SIZE) {
    const url = new URL('https://gamma-api.polymarket.com/markets')
    url.searchParams.set('limit', String(BATCH_SIZE))
    for (const id of ids.slice(offset, offset + BATCH_SIZE)) url.searchParams.append('id', id)
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    })
    if (!response.ok) throw new Error('Live status unavailable')
    const batch: unknown = await response.json()
    if (!Array.isArray(batch)) throw new Error('Invalid event status response')
    markets.push(...batch)
  }
  return markets
}

export function useLiveEvents(ids: string[]) {
  return useQuery({
    queryKey: ['live-events', ids],
    queryFn: ({ signal }) => fetchEvents(ids, signal),
    enabled: ids.length > 0,
    refetchInterval: POLL_MS,
    retry: false,
  })
}
