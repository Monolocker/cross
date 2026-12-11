import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Panel } from '@/components/ui/panel'
import { Stat } from '@/components/ui/stat'
import { StatStrip } from '@/components/ui/stat-strip'
import { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useDeployers } from '../api/queries'
import { categoryLabel, venueLabel } from '../features/markets/discovery'
import { formatUsdVolume } from '../features/markets/discoverView'
import type { DeployerStats, QualityCounts } from '../types/deployer'
import { formatTime, shortAddress } from '../utils/format'
import RowsSkeleton from './RowsSkeleton'
import { DEFAULT_DEPLOYER_ORDER, firstDirection, sortDeployers, type DeployerOrder, type DeployerSort } from './deployers/sortDeployers'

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
    <span className="flex h-1.5 w-full max-w-40 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
      {QUALITY.map(({ key, swatch }) =>
        quality[key] > 0 ? <span key={key} className={cn('h-full', swatch)} style={{ width: `${(quality[key] / total) * 100}%` }} /> : null,
      )}
    </span>
  )
}

function DeployerRow({ stats, isActive, onSelect }: { stats: DeployerStats; isActive: boolean; onSelect: (venue: string) => void }) {
  const label = venueLabel(stats.venue)
  const legend = QUALITY.filter(({ key }) => stats.bookQuality[key] > 0)
    .map(({ key, label: name }) => `${stats.bookQuality[key]} ${name}`)
    .join(' · ')
  // Largest categories first; three is enough for a row.
  const categories = Object.entries(stats.categories)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
  const nextEvent = formatTime(stats.nextEventAt)

  return (
    // The whole row shows this deployer's markets in Discover (20.1b).
    // The name is the real button, so the keyboard reaches it; its click
    // bubbles up to the row's handler.
    <TableRow
      className={cn('cursor-pointer hover:bg-row-hover', isActive && 'bg-primary-soft hover:bg-primary-soft')}
      onClick={() => onSelect(stats.venue)}
    >
      <TableCell className="py-2">
        <div className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            className="w-fit cursor-pointer rounded-control text-left font-medium text-fg underline-offset-4 hover:text-primary-text hover:underline"
            aria-label={`Show ${label} markets in Discover`}
          >
            {label}
          </button>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-3">
            <span className="font-mono tabular-nums" title={stats.address ?? undefined}>
              {stats.address !== null ? shortAddress(stats.address) : 'protocol'}
            </span>
            {stats.operatorCount > 1 && <span>· {stats.operatorCount} operators</span>}
            {isActive && <Badge variant="selected">Filtering Discover</Badge>}
          </span>
        </div>
      </TableCell>
      <TableCell numeric>{stats.marketCount}</TableCell>
      <TableCell numeric className="text-fg-2">
        {stats.questionCount}
      </TableCell>
      <TableCell numeric>{formatUsdVolume(stats.volume24h)}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <QualityBar quality={stats.bookQuality} total={stats.marketCount} />
          <span className="text-sm whitespace-nowrap text-fg-3">{legend === '' ? '—' : legend}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {categories.map(([name, count]) => (
            <Badge key={name}>
              {categoryLabel(name)} <span className="font-mono text-fg tabular-nums">{count}</span>
            </Badge>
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
      <TableCell>
        {stats.topMarketQuestion === null ? (
          <span className="text-fg-3">—</span>
        ) : (
          <span className="line-clamp-2 max-w-[36ch] text-sm text-fg-2" title={stats.topMarketQuestion}>
            {stats.topMarketQuestion}
          </span>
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
      <div className="max-xl:overflow-x-auto">
        <Table className="min-w-[1080px]">
          <TableHeader>
            <TableRow>
              <TableHead>Deployer</TableHead>
              {head('markets', 'Markets')}
              <TableHead numeric>Questions</TableHead>
              {head('volume', 'Vol 24h')}
              <TableHead>Book quality</TableHead>
              <TableHead>Top categories</TableHead>
              {head('next', 'Next event')}
              <TableHead>Busiest market</TableHead>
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
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pt-6 pb-10">
      <PageHeader title="Deployers" subtitle="Who lists HIP-4 markets. Choose one to see its markets in Discover." />

      <StatStrip label="Deployer totals">
        <Stat label="Deployers" value={loaded ? rows.length : '—'} />
        <Stat label="Open markets" value={loaded ? markets : '—'} />
        <Stat label="Questions" value={loaded ? questions : '—'} />
        <Stat label="Volume · 24h" value={loaded ? formatUsdVolume(volume) : '—'} />
      </StatStrip>

      <Panel aria-label="Deployers" className="overflow-clip">
        {body}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-sm text-fg-3">
          <span>Book quality, by each market's spread at the last check:</span>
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
              <span tabIndex={0} className="inline-flex items-center gap-1.5 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary">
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
