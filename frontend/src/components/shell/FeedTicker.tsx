import type { CSSProperties, ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useFeed } from '../../api/queries'
import type { FeedItem, FeedSourceStatus } from '../../types/feed'
import { formatPrice, formatTime } from '../../utils/format'
import { safeHref } from '../../utils/url'

// Scroll speed: each item gets about this long on screen. The duration
// grows with the number of items, so the speed stays the same.
const SECONDS_PER_ITEM = 2.5

const signedPercent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  signDisplay: 'exceptZero',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

// One line per source for the label's tooltip: what worked, and how old
// the items still being shown are when a refresh failed.
function sourceSummary(sources: FeedSourceStatus[]): string {
  return sources
    .map((source) => {
      const fetched = formatTime(source.fetchedAt)?.utc ?? 'never'
      return source.ok
        ? `${source.kind}: ${source.items} items, fetched ${fetched}`
        : `${source.kind}: refresh failed (${source.error ?? 'unknown error'}), showing items from ${fetched}`
    })
    .join('\n')
}

// Words in Inter, numbers in the mono face; the text underlines on hover
// and focus so it reads as a link.
const ITEM =
  'group/item inline-flex max-w-[44ch] cursor-pointer items-baseline gap-1.5 whitespace-nowrap text-sm text-fg-2 transition-colors duration-100 hover:text-fg focus-visible:text-fg'
const TEXT = 'truncate group-hover/item:underline group-focus-visible/item:underline'
const NUMBER = 'font-mono tabular-nums'

interface FeedEntryProps {
  item: FeedItem
  // The second, duplicate copy of the row exists only to make the loop
  // seamless: keyboard and screen-reader users skip it.
  duplicate: boolean
  onSelectMarket: (marketId: string) => void
}

function FeedEntry({ item, duplicate, onSelectMarket }: FeedEntryProps) {
  const tabIndex = duplicate ? -1 : undefined
  const marketId = item.marketId

  // Trending: one of our markets, opened inside the app. Its price is in
  // cents, like every price.
  if (item.kind === 'trending' && marketId !== null) {
    return (
      <button type="button" className={ITEM} tabIndex={tabIndex} title={item.text} onClick={() => onSelectMarket(marketId)}>
        {item.probability !== null && <span className={cn(NUMBER, 'text-fg')}>{formatPrice(item.probability)}</span>}
        <span className={TEXT}>{item.text}</span>
      </button>
    )
  }

  // The backend already drops non-http(s) links; checked again here
  // because this page holds the trading key.
  const href = safeHref(item.url)
  if (href === null) {
    return null
  }

  // Headline only; the tooltip names the outlet, so the click's
  // destination is never a surprise.
  const published = formatTime(item.publishedAt)?.utc
  const title = [item.text, item.source, published].filter(Boolean).join(' · ')
  const change = item.change24h
  return (
    <a className={ITEM} href={href} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex} title={title}>
      <span className={cn(TEXT, item.kind === 'ticker' && 'font-medium text-fg')}>{item.text}</span>
      {item.kind === 'ticker' && (
        <span
          className={cn(
            NUMBER,
            change === null || change === 0 ? 'text-fg-3' : change > 0 ? 'text-up-text' : 'text-down-text',
          )}
        >
          {change === null ? '—' : signedPercent.format(change)}
        </span>
      )}
    </a>
  )
}

interface FeedRowProps {
  items: FeedItem[]
  duplicate: boolean
  onSelectMarket: (marketId: string) => void
}

// Each row ends with the same gap that separates its items, so the two
// copies join seamlessly and -50% is exactly one copy.
function FeedRow({ items, duplicate, onSelectMarket }: FeedRowProps) {
  return (
    <ul className={cn('flex gap-8 pr-8', duplicate && 'motion-reduce:hidden')} aria-hidden={duplicate || undefined}>
      {items.map((item, index) => (
        <li key={`${item.kind}-${item.url ?? item.marketId ?? ''}-${index}`} className="flex">
          <FeedEntry item={item} duplicate={duplicate} onSelectMarket={onSelectMarket} />
        </li>
      ))}
    </ul>
  )
}

function FeedFrame({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="News and market feed" className="group border-b border-line-soft bg-bg-sunk">
      <div className="mx-auto flex h-8 max-w-[1440px] items-center gap-4 px-6">
        {label}
        {children}
      </div>
    </section>
  )
}

const LABEL = 'shrink-0 text-xs font-medium tracking-[0.06em] text-fg-4 uppercase'

interface FeedTickerProps {
  onSelectMarket: (marketId: string) => void
}

// The scrolling strip under the header. The row is rendered twice and
// the track slides left by exactly one copy (-50%), so the end of the
// first copy meets the start of the second without a visible jump.
// Hovering or focusing the strip pauses it, which is what makes an item
// clickable. With reduced motion it stands still and scrolls sideways.
// Loading, empty and error each keep the strip's height, so the page
// never jumps when the feed arrives.
function FeedTicker({ onSelectMarket }: FeedTickerProps) {
  const feed = useFeed()
  const data = feed.data

  if (data === undefined) {
    if (feed.error !== null) {
      return (
        <FeedFrame label={<span className={LABEL}>Feed</span>}>
          <p className="truncate text-sm text-fg-3" title={feed.error.message}>
            Feed unavailable.
          </p>
        </FeedFrame>
      )
    }
    return (
      <FeedFrame label={<span className={LABEL}>Feed</span>}>
        <div className="flex gap-8" role="status" aria-label="Loading feed">
          <Skeleton className="h-3 w-56" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-64" />
          <Skeleton className="h-3 w-48" />
        </div>
      </FeedFrame>
    )
  }

  const failing = data.sources.filter((source) => !source.ok).length
  const label = (
    <span className={cn(LABEL, 'cursor-help')} title={sourceSummary(data.sources)}>
      Feed
      {failing > 0 && (
        <span className="ml-1 text-warn">
          ⚠ <span className={NUMBER}>{failing}</span>
          <span className="sr-only"> {failing === 1 ? 'source' : 'sources'} failed to refresh</span>
        </span>
      )}
    </span>
  )

  if (data.items.length === 0) {
    return (
      <FeedFrame label={label}>
        <p className="text-sm text-fg-3">No headlines right now.</p>
      </FeedFrame>
    )
  }

  const trackStyle = { '--feed-duration': `${data.items.length * SECONDS_PER_ITEM}s` } as CSSProperties

  return (
    <FeedFrame label={label}>
      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-16px),transparent)] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none]">
        <div
          className="flex w-max animate-feed group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:animate-none"
          style={trackStyle}
        >
          <FeedRow items={data.items} duplicate={false} onSelectMarket={onSelectMarket} />
          <FeedRow items={data.items} duplicate onSelectMarket={onSelectMarket} />
        </div>
      </div>
    </FeedFrame>
  )
}

export default FeedTicker
