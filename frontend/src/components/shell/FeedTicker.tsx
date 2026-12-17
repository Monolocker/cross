import { Newspaper, Trophy, ChartNoAxesColumn, TriangleAlert, Info, Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react'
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
      const time = formatTime(source.fetchedAt)
      const fetched = time ? [time.utc, time.local].filter(Boolean).join(' · ') : null
      const name = source.kind[0].toUpperCase() + source.kind.slice(1)
      const count = `${source.items} ${source.items === 1 ? 'item' : 'items'}`
      if (source.ok) return `${name} · ${count} · ${fetched ? 'fetched ' + fetched : 'fetch time unavailable'}`
      // Provider errors can contain entire URLs. Keep the status and the age of retained headlines.
      const status = source.error?.match(/HTTP [0-9]{3}/)?.[0]
      const last = fetched ? `${count} from ${fetched}` : 'No successful fetch'
      return `${name} · Refresh failed${status ? ' (' + status + ')' : ''} · ${last}`
    })
    .join('\n')
}

// Numbers carry font-mono (tabular figures); the text underlines on hover
// and focus so it reads as a link.
const ITEM =
  'group/item inline-flex max-w-[44ch] cursor-pointer items-center gap-1.5 whitespace-nowrap text-sm text-fg-2 transition-colors duration-100 hover:text-fg focus-visible:text-fg'
const TEXT = 'truncate group-hover/item:underline group-focus-visible/item:underline'
const NUMBER = 'font-mono tabular-nums'

interface FeedEntryProps {
  item: FeedItem
  onSelectMarket: (marketId: string) => void
}

// An item renders when it opens one of our markets or has a safe link.
function renders(item: FeedItem): boolean {
  return (item.kind === 'trending' && item.marketId !== null) || safeHref(item.url) !== null
}

