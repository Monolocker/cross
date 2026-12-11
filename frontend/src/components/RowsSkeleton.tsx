import { Skeleton } from '@/components/ui/skeleton'

// Placeholder rows while a table loads (M7: Leaderboard, Deployers):
// a header-height hairline, then `rows` lines shaped like the table.
function RowsSkeleton({ label, rows = 8 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">{label}</span>
      <div className="h-8 border-b border-line" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-6 border-b border-line-soft px-4 py-3 last:border-0">
          <Skeleton className="h-3.5 w-6" />
          <Skeleton className="h-3.5 w-[28%]" />
          <Skeleton className="ml-auto h-3.5 w-20" />
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-10" />
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  )
}

export default RowsSkeleton
