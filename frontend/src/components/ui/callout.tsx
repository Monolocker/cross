import { cva, type VariantProps } from 'class-variance-authority'
import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// An inline notice (DESIGN.md): info is neutral, warn is the one amber,
// error is red. Pass role="alert" when it reports something that just
// went wrong.
const calloutVariants = cva('flex gap-2 rounded-control border px-3 py-2 text-sm', {
  variants: {
    variant: {
      info: 'border-line-strong bg-raised text-fg-2 [&>svg]:text-fg-3',
      warn: 'border-warn-line bg-warn-soft text-warn-text [&>svg]:text-warn',
      error: 'border-down/40 bg-down-soft text-down-text [&>svg]:text-down',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
})

const ICONS = { info: Info, warn: TriangleAlert, error: CircleAlert }

type CalloutProps = Omit<ComponentProps<'div'>, 'title'> &
  VariantProps<typeof calloutVariants> & {
    title?: ReactNode
  }

function Callout({ className, variant, title, children, ...props }: CalloutProps) {
  const Icon = ICONS[variant ?? 'info']
  return (
    <div data-slot="callout" className={cn(calloutVariants({ variant }), className)} {...props}>
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        {title !== undefined && <p className="font-medium">{title}</p>}
        {children}
      </div>
    </div>
  )
}

export { Callout }
