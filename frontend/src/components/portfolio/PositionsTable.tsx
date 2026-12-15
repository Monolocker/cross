import { ArrowDown, ArrowUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SortableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cents, dollars, outcomeName, sideLabel, type PositionRow } from '../../features/trading/account'
import type { OutcomePosition } from '../../features/trading/positions'
import type { TestnetOutcome } from '../../features/trading/testnetMarkets'
import { contracts, percent, priceCents, tone, TONE_TEXT, usd } from './format'

interface PositionsTableProps {
  rows: PositionRow[] // already filtered and sorted
  outcomes: TestnetOutcome[] | undefined
  descending: boolean
  onToggleSort: () => void
  onSell: (positions: OutcomePosition[]) => void // opens the dialog; nothing is sent from here
}

// A rounded figure with its exact value (3 or 5 decimals) on hover.
function Exact({ shown, exact, className }: { shown: string; exact: string | null; className?: string }) {
  if (exact === null || exact === shown) return <span className={className}>{shown}</span>
  return (
    <Tooltip content={<span className="font-mono tabular-nums">{exact}</span>}>
      <span className={className}>{shown}</span>
    </Tooltip>
  )
}

function SellButton({ row, name, outcomes, onSell }: { row: PositionRow; name: string; outcomes: TestnetOutcome[] | undefined; onSell: PositionsTableProps['onSell'] }) {
  return (
    <Button
      size="sm"
      variant="secondary"
      className="font-sans text-down-text"
      disabled={row.available <= 0}
      title={row.available <= 0 ? 'All contracts are on hold for open sells' : undefined}
      aria-label={`Sell ${sideLabel(row, outcomes)} · ${name}`}
      onClick={() => onSell([row])}
    >
      Sell
    </Button>
  )
}

// Side, size and hold under the outcome's name (both layouts).
function Holding({ row, outcomes }: { row: PositionRow; outcomes: TestnetOutcome[] | undefined }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-3">
      <Badge>{sideLabel(row, outcomes)}</Badge>
      <span>
        <span className="font-mono tabular-nums">{contracts(row.total)}</span> contracts
      </span>
      {row.hold > 0 && (
        <span>
          · <span className="font-mono tabular-nums">{contracts(row.hold)}</span> on hold for open sells
        </span>
      )}
    </span>
  )
}

