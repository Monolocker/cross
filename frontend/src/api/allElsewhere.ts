import { useQuery } from '@tanstack/react-query'
import type { ElsewhereEntry } from '../types/venue'
import { requestJson } from './markets'

// Every confirmed link with its live quote, in one request (redesign).
// Discover's "Yes ask by venue" and "Gap" columns need them for every
// row; one /markets/{id}/elsewhere call per row would be ~240 requests.
export async function fetchAllElsewhere(signal?: AbortSignal): Promise<ElsewhereEntry[]> {
  return requestJson<ElsewhereEntry[]>('/elsewhere', 'linked markets', signal)
}

// Same cadence as the backend's 30 s quote cache: polling faster would
// only return copies. The key sits under ['markets', 'elsewhere'], so
// creating or removing a link (which invalidates that prefix in
// queries.ts) refreshes Discover as well.
const ALL_ELSEWHERE_MS = 30_000

export function useAllElsewhere() {
  return useQuery({
    queryKey: ['markets', 'elsewhere', 'all'] as const,
    queryFn: ({ signal }) => fetchAllElsewhere(signal),
    staleTime: ALL_ELSEWHERE_MS,
    refetchInterval: ALL_ELSEWHERE_MS,
  })
}