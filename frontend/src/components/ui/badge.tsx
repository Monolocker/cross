import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// Small status labels (DESIGN.md, Badges): label size, control radius.
// Color carries meaning only: warn is amber, up/down are green/red,
// venue variants are the venue's identity color.
const badgeVariants = cva(
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-control border px-1.5 text-xs font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        neutral: 'border-line-strong bg-raised text-fg-2',
        warn: 'border-warn-line bg-warn-soft text-warn',
        up: 'border-transparent bg-up-soft text-up-text',
        down: 'border-transparent bg-down-soft text-down-text',
        selected: 'border-primary-line bg-primary-soft text-primary-text',
        // Light on dark inverted: for the one thing that must be impossible
        // to miss without borrowing a meaning color (mainnet).
        inverse: 'border-transparent bg-fg text-bg',
        hyperliquid: 'border-transparent bg-venue-hl-soft text-venue-hl',
        polymarket: 'border-transparent bg-venue-pm-soft text-venue-pm',
        kalshi: 'border-transparent bg-venue-ks-soft text-venue-ks',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge }
