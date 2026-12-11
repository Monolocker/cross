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

// Positions (M6, decision 4a): each number its own column, prices in ¢
// to two decimals, dollars to the cent, PnL signed in up/down colors.
// Values at the mark; PnL before the closing fee. Value is the one sort.
function PositionsTable({ rows, outcomes, descending, onToggleSort, onSell }: PositionsTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow>
            <TableHead>Outcome</TableHead>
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
                    <span className="line-clamp-2 font-medium text-fg">{name}</span>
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
                  </div>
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
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export default PositionsTable