function FeedEntry({ item, onSelectMarket }: FeedEntryProps) {
  const marketId = item.marketId

  // Trending: one of our markets, opened inside the app. Its price is in
  // cents, like every price.
  if (item.kind === 'trending' && marketId !== null) {
    return (
      <button type="button" className={ITEM} tabIndex={-1} title={item.text} onClick={() => onSelectMarket(marketId)}>
        <ChartNoAxesColumn aria-hidden="true" className="size-3.5 shrink-0 text-primary-text" />
        {item.probability !== null && (
          <span className={cn(NUMBER, 'rounded-control bg-primary-soft px-2 py-1 text-base leading-4 font-semibold text-primary-text')}>
            {formatPrice(item.probability)}
          </span>
        )}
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
  const published = formatTime(item.publishedAt)
  const title = [item.text, item.source, published?.utc, published?.local].filter(Boolean).join(' · ')
  const change = item.change24h
  return (
    <a
      className={cn(ITEM, item.kind === 'ticker' && 'grid justify-items-start gap-0')}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      title={title}
    >
      {item.kind === 'news' && <Newspaper className="size-3.5 shrink-0" aria-hidden="true" />}
      {item.kind === 'sports' && <Trophy className="size-3.5 shrink-0" aria-hidden="true" />}
      <span className={cn(TEXT, item.kind === 'ticker' && 'max-w-full text-xs font-semibold text-fg')}>{item.text}</span>
      {item.kind === 'ticker' && (
        <span
          className={cn(
            NUMBER,
            'text-base leading-4 font-semibold',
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

const ROVING_KEYS = new Set(['ArrowRight', 'ArrowLeft', 'Home', 'End'])

// Each row ends with the same gap that separates its items, so the two
// copies join seamlessly and -50% is exactly one copy.
//
// Arrow keys move from the source summary through the first copy.
// Tab skips the remaining headlines and goes to the pause control.
function FeedRow({ items, duplicate, onSelectMarket }: FeedRowProps) {
  const shown = items.filter(renders)

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (!ROVING_KEYS.has(event.key)) return
    const links = [...event.currentTarget.querySelectorAll<HTMLElement>('a, button')]
    const from = links.indexOf(event.target as HTMLElement)
    if (from === -1 || links.length === 0) return
    event.preventDefault()
    const last = links.length - 1
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? last
          : event.key === 'ArrowRight'
            ? Math.min(from + 1, last)
            : Math.max(from - 1, 0)
    if ((from === 0 && event.key === 'ArrowLeft') || (from === last && event.key === 'ArrowRight')) {
      event.currentTarget.closest('section')?.querySelector<HTMLElement>('[data-feed-sources]')?.focus()
      return
    }
    links[next].focus()
  }

  return (
    <ul
      className="flex items-center"
      aria-hidden={duplicate || undefined}
      aria-label={duplicate ? undefined : 'Headlines and prices, use left and right arrows to move'}
      onKeyDown={duplicate ? undefined : handleKeyDown}
    >
      {shown.map((item, index) => (
        <li
          key={`${item.kind}-${item.url ?? item.marketId ?? ''}-${index}`}
          className="flex items-center after:mx-3 after:h-6 after:w-px after:bg-line-strong"
        >
          <FeedEntry item={item} onSelectMarket={onSelectMarket} />
        </li>
      ))}
    </ul>
  )
}

function FeedFrame({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="News and markets" className="group bg-bg">
      <div className="mx-auto flex h-10 max-w-page items-center gap-3 px-4 sm:px-6">
        {label}
        {children}
      </div>
    </section>
  )
}

const LABEL =
  'inline-flex shrink-0 items-center gap-1.5 border-r border-line-strong pr-3 text-sm font-normal tracking-[0.01em] text-fg-3'

interface FeedTickerProps {
  onSelectMarket: (marketId: string) => void
}

// The scrolling strip under the header. The row is rendered twice and
// the track slides left by exactly one copy (-50%), so the end of the
// first copy meets the start of the second without a visible jump.
// Hovering pauses it, which is what makes an item clickable; keyboard
// focus stops it at its start (see handleBlur). It scrolls whatever the system's reduced-motion setting
// (owner's call: the strip is meant to move; hover or focus stops it).
// Loading, empty and error each keep the strip's height, so the page
// never jumps when the feed arrives.
function FeedTicker({ onSelectMarket }: FeedTickerProps) {
  const [paused, setPaused] = useState(false)
  const feed = useFeed()
  const data = feed.data

  if (data === undefined) {
    if (feed.error !== null) {
      return (
        <FeedFrame
          label={
            <span className={cn(LABEL, 'text-warn')}>
              <TriangleAlert className="size-3" aria-hidden="true" />
            </span>
          }
        >
          <p className="truncate text-sm text-fg-3" title={feed.error.message}>
            Headlines unavailable.
          </p>
        </FeedFrame>
      )
    }
    return (
      <FeedFrame label={null}>
        <div className="flex min-w-0 flex-1 gap-8 overflow-hidden" role="status" aria-label="Loading headlines">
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
    <Tooltip
      side="bottom"
      align="start"
      className="max-w-[min(30rem,calc(100vw-2rem))] wrap-anywhere whitespace-pre-line"
      content={[
        sourceSummary(data.sources) || 'No sources reported',
        data.items.some(renders) && 'Use ← and → to browse headlines.',
      ]
        .filter(Boolean)
        .join('\n')}
    >
      <span
        data-feed-sources=""
        role="group"
        aria-label={
          (failing > 0 ? `${failing} ${failing === 1 ? 'source' : 'sources'} failed to refresh. ` : '') +
          'Headline sources. Use the left and right arrows to browse headlines.'
        }
        tabIndex={0}
        className={cn(
          LABEL,
          'cursor-help focus-visible:rounded-control focus-visible:text-fg',
          // No visible label while every source is healthy: the element
          // stays the keyboard entry (arrows, sources tooltip) and shows
          // an info mark only while focused.
          failing === 0 && 'sr-only focus-visible:not-sr-only',
        )}
        onKeyDown={(event) => {
          if (!ROVING_KEYS.has(event.key)) return
          const items = event.currentTarget
            .closest('section')
            ?.querySelectorAll<HTMLElement>('ul[aria-label] a, ul[aria-label] button')
          if (!items?.length) return
          event.preventDefault()
          items[event.key === 'End' || event.key === 'ArrowLeft' ? items.length - 1 : 0].focus()
        }}
      >
        {failing > 0 ? (
          <span className="inline-flex items-center gap-1 text-warn" aria-hidden="true">
            <TriangleAlert className="size-3" /> <span className={NUMBER}>{failing}</span>
          </span>
        ) : (
          <Info className="size-3.5" aria-hidden="true" />
        )}
      </span>
    </Tooltip>
  )

  if (!data.items.some(renders)) {
    return (
      <FeedFrame label={label}>
        <p className="text-sm text-fg-3">No headlines right now.</p>
      </FeedFrame>
    )
  }

  const pauseLabel = paused ? 'Resume headlines' : 'Pause headlines'
  const trackStyle = { '--feed-duration': `${data.items.length * SECONDS_PER_ITEM}s` } as CSSProperties

  // Keyboard focus stops the strip at its start instead of pausing it
  // mid-slide, where the focused item could sit off-screen (M3c re-critique,
  // WCAG 2.4.7): with no transform, focus() scrolls the clipped viewport to
  // the item. Leaving puts the viewport back so the loop restarts cleanly.
  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.scrollLeft = 0
  }

  return (
    <FeedFrame label={label}>
      <div
        onBlur={handleBlur}
        className="group/track min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,currentColor_calc(100%-20px),transparent)] focus-within:[mask-image:none] has-[:focus-visible]:px-1"
      >
        <div
          className={cn(
            'flex w-max animate-feed group-hover/track:[animation-play-state:paused]',
            'group-has-[[data-feed-sources]:hover]:[animation-play-state:paused] group-focus-within/track:[animation-play-state:paused]',
            'group-has-[[data-feed-sources]:focus-visible]:animate-none has-[:focus-visible]:animate-none',
            paused && '[animation-play-state:paused]',
          )}
          style={trackStyle}
        >
          <FeedRow items={data.items} duplicate={false} onSelectMarket={onSelectMarket} />
          <FeedRow items={data.items} duplicate onSelectMarket={onSelectMarket} />
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={pauseLabel}
        title={pauseLabel}
        className={cn(paused && 'bg-primary-soft text-primary-text')}
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? <Play aria-hidden="true" fill="currentColor" /> : <Pause aria-hidden="true" fill="currentColor" />}
      </Button>
    </FeedFrame>
  )
}

export default FeedTicker
