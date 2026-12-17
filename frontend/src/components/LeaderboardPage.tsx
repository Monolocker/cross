import { ArrowDown, ArrowUp } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Panel } from '@/components/ui/panel'
import { HelpTip } from '@/components/ui/help-tip'
import { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useLeaderboard } from '../api/queries'
import { formatUsdVolume } from '../features/markets/discoverView'
import { traderHref } from '../features/trader/url'
import type { LeaderboardRow, LeaderboardWindow } from '../types/leaderboard'
import { formatTime } from '../utils/format'
import AddressChip from './AddressChip'
import RowsSkeleton from './RowsSkeleton'
import TraderSearch from './leaderboard/TraderSearch'
import WindowSwitch from './leaderboard/WindowSwitch'
import { rankMove, rankMoveText, type RankMove } from './leaderboard/rankMove'
import { tone, TONE_TEXT, usd } from './portfolio/format'

const COLUMNS = 10

// Markets with a result that ended up; "—" before any result.
function winRate(row: LeaderboardRow): string {
  const decided = row.wins + row.losses
  return decided === 0 ? '—' : `${Math.round((row.wins / decided) * 100)}%`
}

// A signed amount in its up/down color.
function Pnl({ value, className }: { value: number; className?: string }) {
  return <span className={cn('font-mono tabular-nums', TONE_TEXT[tone(value)], className)}>{usd(value, true)}</span>
}

// The arrow beside a rank (owner's request, M7): green up, red down, by
// how many places since 24 hours earlier. No change is a faint dash;
// a trader not ranked then is "New". The words are in the tooltip and
// for screen readers.
function Move({ move }: { move: RankMove }) {
  if (move.kind === 'unknown') return null
  const text = rankMoveText(move)
  let mark
  if (move.kind === 'up' || move.kind === 'down') {
    const Arrow = move.kind === 'up' ? ArrowUp : ArrowDown
    mark = (
      <span
        className={cn(
          'inline-flex items-center gap-0.5 font-mono text-sm tabular-nums',
          move.kind === 'up' ? 'text-up-text' : 'text-down-text',
        )}
      >
        <Arrow className="size-3.5" aria-hidden="true" strokeWidth={2.5} />
        {move.places}
      </span>
    )
  } else if (move.kind === 'same') {
    mark = <span className="font-mono text-sm text-fg-4">–</span>
  } else {
    mark = <span className="text-xs font-medium text-fg-3">New</span>
  }
  return (
    <Tooltip content={`${text}, 24 hours earlier in this window`}>
      {/* Not a tab stop (100 rows): screen readers get the words, the
          pointer gets the tooltip. */}
      <span className="inline-flex min-w-9 justify-start">
        {mark}
        <span className="sr-only">{text}</span>
      </span>
    </Tooltip>
  )
}

// Where the net PnL came from, as one sum (M7 decision 4). Conversions
// (merges, splits, negations) are Hyperliquid's own accounting and can be
// large, so they are shown rather than folded silently into one number.
function RowDetails({ row }: { row: LeaderboardRow }) {
  const open = row.markets - row.wins - row.losses
  return (
    <div className="flex flex-col gap-1 py-1 text-sm text-fg-3">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span>Trading</span> <Pnl value={row.tradingPnl} />
        <span>+ Settlements</span> <Pnl value={row.settlementPnl} />
        <span>+ Conversions</span> <Pnl value={row.conversionPnl} />
        <span>− Fees</span> <span className="font-mono text-fg-2 tabular-nums">{usd(row.fees)}</span>
        <span>= Net</span> <Pnl value={row.netPnl} className="font-semibold" />
      </p>
      <p>
        Markets: <span className="font-mono tabular-nums">{row.wins}</span> won ·{' '}
        <span className="font-mono tabular-nums">{row.losses}</span> lost · <span className="font-mono tabular-nums">{open}</span>{' '}
        with nothing realized yet
      </p>
    </div>
  )
}

