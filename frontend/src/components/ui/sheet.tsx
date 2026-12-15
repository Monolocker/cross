import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  // One line under the title, for screen readers too.
  description?: ReactNode
  // Beside the title, before Close (a SegmentedControl, say).
  actions?: ReactNode
  children: ReactNode
  className?: string
  // Where focus goes when the sheet closes, when the control that opened
  // it is gone by then (a menu item): its menu's trigger, say. Without it,
  // whatever had focus as the sheet opened.
  returnFocus?: HTMLElement | null
}

// A panel that slides over the page from the right (M5, decision 1a):
// for work that needs room the page can't give in place, such as judging
// two venues' rules side by side. Radix Dialog: focus moves in and is
// kept there, Esc or the scrim closes it, and focus returns to the
// control that opened it. A floating layer, so it may carry the menu
// shadow (DESIGN.md: no shadows on the page itself).
function Sheet({ open, onOpenChange, title, description, actions, children, className, returnFocus = null }: SheetProps) {
  // Radix returns focus only to its own Dialog.Trigger. This sheet opens
  // from state (a button in the verdict, another in the fold), so it
  // keeps whatever had focus as it opened and hands focus back there.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-bg/70" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(event) => {
            opener.current = returnFocus ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
            // A field marked data-autofocus takes the first focus (the
            // lookup input); otherwise Radix picks the first stop.
            const start = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[data-autofocus]')
            if (start != null) {
              event.preventDefault()
              start.focus()
            }
          }}
          onCloseAutoFocus={(event) => {
            const target = opener.current
            opener.current = null
            if (target !== null && target.isConnected) {
              event.preventDefault()
              target.focus()
            }
          }}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full max-w-[760px] flex-col border-l border-line-strong bg-surface font-sans text-fg shadow-lg outline-none',
            className,
          )}
        >
          <div className="flex max-h-[45dvh] shrink-0 items-start gap-4 overflow-y-auto border-b border-line px-6 py-4">
            {/* Narrow screens put the actions under the title, so the title
                keeps the width it needs. */}
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <DialogPrimitive.Title className="text-lg font-semibold text-fg">{title}</DialogPrimitive.Title>
                {description !== undefined ? (
                  <DialogPrimitive.Description className="text-sm text-fg-3">{description}</DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                )}
              </div>
              {actions !== undefined && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-fg-2 outline-none transition-colors duration-100 hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { Sheet }
