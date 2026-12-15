import type { ExecutionVenue } from '../../types/execution'
import { typedContracts } from '../event/ticketEstimate'

export interface EventReference {
  marketId: string
  question: string
  side: 0 | 1
  sideLabel: string
  sizeText: string
  inspected: ExecutionVenue
}

export function reusableSize(reference?: EventReference) {
  const value = reference && typedContracts(reference.sizeText)
  return value && Number.isInteger(value) ? String(value) : null
}
