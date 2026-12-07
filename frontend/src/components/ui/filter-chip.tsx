import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type FilterChipProps = Omit<ComponentProps<'button'>, 'children'> & {
  label: string
  // How many results picking this chip gives; hidden while loading.
  count?: number
  active: boolean
  // A decorative mark before the label (a sport's ball, an asset's logo).
  icon?: ReactNode
}

// A toggle chip for a filter option. Selected = primary-soft fill
// (DESIGN.md: accent for selected states only).
function FilterChip({ label, count, active, icon, className, ...props }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border px-2.5 text-base font-medium whitespace-nowrap',
        'transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-40',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
        active
          ? 'border-primary-line bg-primary-soft text-primary-text'
          : 'border-line-strong bg-transparent text-fg-2 hover:not-disabled:bg-raised hover:not-disabled:text-fg',
        className,
      )}
      {...props}
    >
      {icon}
      {label}
      {count !== undefined && (
        <span className={cn('font-mono text-sm tabular-nums', active ? 'text-primary-text' : 'text-fg-3')}>{count}</span>
      )}
    </button>
  )
}

interface ActiveFilterProps {
  // "Sports", "Closes: < 24h"
  label: string
  onRemove: () => void
}

// One applied filter, removable with its × (the whole chip is the button).
function ActiveFilter({ label, onRemove }: ActiveFilterProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className={cn(
        'inline-flex h-6 cursor-pointer items-center gap-1 rounded-control border border-line-strong bg-raised pr-1 pl-2 text-sm text-fg-2',
        'transition-colors duration-100 hover:bg-raised-2 hover:text-fg',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
      )}
    >
      {label}
      <X className="size-3.5 text-fg-3" aria-hidden="true" />
    </button>
  )
}

export { ActiveFilter, FilterChip }
