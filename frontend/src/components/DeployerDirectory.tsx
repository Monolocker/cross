import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel } from '@/components/ui/panel'
import { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useDeployers } from '../api/queries'
import { categoryLabel, venueLabel } from '../features/markets/discovery'
import { formatUsdVolume } from '../features/markets/discoverView'
import type { DeployerStats, QualityCounts } from '../types/deployer'
import { formatTime, shortAddress } from '../utils/format'
import RowsSkeleton from './RowsSkeleton'
import {
  DEFAULT_DEPLOYER_ORDER,
  firstDirection,
  sortDeployers,
  type DeployerOrder,
  type DeployerSort,
} from './deployers/sortDeployers'

// The 18.3 book-quality classes, in the bar's order. Color is the
// status a class means (good, warning, critical, not known); the counts
// in words sit under every bar, so it is never color alone.
const QUALITY: { key: keyof QualityCounts; label: string; swatch: string }[] = [
  { key: 'tight', label: 'tight', swatch: 'bg-up' },
  { key: 'wide', label: 'wide', swatch: 'bg-warn' },
  { key: 'unreliable', label: 'unreliable', swatch: 'bg-down' },
  { key: 'unknown', label: 'unchecked', swatch: 'bg-fg-4' },
]

// One bar split into the classes, each segment as wide as its share of
// the deployer's markets, with a 2px surface gap between segments.
function QualityBar({ quality, total }: { quality: QualityCounts; total: number }) {
  if (total === 0) return null
  return (
    <span className="flex h-2 w-full gap-0.5 overflow-hidden rounded-control" aria-hidden="true">
      {QUALITY.map(({ key, swatch }) =>
        quality[key] > 0 ? (
          <span key={key} className={cn('h-full min-w-0.5', swatch)} style={{ width: `${(quality[key] / total) * 100}%` }} />
        ) : null,
      )}
    </span>
  )
}

function DeployerRow({
  stats,
  isActive,
  onSelect,
}: {
  stats: DeployerStats
  isActive: boolean
  onSelect: (venue: string) => void
}) {
  const label = venueLabel(stats.venue)
  const categories = Object.entries(stats.categories)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
  const nextEvent = formatTime(stats.nextEventAt)

  return (
    // The whole row shows this deployer's markets in Discover (20.1b).
    // The name is the real button, so the keyboard reaches it; its click
    // bubbles up to the row's handler.
    <TableRow
      className={cn('group cursor-pointer hover:bg-row-hover', isActive && 'bg-primary-soft hover:bg-primary-soft')}
      onClick={() => onSelect(stats.venue)}
    >
      <TableCell className="py-4">
        <div className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-control text-left font-semibold text-fg group-hover:text-primary-text focus-visible:text-primary-text"
            aria-label={`Show ${label} markets in Discover`}
          >
            {label}
            <ArrowUpRight aria-hidden="true" className="size-3.5 text-fg-3 group-hover:text-primary-text" />
          </button>
          <span className="flex flex-col items-start gap-1 text-sm text-fg-3">
            <span className="font-mono tabular-nums" title={stats.address ?? undefined}>
              {stats.address !== null ? shortAddress(stats.address) : 'protocol'}
            </span>
            {stats.operatorCount > 1 && (
              <span>
                <span className="font-mono tabular-nums">{stats.operatorCount}</span> operators
              </span>
            )}
            {isActive && <Badge variant="selected">Filtering Discover</Badge>}
          </span>
        </div>
      </TableCell>
      <TableCell numeric className="font-semibold">
        {formatUsdVolume(stats.volume24h)}
      </TableCell>
      <TableCell numeric>{stats.marketCount}</TableCell>
      <TableCell numeric className="text-fg-2">
        {stats.questionCount}
      </TableCell>
      <TableCell className="w-[22%] min-w-44 px-2 xl:w-[27%] xl:min-w-56 xl:px-4">
        <div className="flex flex-col gap-2">
          <QualityBar quality={stats.bookQuality} total={stats.marketCount} />
          <span className="flex flex-wrap gap-x-2 gap-y-1 text-sm text-fg-3">
            {stats.marketCount === 0
              ? '—'
              : QUALITY.map(
                  ({ key, label }) =>
                    stats.bookQuality[key] > 0 && (
                      <span className="whitespace-nowrap" key={key}>
                        <span className="font-mono text-fg-2 tabular-nums">{stats.bookQuality[key]}</span> {label}
                      </span>
                    ),
                )}
          </span>
        </div>
      </TableCell>
      <TableCell>
        {stats.topMarketQuestion === null ? (
          <span className="text-fg-3">—</span>
        ) : (
          <span className="block max-w-[36ch] text-pretty text-fg-2 wrap-anywhere" title={stats.topMarketQuestion}>
            {stats.topMarketQuestion}
          </span>
        )}
      </TableCell>
      <TableCell className="max-w-40">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {categories.map(([name, count]) => (
            <span className="text-sm whitespace-nowrap text-fg-3" key={name}>
              {categoryLabel(name)} <span className="font-mono text-fg tabular-nums">{count}</span>
            </span>
          ))}
        </div>
      </TableCell>
      <TableCell numeric>
        {nextEvent === null ? (
          <span className="text-fg-3">—</span>
        ) : (
          <div className="flex flex-col items-end text-sm">
            <span className="text-fg-2">{nextEvent.utc}</span>
            {nextEvent.local !== null && <span className="text-fg-3">{nextEvent.local}</span>}
          </div>
        )}
      </TableCell>
    </TableRow>
  )
}

