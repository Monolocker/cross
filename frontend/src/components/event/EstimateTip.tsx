import type { ReactNode } from 'react'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { ComparisonRow } from '../market/venueEstimate'
import { spreadDetail } from './ticketEstimate'

export function EstimateTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip content={children} className="max-w-[min(24rem,calc(100vw-2rem))] leading-relaxed wrap-anywhere">
      <span
        tabIndex={0}
        role="group"
        aria-label={label}
        className={cn(
          'cursor-help rounded-control text-sm text-fg-3 underline decoration-dashed decoration-fg-4 underline-offset-4',
          'hover:text-fg focus-visible:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        )}
      >
        {label}
      </span>
    </Tooltip>
  )
}

export function BookTip({ row }: { row: ComparisonRow }) {
  if (row.unreliable) {
    return (
      <EstimateTip label="Unreliable book">
        {row.quality === 'unreliable'
          ? 'The execution book is one-sided or the spread is unusually wide.'
          : 'The last Hyperliquid book check had no reliable price.'}{' '}
        Available fills are indicative and excluded from venue rankings.
      </EstimateTip>
    )
  }
  if (row.quality !== 'wide' || !row.cost) return null
  return <EstimateTip label="Wide spread">{spreadDetail(row.cost)}</EstimateTip>
}
