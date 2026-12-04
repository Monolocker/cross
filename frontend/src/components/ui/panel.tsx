import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// The one panel level (DESIGN.md, Panels). Never put a Panel inside a
// Panel: group inside it with hairlines and spacing instead.
function Panel({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section data-slot="panel" className={cn('rounded-panel border border-line bg-surface', className)} {...props} />
  )
}

function PanelHeader({ className, ...props }: ComponentProps<'header'>) {
  return (
    <header
      data-slot="panel-header"
      className={cn('flex min-h-12 items-center justify-between gap-4 border-b border-line px-4 py-2', className)}
      {...props}
    />
  )
}

function PanelTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 data-slot="panel-title" className={cn('text-lg font-semibold text-fg', className)} {...props} />
}

function PanelBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="panel-body" className={cn('p-4', className)} {...props} />
}

export { Panel, PanelBody, PanelHeader, PanelTitle }