const SORT_TITLES: Record<DeployerSort, [string, string]> = {
  // [when descending, when ascending]: what a click does next.
  markets: ['Sort by markets, fewest first', 'Sort by markets, most first'],
  volume: ['Sort by 24h volume, smallest first', 'Sort by 24h volume, largest first'],
  next: ['Sort by next event, soonest first', 'Sort by next event, latest first'],
}

interface DeployerDirectoryProps {
  activeVenue: string | null
  onSelectVenue: (venue: string) => void
}

// The Deployers page (20.1a; M7 decision 8): who lists HIP-4 markets, as
// one sortable table. Choosing a deployer filters Discover.
function DeployerDirectory({ activeVenue, onSelectVenue }: DeployerDirectoryProps) {
  const deployers = useDeployers()
  const [order, setOrder] = useState<DeployerOrder>(DEFAULT_DEPLOYER_ORDER)
  const rows = deployers.data ?? []
  const markets = rows.reduce((total, stats) => total + stats.marketCount, 0)
  const questions = rows.reduce((total, stats) => total + stats.questionCount, 0)
  const volume = rows.reduce((total, stats) => total + stats.volume24h, 0)
  const loaded = deployers.data !== undefined
  const sorted = sortDeployers(rows, order)

  function sortBy(key: DeployerSort) {
    setOrder(order.key === key ? { key, descending: !order.descending } : { key, descending: firstDirection(key) })
  }

  function head(key: DeployerSort, label: string) {
    const active = order.key === key
    return (
      <SortableHead
        numeric
        sorted={active ? (order.descending ? 'descending' : 'ascending') : null}
        showSortHint
        onSort={() => sortBy(key)}
        title={active ? SORT_TITLES[key][order.descending ? 0 : 1] : SORT_TITLES[key][firstDirection(key) ? 1 : 0]}
      >
        {label}
      </SortableHead>
    )
  }

  let body
  if (deployers.isPending) {
    body = <RowsSkeleton label="Loading deployers…" rows={6} />
  } else if (deployers.isError) {
    body = (
      <div className="p-4">
        <Callout variant="error" role="alert" title="Deployers unavailable">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{deployers.error.message}</span>
            <Button size="sm" variant="secondary" onClick={() => void deployers.refetch()}>
              Retry
            </Button>
          </div>
        </Callout>
      </div>
    )
  } else if (rows.length === 0) {
    body = <EmptyState title="No deployers right now">No deployer has an open market at the moment.</EmptyState>
  } else {
    body = (
      <div className="relative max-xl:overflow-x-auto">
        <p className="sticky left-0 px-4 py-2 text-sm text-fg-3 lg:hidden">Scroll for book quality and next event →</p>
        <Table className="min-w-[960px] xl:min-w-[1080px]">
          <TableHeader>
            <TableRow>
              <TableHead>Deployer</TableHead>
              {head('volume', 'Vol 24h')}
              {head('markets', 'Markets')}
              <TableHead numeric>Questions</TableHead>
              <TableHead className="px-2 xl:px-4">Book quality</TableHead>
              <TableHead>Busiest market</TableHead>
              <TableHead>Top categories</TableHead>
              {head('next', 'Next event')}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((stats) => (
              <DeployerRow
                key={stats.venue === '' ? '(hyperliquid)' : stats.venue}
                stats={stats}
                isActive={stats.venue === activeVenue}
                onSelect={onSelectVenue}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-page flex-col gap-4 px-6 pt-4 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Deployers</h1>
          <p className="mt-1 text-sm text-fg-3">Select a deployer to view its HIP-4 markets in Discover.</p>
        </div>
        <dl aria-label="Deployer totals" className="flex flex-wrap gap-x-5 gap-y-2 sm:gap-x-8 sm:text-right">
          {[
            ['Deployers', rows.length],
            ['Open markets', markets],
            ['Questions', questions],
            ['24h volume', formatUsdVolume(volume)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-fg-3">{label}</dt>
              <dd className="font-mono text-lg font-medium tabular-nums">{loaded ? value : '—'}</dd>
            </div>
          ))}
        </dl>
      </header>
      <Panel aria-label="Deployers" className="overflow-clip">
        {body}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-sm text-fg-3">
          <span>Spread at last check</span>
          {QUALITY.map(({ key, label, swatch }) => (
            <Tooltip
              key={key}
              content={
                {
                  tight: 'Spread 2¢ or less',
                  wide: 'Spread over 2¢, up to 10¢',
                  unreliable: 'Spread over 10¢, or an empty or one-sided book',
                  unknown: 'Not checked yet',
                }[key]
              }
            >
              <span
                tabIndex={0}
                className="inline-flex items-center gap-1.5 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className={cn('size-2 rounded-full', swatch)} aria-hidden="true" />
                {label}
              </span>
            </Tooltip>
          ))}
        </div>
      </Panel>
    </div>
  )
}

export default DeployerDirectory