interface LeaderboardPageProps {
  timeWindow: LeaderboardWindow
  onWindowChange: (timeWindow: LeaderboardWindow) => void
  onSelectTrader: (address: string) => void
}

// The Leaderboard (M7): header with the window switch, the counts in a
// stat strip, the ranked table (all 100 rows under a sticky header,
// decision 2) with each rank's move since 24 hours earlier, and what the
// numbers do and do not cover in the rail.
function LeaderboardPage({ timeWindow, onWindowChange, onSelectTrader }: LeaderboardPageProps) {
  const leaderboard = useLeaderboard(timeWindow)
  // One expanded row at a time, remembered by address, so it stays open
  // when the row moves after a refresh.
  const [expanded, setExpanded] = useState<string | null>(null)

  const data = leaderboard.data
  const updated = formatTime(data?.generatedAt ?? null)
  const since = formatTime(data?.movementSince ?? null)
  const hasMovement = data?.movementSince != null
  const failed = leaderboard.isError && data === undefined

  let body
  if (leaderboard.isPending) {
    body = <RowsSkeleton label="Loading the leaderboard…" />
  } else if (failed) {
    body = (
      <div className="p-4">
        <Callout variant="error" role="alert" title="Leaderboard unavailable">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{leaderboard.error.message}</span>
            <Button size="sm" variant="secondary" onClick={() => void leaderboard.refetch()}>
              Retry
            </Button>
          </div>
        </Callout>
      </div>
    )
  } else if (data === undefined || data.rows.length === 0) {
    body = <EmptyState title="No ranked traders yet">No trader has complete outcome fills in this window yet.</EmptyState>
  } else {
    body = (
      // While a new window loads, the previous table stays on screen,
      // dimmed (keepPreviousData), instead of a blank page.
      <div className={cn('max-lg:overflow-x-auto', leaderboard.isPlaceholderData && 'opacity-stale transition-opacity')}>
        <Table className="min-w-[920px]">
          <TableHeader>
            <TableRow>
              <TableHead numeric className="w-12">
                #
              </TableHead>
              <TableHead className="w-24">
                <span className="sr-only">Move since 24 hours earlier</span>
                <span aria-hidden="true">24h move</span>
              </TableHead>
              <TableHead>Trader</TableHead>
              <SortableHead numeric sorted="descending">
                Net PnL
              </SortableHead>
              <TableHead numeric>Volume</TableHead>
              <TableHead numeric>Fees</TableHead>
              <TableHead numeric>Markets</TableHead>
              <TableHead numeric>W–L</TableHead>
              <TableHead numeric>Win rate</TableHead>
              <TableHead numeric>
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.rows.map((row, index) => {
              const isOpen = expanded === row.address
              const rank = index + 1
              const detailsId = `lb-details-${row.address}`
              return (
                <Fragment key={row.address}>
                  <TableRow className={cn('group hover:bg-row-hover', isOpen && 'border-b-0 bg-row-hover')}>
                    <TableCell numeric className={rank <= 3 ? 'font-semibold text-fg' : 'text-fg-3'}>
                      {rank}
                    </TableCell>
                    <TableCell>
                      <Move move={rankMove(rank, row.previousRank, hasMovement)} />
                    </TableCell>
                    <TableCell>
                      <AddressChip
                        address={row.address}
                        href={traderHref({ address: row.address, window: timeWindow })}
                        onOpen={onSelectTrader}
                        quiet
                      />
                    </TableCell>
                    <TableCell numeric>
                      <Pnl value={row.netPnl} className="font-semibold" />
                    </TableCell>
                    <TableCell numeric className="text-fg-2">
                      {formatUsdVolume(row.volume)}
                    </TableCell>
                    <TableCell numeric className="text-fg-2">
                      {usd(row.fees)}
                    </TableCell>
                    <TableCell numeric className="text-fg-2">
                      {row.markets}
                    </TableCell>
                    <TableCell numeric className="text-fg-2">
                      {row.wins}–{row.losses}
                    </TableCell>
                    <TableCell numeric>{winRate(row)}</TableCell>
                    <TableCell numeric>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="w-16 rounded-panel bg-transparent font-sans text-fg-2"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? detailsId : undefined}
                        aria-label={`${isOpen ? 'Hide' : 'Show'} details for ${row.address}`}
                        onClick={() => setExpanded(isOpen ? null : row.address)}
                      >
                        {isOpen ? 'Hide' : 'Details'}
                      </Button>
                    </TableCell>
                  </TableRow>
                  {isOpen && (
                    <TableRow id={detailsId} className="bg-row-hover">
                      <TableCell colSpan={2} aria-hidden="true" />
                      <TableCell colSpan={COLUMNS - 2} className="pt-0">
                        <RowDetails row={row} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-page flex-col gap-4 px-6 pt-4 pb-10">
      <PageHeader
        title="Leaderboard"
        subtitle="Realized PnL after fees on HIP-4 markets"
        className="grid gap-3 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,760px)] lg:gap-6"
        actions={
          <div className="grid w-full items-start gap-3 sm:grid-cols-[minmax(0,1fr)_22rem] sm:gap-6">
            <TraderSearch onSelectTrader={onSelectTrader} />
            <WindowSwitch value={timeWindow} onChange={onWindowChange} windowStart={data?.windowStart} shownWindow={data?.window} />
          </div>
        }
      />
      <Panel aria-label="Ranked traders" className="overflow-clip">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 text-sm text-fg-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-medium text-fg">
              <span className="font-mono tabular-nums">{data?.tradersRanked.toLocaleString('en-US') ?? '—'}</span> ranked
            </span>
            <span>
              <span className="font-mono text-fg-2 tabular-nums">{data?.tradersExcluded.toLocaleString('en-US') ?? '—'}</span>{' '}
              excluded
            </span>
            <span>
              <span className="font-mono text-fg-2 tabular-nums">{data?.tradersKnown.toLocaleString('en-US') ?? '—'}</span>{' '}
              discovered
            </span>
            <span>
              <span className="font-mono text-fg-2 tabular-nums">{data?.tradersPending.toLocaleString('en-US') ?? '—'}</span>{' '}
              pending
            </span>
            <HelpTip label="How traders are ranked" side="bottom">
              Cross discovers traders from HIP-4 fills. Pending histories have yet to load. Incomplete histories are excluded.
              Rank uses realized PnL after fees for the selected period. Open positions, spot and perpetuals are excluded. A
              positive net result for a market counts as a win. Open an address for the full trader dashboard.
            </HelpTip>
          </div>
          {since && (
            <div className="flex flex-wrap items-center gap-x-1">
              <span>Rank change since</span>
              <span className="font-mono text-fg-2 tabular-nums">{since.utc}</span>
              {since.local && <span className="font-mono tabular-nums">({since.local})</span>}
              <HelpTip label="How 24h movement works" side="bottom">
                Each arrow shows places gained or lost against the same ranking window 24 hours earlier. A dash means no change.
                New means the trader was outside the rankings then.
              </HelpTip>
            </div>
          )}
        </div>
        {body}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-sm text-fg-3">
            {data.rows.length > 0 && (
              <span>
                Top <span className="font-mono tabular-nums">{data.rows.length}</span> of{' '}
                <span className="font-mono tabular-nums">{data.tradersRanked.toLocaleString('en-US')}</span> ranked traders
              </span>
            )}
            {updated && (
              <span>
                Updated <span className="font-mono text-fg-2 tabular-nums">{updated.utc}</span>
                {updated.local && <span className="font-mono tabular-nums"> ({updated.local})</span>}
              </span>
            )}
          </div>
        )}
      </Panel>
    </div>
  )
}

export default LeaderboardPage
