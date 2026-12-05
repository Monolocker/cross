import type { VenueCost } from '../../types/execution'

// The backend's row error for a venue that cannot price the No side
// (NO_SIDE_UNAVAILABLE in backend/app/main.py): a Polymarket link that
// is comparable to a market whose outcomes are not literally Yes/No. It
// sends no error code, so the text is matched exactly.
export const NO_SIDE_UNAVAILABLE = 'No-side estimates not available for this venue yet'

// A row the venue simply does not offer (shown muted), as opposed to a
// request that failed (shown as an error).
export function isUnavailableRow(cost: VenueCost): boolean {
  return cost.error === NO_SIDE_UNAVAILABLE
}
