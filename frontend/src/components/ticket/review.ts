import type { OrderAction } from '../../features/trading/actions'
import type { StoredAgent } from '../../features/trading/agentStore'
import type { BookTop } from '../../features/trading/ticket'

export const MAX_FETCH_AGE = 15_000
type BookRead = { data?: BookTop | null; dataUpdatedAt: number; isFetchedAfterMount: boolean; isError: boolean; failureCount: number }

export function bookBlock(book: BookRead, now: number) {
  if (book.isError || book.failureCount > 0) return 'Book refresh failed'
  // A reselected query can return cached data before its first refresh.
  if (!book.isFetchedAfterMount || !book.data || !book.dataUpdatedAt) return 'Waiting for a Testnet book'
  if (now - book.dataUpdatedAt > MAX_FETCH_AGE) return 'Last book fetch was over 15 seconds ago'
  return null
}

type Approval = Pick<StoredAgent, 'address' | 'validUntil'>
export interface Reviewed extends Approval {
  action: OrderAction
}

export function reviewMatches(review: Reviewed, action: OrderAction | null, approval: Approval | null, blocked: boolean) {
  return (
    !blocked &&
    approval?.address === review.address &&
    approval.validUntil === review.validUntil &&
    action !== null &&
    JSON.stringify(review.action) === JSON.stringify(action)
  )
}

export type FieldName = 'price' | 'size' | 'slippage'

// The validator returns messages rather than field IDs. Keep unknown and
// cross-field issues visible at form level. Never infer validity from copy.
export function validationMessages(errors: string[], touched: Partial<Record<FieldName, boolean>>) {
  const fields: Partial<Record<FieldName, string>> = {}
  const form: string[] = []
  for (const error of errors) {
    const field = /^(Enter a price|Price |A (buy|sell) can be priced)/.test(error)
      ? 'price'
      : /^(Enter a slippage|Slippage )/.test(error)
        ? 'slippage'
        : /^(Enter a size|Size )/.test(error)
          ? 'size'
          : null
    if (!field) form.push(error)
    else if (touched[field]) fields[field] = error
  }
  return { fields, form }
}