// Positions (M6, decision 4a): each number its own column, prices in ¢
// to two decimals, dollars to the cent, PnL signed in up/down colors.
// Values at the mark; PnL before the closing fee. Value is the one sort.
// Below 640px (PF-1) each position is a stacked row instead: name and
// Sell, then Value and PnL, then entry, mark and cost, so a phone sees
// the numbers that matter without scrolling sideways.
function PositionsTable({ rows, outcomes, descending, onToggleSort, onSell }: PositionsTableProps) {
  const SortArrow = descending ? ArrowDown : ArrowUp
  return (
    <>
      <div className="sm:hidden">
        <div className="flex items-center justify-end border-b border-line px-3 py-1.5">
          <Button
            size="sm"
            variant="ghost"
            className="h-auto px-1 py-0.5 text-xs font-medium tracking-[0.04em] uppercase text-fg-3"
            onClick={onToggleSort}
            aria-label={descending ? 'Sorted by value, largest first. Sort smallest first' : 'Sorted by value, smallest first. Sort largest first'}
          >
            Value
            <SortArrow aria-hidden="true" />
          </Button>
        </div>
        <ul className="flex flex-col divide-y divide-line-soft" aria-label="Positions">
          {rows.map((row) => {
            const name = outcomeName(row.outcomeId, outcomes)
            const pnlTone = tone(row.pnl)
            return (
              <li key={row.coin} className="flex flex-col gap-2 px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium text-fg wrap-anywhere">{name}</span>
                    <Holding row={row} outcomes={outcomes} />
                  </div>
                  <SellButton row={row} name={name} outcomes={outcomes} onSell={onSell} />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <div className="flex flex-col">
                    <dt className="text-xs font-medium tracking-[0.04em] uppercase text-fg-3">Value</dt>
                    <dd className="font-mono text-base text-fg tabular-nums">{usd(row.value)}</dd>
                  </div>
                  <div className="flex flex-col items-end">
                    <dt className="text-xs font-medium tracking-[0.04em] uppercase text-fg-3">PnL</dt>
                    <dd className={`font-mono text-base tabular-nums ${TONE_TEXT[pnlTone]}`}>
                      {usd(row.pnl, true)}
                      {row.roe !== null && <span className="text-sm"> {percent(row.roe)}</span>}
                    </dd>
                  </div>
                </dl>
                <p className="text-sm text-fg-3">
                  Avg entry <span className="font-mono text-fg-2 tabular-nums">{priceCents(row.averageEntry)}</span>
                  {' · '}Mark <span className="font-mono text-fg-2 tabular-nums">{priceCents(row.mark)}</span>
                  {' · '}Cost <span className="font-mono text-fg-2 tabular-nums">{usd(row.entryNtl)}</span>
                </p>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <Table className="min-w-[960px]">
          <TableHeader>
            <TableRow>
              <TableHead>Outcome</TableHead>
              <TableHead numeric>Available</TableHead>
              <TableHead numeric title="Contracts reserved for open sell orders">On hold</TableHead>
              <TableHead numeric>Avg entry</TableHead>
              <TableHead numeric>Mark</TableHead>
              <TableHead numeric>Cost</TableHead>
              <SortableHead
                numeric
                sorted={descending ? 'descending' : 'ascending'}
                onSort={onToggleSort}
                title={descending ? 'Sort by value, smallest first' : 'Sort by value, largest first'}
              >
                Value
              </SortableHead>
              <TableHead numeric>PnL</TableHead>
              <TableHead numeric>
                <span className="sr-only">Sell</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const name = outcomeName(row.outcomeId, outcomes)
              const pnlTone = tone(row.pnl)
              return (
                <TableRow key={row.coin} className="hover:bg-row-hover">
                  <TableCell className="py-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="font-medium text-fg wrap-anywhere">{name}</span>
                      <span className="flex items-center gap-2 text-sm text-fg-3">
                        <span className="font-medium text-fg-2">{sideLabel(row, outcomes)}</span>
                        <span><span className="font-mono tabular-nums">{contracts(row.total)}</span> contracts</span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell numeric>{contracts(row.available)}</TableCell>
                  <TableCell numeric className={row.hold > 0 ? 'text-fg-2' : 'text-fg-4'}>
                    {contracts(row.hold)}
                    <span className="sr-only"> reserved for open sells</span>
                  </TableCell>
                  <TableCell numeric className="text-fg-2">
                    <Exact shown={priceCents(row.averageEntry)} exact={row.averageEntry === null ? null : cents(row.averageEntry)} />
                  </TableCell>
                  <TableCell numeric>
                    <Exact shown={priceCents(row.mark)} exact={row.mark === null ? null : cents(row.mark)} />
                  </TableCell>
                  <TableCell numeric className="text-fg-2">
                    <Exact shown={usd(row.entryNtl)} exact={row.entryNtl === null ? null : dollars(row.entryNtl)} />
                  </TableCell>
                  <TableCell numeric className="text-fg">
                    <Exact shown={usd(row.value)} exact={row.value === null ? null : dollars(row.value)} />
                  </TableCell>
                  <TableCell numeric className={TONE_TEXT[pnlTone]}>
                    <div className="flex flex-col items-end">
                      <Exact shown={usd(row.pnl, true)} exact={row.pnl === null ? null : dollars(row.pnl, true)} />
                      {row.roe !== null && <span className="text-sm">{percent(row.roe)}</span>}
                    </div>
                  </TableCell>
                  <TableCell numeric>
                    <SellButton row={row} name={name} outcomes={outcomes} onSell={onSell} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </>
  )
}

export default PositionsTable
