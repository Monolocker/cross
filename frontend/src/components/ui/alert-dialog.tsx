import { AlertDialog as AlertPrimitive } from 'radix-ui'
import type { ReactNode } from 'react'
import { Button } from './button'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  children: ReactNode
  // The confirming button's words ("Remove link") and its pending words.
  confirmLabel: string
  pendingLabel?: string
  pending?: boolean
  onConfirm: () => void
  // An error from the last attempt, shown above the buttons.
  error?: ReactNode
  // Where focus goes on close. Opened from state, the dialog has no
  // Radix trigger to return to, so the caller says (call
  // event.preventDefault() and focus something).
  onCloseAutoFocus?: (event: Event) => void
}

// A deliberate second step before something that can't be undone (M5,
// decision 4a): Radix AlertDialog, so focus starts on Cancel, Esc
// cancels, and the scrim doesn't dismiss it by accident. The confirm is
// the danger Button and stays open until the work is done, so an error
// can be shown in place.
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  pendingLabel,
  pending = false,
  onConfirm,
  error,
  onCloseAutoFocus,
}: ConfirmDialogProps) {
  return (
    <AlertPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        // While the work runs the dialog can't be closed, so its outcome
        // (or error) is never lost with it.
        if (!next && pending) return
        onOpenChange(next)
      }}
    >
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className="fixed inset-0 z-50 bg-bg/70" />
        <AlertPrimitive.Content onCloseAutoFocus={onCloseAutoFocus} className="fixed top-1/2 left-1/2 z-50 flex w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-panel border border-line-strong bg-surface p-6 font-sans text-fg shadow-lg outline-none">
          <AlertPrimitive.Title className="text-lg font-semibold text-fg">{title}</AlertPrimitive.Title>
          <AlertPrimitive.Description asChild>
            <div className="text-base text-fg-2">{children}</div>
          </AlertPrimitive.Description>
          {error}
          <div className="mt-2 flex justify-end gap-2">
            <AlertPrimitive.Cancel asChild>
              <Button variant="secondary" disabled={pending}>
                Cancel
              </Button>
            </AlertPrimitive.Cancel>
            <Button
              variant="danger"
              disabled={pending}
              onClick={(event) => {
                // Stay open until the work finishes (Action would close).
                event.preventDefault()
                onConfirm()
              }}
            >
              {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
            </Button>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  )
}

export { ConfirmDialog }
