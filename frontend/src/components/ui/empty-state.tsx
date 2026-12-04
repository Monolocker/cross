import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title: string
  // What happened, and what to do next.
  children?: ReactNode
  // Usually one Button.
  action?: ReactNode
  className?: string
}

// The empty and error state every data view needs (DESIGN.md, States):
// a short title, the reason or next step, one action.
function EmptyState({ title, children, action, className }: EmptyStateProps) {
  return (
    <div data-slot="empty-state" className={cn('flex flex-col items-center gap-2 px-6 py-12 text-center', className)}>
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {children !== undefined && <div className="max-w-[60ch] text-base text-fg-3">{children}</div>}
      {action !== undefined && <div className="mt-2">{action}</div>}
    </div>
  )
}

export { EmptyState }
