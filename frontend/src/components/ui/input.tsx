import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// Text input (DESIGN.md, Inputs): a bg-sunk well with a hairline border
// and a Signal Blue focus edge (border plus a 1px outline, 2px in all).
// Numeric inputs add font-mono.
function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-8 w-full min-w-0 rounded-control border border-line-strong bg-bg-sunk px-2 text-base text-fg',
        'placeholder:text-fg-4 outline-none transition-colors duration-100',
        'focus-visible:border-primary focus-visible:outline-1 focus-visible:outline-solid focus-visible:outline-offset-0 focus-visible:outline-primary',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-down',
        '[&::-webkit-search-cancel-button]:hidden',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
