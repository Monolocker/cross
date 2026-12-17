import type { MouseEvent } from 'react'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MarketMark } from './MarketArt'
import { searchIdentity } from '../shell/searchIdentity'
import { cn } from '@/lib/utils'
import { formatChange } from '../../features/markets/pricing'
import { venueLabel } from '../../features/markets/discovery'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'
import type { Sparklines } from '../../types/sparkline'
import type { ElsewhereEntry } from '../../types/venue'
import { VENUE_FULL } from '../../features/markets/crossVenue'
import Sparkline from '../charts/Sparkline'
import AskValue from '../market/AskValue'
import ChangeValue from '../market/ChangeValue'
import MarketFlags from '../market/MarketFlags'
import { formatAsk } from '../market/askFormat'
import MarketLink from '../market/MarketLink'
import {
  entryTitle,
  entryVolume,
  featuredOutcomes,
  formatMultiple,
  largestGap,
  payoutMultiple,
  type FeaturedOutcome,
} from './featured'
import { isSurfaceClick } from './panelClick'
import { cardWatch } from './watchState'

const FOCUS_RING =
  'outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary'

export interface MarketCardProps {
  entry: ListEntry
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  sparklines: Sparklines | undefined
  now: number
  watchedIds: ReadonlySet<string>
  onToggleWatch: (marketId: string) => void
  // Stops watching several outcomes at once (the watchlist's remove).
  onUnwatch: (marketIds: string[]) => void
  onOpenMarket: (marketId: string) => void
}

// One question per row group. The main link opens the lead, each quoted
// alternative links to its own outcome, and the star acts on the group.
export default function MarketCard({
  entry,
  elsewhereByMarket,
  sparklines,
  now,
  watchedIds,
  onToggleWatch,
  onUnwatch,
  onOpenMarket,
}: MarketCardProps) {
  const first = entryMembers(entry)[0]
  const { outcomes } = featuredOutcomes(entry, elsewhereByMarket)
  const lead = outcomes[0]
  if (first === undefined || lead === undefined) return null

  const title = entryTitle(entry)
  const closes = closesLabel(first, now)
  const identity = entry.kind === 'market' ? searchIdentity(first) : { title, context: null }
  const shown = outcomes.filter((outcome) => !outcome.mirrored || outcome.charted)
  // Filled when any outcome on the card is watched (M3d, D-F3); named,
  // since a match card's star is about one team or the draw.
  const watch = cardWatch(entry, lead, watchedIds)
  const watched = watch.watched.length > 0
  const watchName = watch.names !== '' ? `${watch.names}, ${title}` : title

  function handleSurfaceClick(event: MouseEvent<HTMLElement>) {
    if (isSurfaceClick(event)) onOpenMarket(lead.marketId)
  }

  return (
    <article
      aria-label={title}
      onClick={handleSurfaceClick}
      className="grid cursor-pointer items-center gap-2 border-b border-line px-2 py-2 transition-colors hover:bg-row-hover lg:grid-cols-[minmax(0,1fr)_480px_178px_24px] max-lg:grid-cols-[minmax(0,1fr)_24px]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-primary-text"
          aria-hidden="true"
        >
          <MarketMark market={first} />
        </span>
        <div className="min-w-0">
          <h3 className="text-base leading-[1.5] font-bold text-fg">
            <MarketLink
              data-market-link=""
              marketId={lead.marketId}
              onOpenMarket={onOpenMarket}
              aria-label={title}
              title={title}
              className={cn('block text-pretty wrap-anywhere hover:underline', FOCUS_RING)}
            >
              {identity.title}
            </MarketLink>
          </h3>
          <div className="text-sm leading-[1.5] text-fg-3">
            {identity.context && (
              <>
                <span className="italic">{identity.context}</span> ·{' '}
              </>
            )}
            {entry.kind === 'question' && (
              <>
                <MarketLink
                  marketId={lead.marketId}
                  onOpenMarket={onOpenMarket}
                  aria-label={`All ${entry.totalNamed} outcomes for ${title}`}
                  className={cn('text-primary-text hover:underline', FOCUS_RING)}
                >
                  All <span className="font-mono tabular-nums">{entry.totalNamed}</span> outcomes
                </MarketLink>{' '}
                ·{' '}
              </>
            )}
            <span className="whitespace-nowrap">Deployer: {venueLabel(first.venue)}</span>
          </div>
          <MarketFlags markets={entryMembers(entry)} gap={largestGap(outcomes)} className="mt-1" />
        </div>
      </div>
      <div className="min-w-0 max-lg:col-span-2">
        {shown.map((outcome) => (
          <Quote
            key={outcome.key}
            title={title}
            outcome={outcome}
            points={outcome.mirrored ? undefined : sparklines?.series[outcome.marketId]}
            onOpenMarket={onOpenMarket}
          />
        ))}
      </div>
      <div className="flex justify-between max-lg:col-span-2 font-mono text-sm tabular-nums lg:block lg:text-right">
        <span className="text-fg-2">{formatUsdVolume(entryVolume(entry))}</span>
        <span className="block whitespace-nowrap text-fg-3" title={closes.full ?? undefined}>
          {closes.when}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-pressed={watched}
        aria-label={watched ? `Stop watching ${watchName}` : `Watch ${watchName}`}
        title={
          watched
            ? `Watching ${watch.names !== '' ? watch.names : 'this market'}. Click to stop.`
            : `Watch ${watch.names !== '' ? watch.names : 'this market'}`
        }
        onClick={() => (watched ? onUnwatch(watch.toggle) : onToggleWatch(lead.marketId))}
        className={cn('shrink-0 max-lg:col-start-2 max-lg:row-start-1 max-lg:justify-self-end', watched && 'text-primary-text')}
      >
        <Star className="size-4" fill={watched ? 'currentColor' : 'none'} aria-hidden="true" />
      </Button>
    </article>
  )
}

