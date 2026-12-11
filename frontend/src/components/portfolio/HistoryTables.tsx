import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cents, dollars, outcomeName, sideLabel } from '../../features/trading/account'
import type { OutcomeFill, OutcomeOrderRecord } from '../../features/trading/history'
import type { TestnetOutcome } from '../../features/trading/testnetMarkets'
import { DirectionBadge, OutcomeName, TimeCell } from './cells'
import { contracts, filledOfSize, priceCents, statusLabel, statusVariant, tone, TONE_TEXT, usd } from './format'

interface TableProps<T> {
  rows: T[] // already filtered, newest first
  outcomes: TestnetOutcome[] | undefined
}

// Trade history (M6): your outcome fills, newest first. Closed PnL is
// before fees, as Hyperliquid reports it.
export function TradeHistoryTable({ rows, outcomes }: TableProps<OutcomeFill>) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[960px]">
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Outcome</TableHead>
            <TableHead>Trade</TableHead>
            <TableHead numeric>Price</TableHead>
            <TableHead numeric>Contracts</TableHead>
            <TableHead numeric>Value</TableHead>
            <TableHead numeric>Fee</TableHead>
            <TableHead numeric>Closed PnL</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((fill) => {
            const closed = Number(fill.closedPnl)
            const fee = Number(fill.fee)
            return (
              <TableRow key={`${fill.tid ?? fill.oid}-${fill.time}`} className="hover:bg-row-hover">
                <TableCell className="py-2">
                  <TimeCell ms={fill.time} />
                </TableCell>
                <TableCell>
                  <OutcomeName name={outcomeName(fill.outcomeId, outcomes)} />
                </TableCell>
                <TableCell>
                  <DirectionBadge
                    isBuy={fill.isBuy}
                    side={sideLabel(fill, outcomes)}
                    note={fill.crossed === null ? undefined : fill.crossed ? 'Taker' : 'Maker'}
                  />
                </TableCell>
                <TableCell numeric>
                  <span title={cents(Number(fill.px))}>{priceCents(Number(fill.px))}</span>
                </TableCell>
                <TableCell numeric>{contracts(fill.sz)}</TableCell>
                <TableCell numeric>{usd(Number(fill.px) * Number(fill.sz))}</TableCell>
                <TableCell numeric className="text-fg-2">
                  {fill.feeToken === '' || fill.feeToken === 'USDC' ? (
                    <span title={`${fill.fee} ${fill.feeToken}`.trim()}>{usd(fee)}</span>
                  ) : (
                    `${fill.fee} ${fill.feeToken}`
                  )}
                </TableCell>
                <TableCell numeric className={TONE_TEXT[tone(closed)]}>
                  <span title={Number.isFinite(closed) ? dollars(closed, true) : undefined}>
                    {Number.isFinite(closed) && Math.abs(closed) >= 0.005 ? usd(closed, true) : '—'}
                  </span>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

// Order history (M6): every outcome order and how it ended, newest first.
export function OrderHistoryTable({ rows, outcomes }: TableProps<OutcomeOrderRecord>) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[960px]">
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Outcome</TableHead>
            <TableHead>Order</TableHead>
            <TableHead numeric>Limit</TableHead>
            <TableHead numeric>Filled / size</TableHead>
            <TableHead>Status</TableHead>
            <TableHead numeric>Order ID</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((order) => (
            <TableRow key={`${order.oid}-${order.time}`} className="hover:bg-row-hover">
              <TableCell className="py-2">
                <TimeCell ms={order.time} />
              </TableCell>
              <TableCell>
                <OutcomeName name={outcomeName(order.outcomeId, outcomes)} />
              </TableCell>
              <TableCell>
                <DirectionBadge
                  isBuy={order.isBuy}
                  side={sideLabel(order, outcomes)}
                  note={[order.orderType, order.tif?.toUpperCase()].filter(Boolean).join(' · ')}
                />
              </TableCell>
              <TableCell numeric>
                <span title={cents(Number(order.limitPx))}>{priceCents(Number(order.limitPx))}</span>
              </TableCell>
              <TableCell numeric className="text-fg-2">
                {filledOfSize(order.origSz, order.remainingSz)}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
              </TableCell>
              <TableCell numeric className="text-sm text-fg-3">
                {order.oid}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
