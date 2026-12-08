import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StatProps {
  label: ReactNode
  // The number, already formatted ("17.9¢"). Mono, tabular.
  value: ReactNode
  // What the number is, in words ("ask on Hyperliquid").
  note?: ReactNode
  // Beside the value, e.g. a 24h change.
  extra?: ReactNode
  // lg: Title size (the default). md: Heading size, for the Event page's
  // stat strip (Compare venues' verdict is that page's headline) and dense
  // panels such as the order book.
  size?: 'lg' | 'md'
  // The value is shown but not usable (an unreliable book): fainter ink.
  muted?: boolean
  className?: string
}

// One labelled number (DESIGN.md, Typography: the headline price on an
// Event page is Title size). Lay several side by side in a grid split by
// hairlines; a Stat draws no border of its own.
function Stat({ label, value, note, extra, size = 'lg', muted = false, className }: StatProps) {
  return (
    <div data-slot="stat" className={cn('flex min-w-0 flex-col gap-1', className)}>
      <div className="text-xs font-medium tracking-[0.04em] text-fg-3">{label}</div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          className={cn(
            'font-mono font-semibold tabular-nums',
            size === 'lg' ? 'text-xl' : 'text-lg',
            muted ? 'text-fg-3' : 'text-fg',
          )}
        >
          {value}
        </span>
        {extra}
      </div>
      {note !== undefined && <div className="text-sm text-fg-3">{note}</div>}
    </div>
  )
}

export { Stat }
