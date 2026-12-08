import { CircleHelp } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Tooltip } from './tooltip'

interface HelpTipProps {
  // What the "?" explains, as its accessible name ("How break-even is
  // worked out").
  label: string
  // The explanation, shown on hover or keyboard focus.
  children: ReactNode
  side?: 'top' | 'bottom' | 'left' | 'right'
  className?: string
}

// A "?" beside a term, for the how-it-adds-up text that used to be a
// footnote (owner's call after M4): the term stays visible, the detail
// is one hover or Tab away. A real button, so it takes focus and the
// tooltip opens from the keyboard; Radix ties the text to it with
// aria-describedby while open.
function HelpTip({ label, children, side = 'top', className }: HelpTipProps) {
  return (
    <Tooltip content={children} side={side} className="max-w-96">
      <button
        type="button"
        aria-label={label}
        className={cn(
          'inline-flex size-5 shrink-0 cursor-help items-center justify-center rounded-full align-middle text-fg-3 outline-none',
          'transition-colors duration-100 hover:text-fg',
          'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
          className,
        )}
      >
        <CircleHelp className="size-3.5" aria-hidden="true" />
      </button>
    </Tooltip>
  )
}

export { HelpTip }
