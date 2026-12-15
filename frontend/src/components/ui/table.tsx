import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The one table (DESIGN.md, Tables): sticky header, hairline rows,
// right-aligned mono numbers (add `numeric`), row hover. Put it in a
// container without overflow (a Panel uses overflow-clip) so the header
// sticks to the page as it scrolls.
function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table data-slot="table" className={cn('w-full border-collapse text-base', className)} {...props} />
}

function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b [&_tr]:border-line', className)} {...props} />
}

function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={cn('border-b border-line-soft', className)} {...props} />
}

interface CellAlign {
  // Numbers: right-aligned, mono, tabular figures.
  numeric?: boolean
}

function TableHead({ className, numeric = false, ...props }: ComponentProps<'th'> & CellAlign) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'sticky top-0 z-10 h-8 bg-bg-sunk px-2 text-left align-middle text-xs font-medium tracking-[0.06em] whitespace-nowrap text-fg-3 uppercase first:pl-4 last:pr-4',
        numeric && 'text-right',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({ className, numeric = false, ...props }: ComponentProps<'td'> & CellAlign) {
  return (
    <td
      data-slot="table-cell"
      className={cn('px-2 py-1.5 align-middle first:pl-4 last:pr-4', numeric && 'text-right font-mono whitespace-nowrap tabular-nums', className)}
      {...props}
    />
  )
}

interface SortableHeadProps extends CellAlign {
  children: ReactNode
  // This column is the active sort, and which way it runs.
  sorted: 'ascending' | 'descending' | null
  // Omit to show the header as not sortable right now (e.g. a fixed sort).
  onSort?: () => void
  showSortHint?: boolean
  title?: string
  className?: string
}

// A header that sorts its column: a button inside the <th>, with
// aria-sort on the <th> so screen readers announce the order.
function SortableHead({ children, sorted, onSort, showSortHint, numeric = false, title, className }: SortableHeadProps) {
  const Arrow = sorted === 'ascending' ? ArrowUp : ArrowDown
  // Reserve the arrow slot on desktop. In narrow scrolling tables the
  // extra space would push the first volume column out of view.
  const layout = cn(
    'inline-flex min-h-6 items-center gap-1 align-middle',
    numeric && 'flex-row-reverse',
    sorted !== null && 'text-fg',
  )
  const content = (
    <>
      {children}
      {sorted !== null ? (
        <Arrow className="size-3 shrink-0 text-primary-text" aria-hidden="true" />
      ) : onSort && showSortHint ? (
        <ArrowUpDown className="size-3 shrink-0 text-fg-4 group-hover/sort:text-primary-text group-focus-visible/sort:text-primary-text" aria-hidden="true" />
      ) : onSort !== undefined ? (
        <span aria-hidden="true" className="hidden size-3 shrink-0 lg:block" />
      ) : null}
    </>
  )
  return (
    <TableHead numeric={numeric} aria-sort={sorted ?? 'none'} className={className}>
      {onSort === undefined ? (
        <span className={layout}>{content}</span>
      ) : (
        <button
          type="button"
          onClick={onSort}
          title={title}
          className={cn(layout, 'group/sort cursor-pointer uppercase transition-colors duration-100 hover:text-fg')}
        >
          {content}
        </button>
      )}
    </TableHead>
  )
}

export { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow }
