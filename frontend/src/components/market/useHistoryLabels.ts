import { queryOptions, useQueries } from '@tanstack/react-query'
import { requestJson } from '../../api/markets'
import type { TestnetOutcomeRow } from '../../types/testnet'
import { readableTitle } from './historyLabels'

// Leave browser connections available for account and order updates even
// when a long history contains many distinct expired markets.
const lanes = [Promise.resolve(), Promise.resolve(), Promise.resolve()]

function lookup(network: 'mainnet' | 'testnet', id: string, signal: AbortSignal) {
  const next = lanes.shift()!.then(async () => {
    signal.throwIfAborted()
    const row = await requestJson<TestnetOutcomeRow | null>(`/outcome-labels/${network}/${id}`, 'market title', signal)
    return row?.id === id && readableTitle(row.title) && row.sides.length === 2 ? row : null
  })
  lanes.push(next.then(() => undefined, () => undefined))
  return next
}

export function useHistoryLabels(network: 'mainnet' | 'testnet', missing: string[]) {
  const ids = [...new Set(missing)].filter((id) => /^\d+$/.test(id))
  const results = useQueries({
    queries: ids.map((id) => queryOptions({
      queryKey: ['backend', 'outcome-label', network, id],
      queryFn: ({ signal }) => lookup(network, id, signal),
      staleTime: (query) => query.state.data ? Infinity : 60_000,
      gcTime: 30 * 60_000,
      retry: false,
    })),
  })
  const labels = new Map<string, TestnetOutcomeRow>()
  for (const { data } of results) {
    if (data) labels.set(data.id, data)
  }
  return labels
}