export const quoteGrid = 'grid grid-cols-[minmax(0,1fr)_70px_76px_52px_103px] items-center gap-2'

function Quote({
  outcome,
  points,
  onOpenMarket,
  title,
}: {
  title: string
  outcome: FeaturedOutcome
  points: Sparklines['series'][string] | undefined
  onOpenMarket: (marketId: string) => void
}) {
  const multiple = payoutMultiple(outcome.ask)
  const venue = outcome.venue ? VENUE_FULL[outcome.venue] : ''
  const muted = outcome.unreliable || outcome.ask === null
  return (
    <MarketLink
      marketId={outcome.marketId}
      onOpenMarket={onOpenMarket}
      aria-label={`${outcome.label}, ${title}, ${outcome.ask !== null ? `ask ${formatAsk(outcome.ask)} on ${venue}` : outcome.unreliable ? 'no usable book' : 'no usable ask'}, open market`}
      aria-description={`${multiple === null ? '' : `Pays ${formatMultiple(multiple)}. `}${outcome.change === null ? '' : `24h move ${formatChange(outcome.change)}. `}${outcome.comparableNote ?? ''}`}
      className={cn(
        quoteGrid,
        'min-h-6 rounded-control text-right text-sm hover:bg-raised max-lg:grid-cols-[minmax(0,1fr)_72px_54px_110px]',
        FOCUS_RING,
      )}
    >
      <span className="text-left text-base leading-[1.5] text-fg-2 wrap-anywhere" title={outcome.label}>
        {outcome.label}
      </span>
      <span className="hidden justify-end text-fg-4 lg:flex">
        {points && points.length >= 2 ? (
          <Sparkline points={points} label="7-day trend" tone={muted ? 'neutral' : 'trend'} width={70} height={22} />
        ) : (
          !outcome.mirrored && '—'
        )}
      </span>
      {outcome.change !== null ? (
        <ChangeValue change={outcome.change} className={muted ? 'text-fg-3' : undefined} />
      ) : (
        <span className="text-fg-4">—</span>
      )}
      <span className="font-mono text-fg-3 tabular-nums">{multiple !== null ? formatMultiple(multiple) : '—'}</span>
      <AskValue
        ask={outcome.ask}
        venue={outcome.venue}
        compared={outcome.compared}
        comparableNote={outcome.comparableNote}
        at={outcome.askAt}
        unreliable={outcome.unreliable}
        className="justify-end text-base text-fg [&_.font-mono]:font-bold"
      />
    </MarketLink>
  )
}
