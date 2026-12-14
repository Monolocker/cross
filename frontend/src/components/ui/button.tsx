import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// The one button (DESIGN.md, Components). Disabled buttons keep their
// pointer events so a title can say why they are disabled.
const buttonVariants = cva(
  [
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium select-none',
    'transition-colors duration-100 outline-none',
    'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
    'disabled:cursor-not-allowed disabled:opacity-50',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:not-disabled:bg-primary-text',
        secondary: 'border border-line-strong bg-surface text-fg-2 hover:not-disabled:bg-raised-2 hover:not-disabled:text-fg',
        ghost: 'text-fg-2 hover:not-disabled:bg-raised hover:not-disabled:text-fg',
        buy: 'bg-up text-primary-foreground hover:not-disabled:bg-up-text',
        sell: 'bg-down text-primary-foreground hover:not-disabled:bg-down-text',
        danger: 'border border-down/40 bg-down-soft text-down-text hover:not-disabled:border-down',
        link: 'h-auto px-0 text-primary-text underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-6 gap-1 px-2 text-sm',
        md: 'h-8 px-3 text-base',
        lg: 'h-9 px-4 text-base',
        icon: 'size-8',
        'icon-sm': 'size-6',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
    },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    // Render the child element (a link, say) with the button's look.
    asChild?: boolean
  }

function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button }
