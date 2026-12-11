import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Panel } from './panel'

// Headline numbers in one Panel split by hairlines (M6 Portfolio, shared
// in M7): four across from 1024px, two by two below. Children are Stats;
// each gets the surface fill so the 1px gaps read as hairlines.
function StatStrip({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <Panel
      aria-label={label}
      className={cn(
        'grid grid-cols-2 gap-px overflow-clip bg-line lg:grid-cols-4',
        '[&>[data-slot=stat]]:bg-surface [&>[data-slot=stat]]:px-4 [&>[data-slot=stat]]:py-3',
        className,
      )}
    >
      {children}
    </Panel>
  )
}

export { StatStrip }
