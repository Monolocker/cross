import { Dialog as DialogPrimitive } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A centered dialog (DESIGN.md, Dialogs; M6 decision 2a): Radix Dialog,
// so focus is trapped inside and Esc closes. Panel radius, the raised
// surface, a scrim over the page. For a one-question confirmation use
// ConfirmDialog (alert-dialog.tsx); this one holds a small form.
const Dialog = DialogPrimitive.Root

interface DialogContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  // Default 560px; never wider than the window less 32px.
  width?: 'md' | 'lg'
}

function DialogContent({ className, children, width = 'md', ...props }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-bg/70" />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto',
          'rounded-panel border border-line-strong bg-surface p-6 font-sans text-fg shadow-lg outline-none',
          width === 'md' ? 'w-[min(560px,calc(100vw-32px))]' : 'w-[min(720px,calc(100vw-32px))]',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn('text-lg font-semibold text-fg', className)} {...props} />
}

function DialogDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn('text-base text-fg-3', className)} {...props} />
}

function DialogFooter({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex flex-wrap justify-end gap-2', className)}>{children}</div>
}

export { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle }
