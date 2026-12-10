import type { OrderBook } from '../types/book'
import type { CandleRange, PriceHistory } from '../types/candle'
import type { SparklineRange, Sparklines } from '../types/sparkline'
import type { DeployerStats } from '../types/deployer'
import type { Feed } from '../types/feed'
import type { Leaderboard, LeaderboardWindow } from '../types/leaderboard'
import type { TestnetOutcomeRow } from '../types/testnet'
import type { TraderDashboard } from '../types/trader'
import type { ExecutionEstimate } from '../types/execution'
import type {
  OutcomeMarket,
  OutcomeMarketDetail,
} from '../types/market'
import type { 
  ElsewhereEntry,
  LinkGroupCreate,
  LinkReview,
  Suggestion,
  VenueLink,
  Venue, 
  VenueOutcome,
  VenueQuote,
} from '../types/venue'

const API_BASE_URL = 'http://127.0.0.1:8000'

// An HTTP error from our backend that keeps its status code, so callers
// can tell "this doesn't exist" (404) from "try again later" (502)
// (Milestone 19.3). It extends Error, so existing code that only reads
// `.message` keeps working unchanged.
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function requestJson<T>(
  path: string,
  label: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal })

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch ${label}: ${response.status} ${response.statusText}`,
      response.status,
    )
  }

  return (await response.json()) as T
}

// Writes (Milestone 22.3b): POST and DELETE with a JSON body. Errors
// carry the backend's own explanation ("detail"), e.g. why a link was
// refused, so the form can show it instead of a bare status code.
async function sendJson<T>(
  path: string,
  label: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
): Promise<T | null> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const data: unknown = await response.json()
      if (typeof data === 'object' && data !== null && 'detail' in data) {
        detail = String((data as { detail: unknown }).detail)
      }
    } catch {
      // No JSON body: keep the status text.
    }
    throw new ApiError(`Could not ${label}: ${detail}`, response.status)
  }

  // 204 No Content has no body to parse.
  return response.status === 204 ? null : ((await response.json()) as T)
}

export async function fetchSuggestions(
  questionId: string,
  signal?: AbortSignal,
): Promise<Suggestion[]> {
  return requestJson<Suggestion[]>(
    `/questions/${encodeURIComponent(questionId)}/suggestions`,
    `suggestions for question ${questionId}`,
    signal,
  )
}

// The other venue's market(s) for a pasted link, id, ticker or words
// (Milestone 22.5, manual linking).
export async function fetchVenueLookup(
  venue: Venue,
  reference: string,
  signal?: AbortSignal,
): Promise<VenueQuote[]> {
  return requestJson<VenueQuote[]>(
    `/venues/${venue}/lookup?ref=${encodeURIComponent(reference)}`,
    `${venue} market lookup`,
    signal,
  )
}

export async function createLinks(group: LinkGroupCreate): Promise<VenueLink[]> {
  return (await sendJson<VenueLink[]>('/links', 'confirm the links', 'POST', group)) ?? []
}

// A person reviewed a link, usually an automatic one (M5 extension).
export async function reviewLink({ linkId, review }: { linkId: number; review: LinkReview }): Promise<VenueLink | null> {
  return sendJson<VenueLink>(`/links/${linkId}`, 'save the review', 'PATCH', review)
}

// Participants only the linked venue events list (M5 extension, 5a).
export async function fetchVenueOutcomes(questionId: string, signal?: AbortSignal): Promise<VenueOutcome[]> {
  return requestJson<VenueOutcome[]>(
    `/questions/${encodeURIComponent(questionId)}/venue-outcomes`,
    `other venues' participants for question ${questionId}`,
    signal,
  )
}

export async function deleteLink(linkId: number): Promise<void> {
  await sendJson<null>(`/links/${linkId}`, 'remove the link', 'DELETE')
}

export async function fetchMarkets(
  signal?: AbortSignal,
): Promise<OutcomeMarket[]> {
  return requestJson<OutcomeMarket[]>('/markets', 'markets', signal)
}

export async function fetchMarketDetail(
  marketId: string,
  signal?: AbortSignal,
): Promise<OutcomeMarketDetail> {
  return requestJson<OutcomeMarketDetail>(
    `/markets/${encodeURIComponent(marketId)}`,
    `market ${marketId}`,
    signal,
  )
}

// side 1 prices buying the second side ("No"); side 0 (the default)
// sends no parameter, so the request is the one it always was (M3b).
export async function fetchExecution(
  marketId: string,
  size: number,
  signal?: AbortSignal,
  side: 0 | 1 = 0,
): Promise<ExecutionEstimate> {
  return requestJson<ExecutionEstimate>(
    `/markets/${encodeURIComponent(marketId)}/execution?size=${size}${side === 1 ? '&side=1' : ''}`,
    `execution costs for market ${marketId}`,
    signal,
  )
}

export async function fetchElsewhere(
  marketId: string,
  signal?: AbortSignal,
): Promise<ElsewhereEntry[]> {
  return requestJson<ElsewhereEntry[]>(
    `/markets/${encodeURIComponent(marketId)}/elsewhere`,
    `other venues for market ${marketId}`,
    signal,
  )
}

export async function fetchDeployers(
  signal?: AbortSignal,
): Promise<DeployerStats[]> {
  return requestJson<DeployerStats[]>('/deployers', 'deployers', signal)
}

// Testnet outcomes, titled by the backend (Milestone 27.7b).
export async function fetchTestnetOutcomes(signal?: AbortSignal): Promise<TestnetOutcomeRow[]> {
  return requestJson<TestnetOutcomeRow[]>('/testnet/outcomes', 'testnet outcomes', signal)
}


// Unified feed (Milestone 24.3).
export async function fetchFeed(signal?: AbortSignal): Promise<Feed> {
  return requestJson<Feed>('/feed', 'feed', signal)
}

// Trader leaderboard (Milestone 23.4).
export async function fetchLeaderboard(
  timeWindow: LeaderboardWindow,
  limit: number,
  signal?: AbortSignal,
): Promise<Leaderboard> {
  return requestJson<Leaderboard>(
    `/leaderboard?window=${timeWindow}&limit=${limit}`,
    'leaderboard',
    signal,
  )
}

// One trader's dashboard (Milestone 26.2): window figures from stored
// fills, positions and orders live from Hyperliquid.
export async function fetchTraderDashboard(
  address: string,
  timeWindow: LeaderboardWindow,
  signal?: AbortSignal,
): Promise<TraderDashboard> {
  return requestJson<TraderDashboard>(
    `/traders/${address}?window=${timeWindow}`,
    'trader dashboard',
    signal,
  )
}

export async function fetchPriceHistory(
  marketId: string,
  range: CandleRange,
  signal?: AbortSignal,
): Promise<PriceHistory> {
  return requestJson<PriceHistory>(
    `/markets/${encodeURIComponent(marketId)}/candles?range=${range}`,
    `price history for market ${marketId}`,
    signal,
  )
}

// Every live market's 7-day trend in one request (M2b).
export async function fetchSparklines(
  range: SparklineRange,
  signal?: AbortSignal,
): Promise<Sparklines> {
  return requestJson<Sparklines>(`/sparklines?range=${range}`, 'sparklines', signal)
}

export async function fetchOrderBook(
  marketId: string,
  sideIndex: number,
): Promise<OrderBook> {
  return requestJson<OrderBook>(
    `/markets/${encodeURIComponent(marketId)}/book?side=${sideIndex}`,
    `order book for market ${marketId}`,
  )
}