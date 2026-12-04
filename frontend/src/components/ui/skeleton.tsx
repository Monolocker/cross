import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// A loading placeholder. Shape it like the content it stands in for.
// Still (no pulse) when the viewer asks for reduced motion.
function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('animate-pulse rounded-control bg-raised motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

export { Skeleton }
