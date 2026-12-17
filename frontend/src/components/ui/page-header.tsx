import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  subtitle?: ReactNode
  // Right-aligned controls (buttons, a window switcher).
  actions?: ReactNode
  className?: string
}

// The top of every page: Title size heading with optional Dense metadata.
function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex items-end justify-between gap-6', className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-[-0.01em] text-balance text-fg">{title}</h1>
        {subtitle !== undefined && <p className="mt-1 text-sm text-fg-3">{subtitle}</p>}
      </div>
      {actions !== undefined && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}

export { PageHeader }
