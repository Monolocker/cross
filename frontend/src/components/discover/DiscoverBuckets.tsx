import type { MouseEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { BUCKET_SIZE, type Bucket, type BucketCategory } from './buckets'
import MarketCard, { quoteGrid, type MarketCardProps } from './MarketCard'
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
    <div className={cn('flex flex-col gap-6 transition-opacity duration-200', stale && 'opacity-stale')}>
      {buckets.map((bucket) => (
        <section key={bucket.category} aria-labelledby={`bucket-${bucket.category}`}>
          <BucketHeading
            bucket={bucket}
            count={counts[bucket.category]}
            href={categoryHref(bucket.category)}
            onOpen={onOpenCategory}
          />
          <div
            className="mt-2 hidden grid-cols-[minmax(0,1fr)_480px_178px_24px] items-center gap-2 border-b border-line-strong px-2 py-1.5 text-right text-sm tracking-[0.01em] text-fg-3 lg:grid"
            aria-hidden="true"
          >
            <span className="text-left">Market</span>
            <div className={quoteGrid}>
              <span className="text-left">Outcome</span>
              <span>7d trend</span>
              <span>24h</span>
              <span>Pays</span>
              <span>Best ask</span>
            </div>
            <span>Vol 24h / Closes</span>
          </div>
          <div
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
              const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('[data-market-link]')]
              const index = links.findIndex((link) => link === event.target)
              if (index === -1) return
              event.preventDefault()
              links[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus()
            }}
          >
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
  href: string
  onOpen: (category: BucketCategory) => void
}) {
  const id = `bucket-${bucket.category}`
  const category = bucket.category

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Cmd/Ctrl/Shift-click keeps the browser's own behavior (new tab).
    if (isModifiedClick(event)) return
    event.preventDefault()
    onOpen(category)
  }

  return (
    <h2 id={id} className="text-lg leading-[1.4] font-bold text-fg">
      <a
        href={href}
        onClick={handleClick}
        aria-label={`${bucket.label}: see all${count !== null ? ` ${count}` : ''} outcomes`}
        className="group/bucket inline-flex items-center gap-3 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="group-hover/bucket:underline">{bucket.label}</span>
        {count !== null && <span className="font-mono text-sm font-normal tracking-normal text-fg-3 tabular-nums">{count}</span>}
        <ChevronRight className="size-4 text-primary-text" aria-hidden="true" />
      </a>
    </h2>
  )
}

export function BucketsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading markets…</span>
      <Skeleton className="h-6 w-32" />
      {Array.from({ length: BUCKET_SIZE }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  )
}
