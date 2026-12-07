import { Collapsible as CollapsiblePrimitive } from 'radix-ui'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FoldProps {
  title: ReactNode
  // Faint text after the title ("· 2 confirmed").
  meta?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

// A panel whose body opens and closes (replaces the <details> folds).
// Radix Collapsible: the header is a real button with aria-expanded, so
// Tab reaches it and Enter or Space toggles it.
function Fold({ title, meta, defaultOpen = false, children, className }: FoldProps) {
  return (
    <CollapsiblePrimitive.Root
      defaultOpen={defaultOpen}
      className={cn('group/fold rounded-panel border border-line bg-surface', className)}
    >
      <CollapsiblePrimitive.Trigger
        className={cn(
          'flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-panel px-4 py-2 text-left outline-none',
          'transition-colors duration-100 hover:bg-row-hover',
          'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
        )}
      >
        <ChevronRight
          className="size-4 shrink-0 text-fg-3 transition-transform duration-100 group-data-[state=open]/fold:rotate-90 motion-reduce:transition-none"
          aria-hidden="true"
        />
        <span className="text-lg font-semibold text-fg">{title}</span>
        {meta !== undefined && <span className="text-sm text-fg-3">{meta}</span>}
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content className="border-t border-line p-4">{children}</CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  )
}

export { Fold }
