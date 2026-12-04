import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// A keyboard key hint, e.g. the "/" that focuses search.
function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-control border border-line-strong px-1 font-mono text-xs text-fg-3',
        className,
      )}
      {...props}
    />
  )
}

export { Kbd }
