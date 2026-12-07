import type { MouseEvent } from 'react'
import { Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { cn } from '@/lib/utils'
import { venueLabel } from '../../features/markets/discovery'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'
import type { Sparklines } from '../../types/sparkline'
import type { ElsewhereEntry } from '../../types/venue'
import { VENUE_FULL } from '../../features/markets/crossVenue'
import { SERIES_COLORS } from '../charts/series'
import Sparkline from '../charts/Sparkline'
import AskValue from '../market/AskValue'
import ChangeValue from '../market/ChangeValue'
import GapBadge from '../market/GapBadge'
import { formatAsk } from '../market/askFormat'
import MarketLink from '../market/MarketLink'
import { entryTitle, entryVolume, featuredOutcomes, formatMultiple, payoutMultiple, type FeaturedOutcome } from './featured'
import { isSurfaceClick } from './panelClick'

const TREND_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

const FOCUS_RING =
  'outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary'

export interface MarketCardProps {
  entry: ListEntry
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  sparklines: Sparklines | undefined
  now: number
  watchedIds: ReadonlySet<string>
  onToggleWatch: (marketId: string) => void
  onOpenMarket: (marketId: string) => void
}

// One market in a Discover bucket (M2c), after Hyperliquid's outcome
// cards in our terms: prices in cents, "Pays" before fees, no trade
// buttons (M4). A click anywhere opens the market's lead outcome; an
// outcome row opens that outcome.
export default function MarketCard({
  entry,
  elsewhereByMarket,
  sparklines,
  now,
  watchedIds,
  onToggleWatch,
  onOpenMarket,
}: MarketCardProps) {
  const first = entryMembers(entry)[0]
  const { outcomes } = featuredOutcomes(entry, elsewhereByMarket)
  const lead = outcomes[0]
  if (first === undefined || lead === undefined) return null

  const title = entryTitle(entry)
  const closes = closesLabel(first, now)
  // A Yes/No market has one line worth drawing, so its card shows the
  // price and its 7-day trend; games and questions list their outcomes.
  const trendCard = entry.kind === 'market' && !(outcomes[1]?.charted ?? false)
  const watched = watchedIds.has(lead.marketId)
  // Name what the star watches: for a question, its lead outcome.
  const watchName = entry.kind === 'question' ? `${lead.label}, ${title}` : title
  // The flags the table shows per row, for the card as a whole (D-F2):
  // a lookalike title or a wide book on any outcome it lists, and the
  // largest price gap across linked venues (D-F3).
  const members = entryMembers(entry)
  const lookalike = members.some((market) => market.lookalikes.length > 0)
  const wide = members.some((market) => market.book?.quality === 'wide')
  const gaps = outcomes.map((outcome) => outcome.gap).filter((gap): gap is number => gap !== null)
  const gap = gaps.length > 0 ? Math.max(...gaps) : null

  function handleSurfaceClick(event: MouseEvent<HTMLElement>) {
    if (isSurfaceClick(event)) onOpenMarket(lead.marketId)
  }

  return (
    <Panel
      aria-label={title}
      onClick={handleSurfaceClick}
      className="flex min-w-0 cursor-pointer flex-col transition-colors duration-100 hover:border-line-strong"
    >
      <header className="flex items-start gap-2 px-4 pt-3">
        <h3 className="line-clamp-2 min-w-0 flex-1 pt-1 text-base font-semibold text-fg" title={title}>
          <MarketLink
            marketId={lead.marketId}
            onOpenMarket={onOpenMarket}
            className={cn('cursor-pointer rounded-control text-left hover:underline', FOCUS_RING)}
          >
            {title}
          </MarketLink>
        </h3>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-pressed={watched}
          aria-label={watched ? `Stop watching ${watchName}` : `Watch ${watchName}`}
          title={watched ? 'Watching. Click to stop.' : 'Watch'}
          onClick={() => onToggleWatch(lead.marketId)}
          className={cn('-mr-2 shrink-0', watched && 'text-primary-text')}
        >
          <Star className="size-4" fill={watched ? 'currentColor' : 'none'} aria-hidden="true" />
        </Button>
      </header>

      {(lookalike || wide || gap !== null) && (
        <div className="flex flex-wrap items-center gap-1.5 px-4 pt-2 text-sm text-fg-3">
          {gap !== null && (
            <span className="inline-flex items-center gap-1" title="Dearest minus cheapest Yes ask across linked venues">
              Gap <GapBadge gap={gap} />
            </span>
          )}
          {lookalike && (
            <Badge variant="warn" title="Another market has this title with different rules">
              Lookalike
            </Badge>
          )}
          {wide && (
            <Badge variant="warn" title="Bid and ask are 2–10¢ apart">
              Wide spread
            </Badge>
          )}
        </div>
      )}

      <div className="flex-1 px-4 py-3">
        {trendCard ? (
          <TrendBody outcome={lead} points={sparklines?.series[lead.marketId]} buckets={sparklines?.points} />
        ) : (
          <>
            <OutcomeRows outcomes={outcomes} onOpenMarket={onOpenMarket} />
            {entry.kind === 'question' && entry.totalNamed > outcomes.length && (
              <p className="mt-2 text-sm text-fg-3">
                All <span className="font-mono tabular-nums">{entry.totalNamed}</span> outcomes on the market page
              </p>
            )}
          </>
        )}
      </div>

      {/* Wraps rather than truncates: every part of it is a fact. */}
      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t border-line-soft px-4 py-2 text-sm text-fg-3">
        <span>
          <span className="font-mono tabular-nums">{formatUsdVolume(entryVolume(entry))}</span> vol 24h · Deployer:{' '}
          {venueLabel(first.venue)}
        </span>
        <span>
          closes{' '}
          <span className="font-mono tabular-nums" title={closes.full ?? undefined}>
            {closes.when}
          </span>
        </span>
      </footer>
    </Panel>
  )
}

// Up to three outcomes: name, a price bar in the outcome's series color
// (as on the featured chart), the payout multiple and the Yes ask.
function OutcomeRows({ outcomes, onOpenMarket }: { outcomes: FeaturedOutcome[]; onOpenMarket: (marketId: string) => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {outcomes.map((outcome, index) => {
        const multiple = payoutMultiple(outcome.ask)
        return (
          <li key={outcome.key}>
            <MarketLink
              marketId={outcome.marketId}
              onOpenMarket={onOpenMarket}
              aria-label={`${outcome.label}, ${outcome.ask !== null ? `Yes ask ${formatAsk(outcome.ask)}${outcome.venue !== null && outcome.venue !== 'hyperliquid' ? ` on ${VENUE_FULL[outcome.venue]}` : ''}` : outcome.unreliable ? 'no usable book' : 'no usable ask'}, open market`}
              className={cn(
                'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-control py-1 text-left',
                'group/row',
                FOCUS_RING,
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-fg-2 group-hover/row:text-fg">{outcome.label}</span>
                <span className="mt-1 block h-0.5 w-full rounded-full bg-line-soft">
                  {outcome.ask !== null && (
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(outcome.ask * 100, 2)}%`,
                        backgroundColor: SERIES_COLORS[index] ?? 'var(--color-fg-3)',
                      }}
                    />
                  )}
                </span>
              </span>
              <span className="font-mono text-sm text-fg-3 tabular-nums">
                {multiple !== null ? formatMultiple(multiple) : ''}
              </span>
              {outcome.ask !== null ? (
                <AskValue
                  ask={outcome.ask}
                  venue={outcome.venue}
                  comparableNote={outcome.comparableNote}
                  unreliable={outcome.unreliable}
                  className="min-w-16 justify-end rounded-control border border-line px-2 py-1 text-right text-fg group-hover/row:border-line-strong"
                />
              ) : (
                <AskValue ask={null} venue={null} comparableNote={null} unreliable={outcome.unreliable} className="text-right" />
              )}
            </MarketLink>
          </li>
        )
      })}
    </ul>
  )
}

// A Yes/No market: the Yes ask, what it pays, its 24h move and the
// 7-day trend.
function TrendBody({
  outcome,
  points,
  buckets,
}: {
  outcome: FeaturedOutcome
  points: Sparklines['series'][string] | undefined
  buckets: number | undefined
}) {
  const multiple = payoutMultiple(outcome.ask)
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-fg-3">{outcome.label} ask</span>
        {outcome.ask !== null || outcome.unreliable ? (
          <AskValue
            ask={outcome.ask}
            venue={outcome.venue}
            comparableNote={outcome.comparableNote}
            unreliable={outcome.unreliable}
            className={outcome.ask !== null ? 'text-lg font-semibold text-fg' : 'py-1'}
          />
        ) : (
          <span className="text-lg font-semibold text-fg-4">—</span>
        )}
        <span className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-3">
          {multiple !== null && (
            <span>
              Pays <span className="font-mono tabular-nums">{formatMultiple(multiple)}</span>
            </span>
          )}
          {outcome.change !== null && (
            <span className="flex items-center gap-1">
              {/* With no usable ask the move means little: shown, but muted. */}
              <ChangeValue change={outcome.change} className={outcome.unreliable || outcome.ask === null ? 'text-fg-3' : undefined} /> 24h
            </span>
          )}
        </span>
      </div>
      {points !== undefined && points.length >= 2 ? (
        <Sparkline
          points={points}
          windowMs={TREND_WINDOW_MS}
          buckets={buckets ?? points.length}
          label="7-day trend"
          tone={outcome.unreliable ? 'neutral' : 'trend'}
          width={128}
          height={44}
        />
      ) : (
        <span className="text-sm text-fg-4">No 7d trend yet</span>
      )}
    </div>
  )
}
