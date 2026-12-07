import type { MouseEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { Panel } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { BUCKET_SIZE, type Bucket, type BucketCategory } from './buckets'
import MarketCard, { type MarketCardProps } from './MarketCard'
import { isModifiedClick } from '../shell/location'

interface DiscoverBucketsProps extends Omit<MarketCardProps, 'entry'> {
  buckets: Bucket[]
  // Outcome counts per category, the same numbers as the category chips.
  counts: Record<BucketCategory, number>
  // The URL of a category page, for Cmd-click and copy link.
  categoryHref: (category: BucketCategory) => string
  onOpenCategory: (category: BucketCategory) => void
  stale: boolean
}

// Discover's All markets view (M2c): the list below the featured panel,
// grouped by category. Each bucket shows its first BUCKET_SIZE markets in
// the current sort; its title opens the category page, where the full
// table lives.
export default function DiscoverBuckets({
  buckets,
  counts,
  categoryHref,
  onOpenCategory,
  stale,
  ...cardProps
}: DiscoverBucketsProps) {
  return (
    <div className={cn('flex flex-col gap-6 transition-opacity duration-200', stale && 'opacity-80')}>
      {buckets.map((bucket) => (
        <section key={bucket.category ?? 'other'} aria-labelledby={`bucket-${bucket.category ?? 'other'}`}>
          <BucketHeading
            bucket={bucket}
            count={bucket.category !== null ? counts[bucket.category] : null}
            href={bucket.category !== null ? categoryHref(bucket.category) : null}
            onOpen={onOpenCategory}
          />
          <div className="mt-3 grid grid-cols-3 gap-4">
            {bucket.entries.slice(0, BUCKET_SIZE).map((entry) => (
              <MarketCard key={entry.key} entry={entry} {...cardProps} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function BucketHeading({
  bucket,
  count,
  href,
  onOpen,
}: {
  bucket: Bucket
  count: number | null
  href: string | null
  onOpen: (category: BucketCategory) => void
}) {
  const id = `bucket-${bucket.category ?? 'other'}`
  const category = bucket.category
  if (category === null || href === null) {
    return (
      <h2 id={id} className="text-lg font-semibold text-fg">
        {bucket.label}
      </h2>
    )
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Cmd/Ctrl/Shift-click keeps the browser's own behavior (new tab).
    if (isModifiedClick(event) || category === null) return
    event.preventDefault()
    onOpen(category)
  }

  return (
    <h2 id={id} className="text-lg font-semibold text-fg">
      <a
        href={href}
        onClick={handleClick}
        aria-label={`${bucket.label}: see all${count !== null ? ` ${count}` : ''} outcomes`}
        className="group/bucket inline-flex items-center gap-2 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="group-hover/bucket:underline">{bucket.label}</span>
        {count !== null && <span className="font-mono text-sm font-normal text-fg-3 tabular-nums">{count}</span>}
        <ChevronRight className="size-4 text-primary-text" aria-hidden="true" />
      </a>
    </h2>
  )
}

// Two buckets of cards, so the page doesn't jump when the list lands.
export function BucketsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading markets…</span>
      {Array.from({ length: 2 }, (_, bucket) => (
        <div key={bucket} className="flex flex-col gap-3">
          <Skeleton className="h-5 w-32" />
          <div className="grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }, (_, card) => (
              <Panel key={card} className="flex flex-col gap-3 p-4" aria-hidden="true">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
              </Panel>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
