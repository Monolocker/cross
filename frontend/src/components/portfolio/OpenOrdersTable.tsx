import { useQueryClient } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cents, outcomeName, sideLabel } from '../../features/trading/account'
import { readAgent } from '../../features/trading/agentStore'
import type { Network } from '../../features/trading/client'
import type { OutcomeCoin } from '../../features/trading/history'
import { cancelOrder, type OpenOutcomeOrder } from '../../features/trading/orders'
import { refreshAfterTrade } from '../../features/trading/queries'
import type { TestnetOutcome } from '../../features/trading/testnetMarkets'
import { walletErrorMessage } from '../../features/wallet/eip1193'
import { DirectionBadge, OutcomeName, TimeCell } from './cells'
import { contracts, filledOfSize, priceCents, usd } from './format'

export type OpenOrderRow = OpenOutcomeOrder & OutcomeCoin

interface OpenOrdersTableProps {
  network: Network
  master: string
  rows: OpenOrderRow[]
  outcomes: TestnetOutcome[] | undefined
}

interface CancelState {
  status: 'canceling' | 'canceled' | 'failed'
  message: string | null
  // "Sell 100 No · France — 2026 World Cup champion at 78.00¢", for the
  // line that stays once the order has left the list.
  order: string
}

// Open orders (M6, decision 3a): one-click Cancel per row, each row with
// its own "Canceling…" state and result. A canceled order leaves the list
// at the next refresh; its result stays in a status line under the table.
function OpenOrdersTable({ network, master, rows, outcomes }: OpenOrdersTableProps) {
  const queryClient = useQueryClient()
  const [cancels, setCancels] = useState<Map<number, CancelState>>(new Map())
  // The latest result, for screen readers (the visible one sits under its row).
  const [announcement, setAnnouncement] = useState('')

  function update(oid: number, state: CancelState) {
    setCancels((current) => new Map(current).set(oid, state))
    if (state.status === 'canceled') setAnnouncement(`Canceled: ${state.order}.`)
    if (state.status === 'failed') setAnnouncement(`Not canceled: ${state.order}. ${state.message ?? ''}`)
  }

  async function cancel(order: OpenOrderRow) {
    const current = cancels.get(order.oid)?.status
    if (current === 'canceling' || current === 'canceled') return
    const words = `${order.isBuy ? 'Buy' : 'Sell'} ${contracts(order.sz)} ${sideLabel(order, outcomes)} · ${outcomeName(order.outcomeId, outcomes)} at ${priceCents(Number(order.limitPx))}`
    const agent = readAgent(network, master)
    if (agent === null) {
      update(order.oid, { status: 'failed', message: 'Approve a trading key in Settings to cancel.', order: words })
      return
    }
    update(order.oid, { status: 'canceling', message: null, order: words })
    try {
      const refused = await cancelOrder(network, agent, order.asset, order.oid)
      update(order.oid, refused === null
        ? { status: 'canceled', message: null, order: words }
        : { status: 'failed', message: `Cancel refused: ${refused}`, order: words })
    } catch (exc) {
      update(order.oid, { status: 'failed', message: walletErrorMessage(exc), order: words })
    } finally {
      refreshAfterTrade(queryClient, network)
    }
  }

  const listed = new Set(rows.map((row) => row.oid))
  const gone = [...cancels.entries()].filter(([oid, state]) => !listed.has(oid) && state.status === 'canceled')

  return (
    <>
      <div className="overflow-x-auto">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow>
              <TableHead>Outcome</TableHead>
              <TableHead>Order</TableHead>
              <TableHead numeric>Limit</TableHead>
              <TableHead numeric>Filled / size</TableHead>
              <TableHead numeric>Value</TableHead>
              <TableHead>Placed</TableHead>
              <TableHead numeric>
                <span className="sr-only">Cancel</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((order) => {
              const state = cancels.get(order.oid)
              const busy = state?.status === 'canceling'
              const name = outcomeName(order.outcomeId, outcomes)
              const action = busy ? 'Canceling…' : state?.status === 'canceled' ? 'Canceled' : 'Cancel'
              return (
                <Fragment key={order.oid}>
                  <TableRow className={state?.status === 'failed' ? 'border-0' : 'hover:bg-row-hover'}>
                    <TableCell className="py-2">
                      <OutcomeName name={name} />
                    </TableCell>
                    <TableCell>
                      <DirectionBadge isBuy={order.isBuy} side={sideLabel(order, outcomes)} note="Limit" />
                    </TableCell>
                    <TableCell numeric>
                      <span title={cents(Number(order.limitPx))}>{priceCents(Number(order.limitPx))}</span>
                    </TableCell>
                    <TableCell numeric className="text-fg-2">
                      {filledOfSize(order.origSz, order.sz)}
                    </TableCell>
                    <TableCell numeric>{usd(Number(order.limitPx) * Number(order.sz))}</TableCell>
                    <TableCell>
                      <TimeCell ms={order.timestamp} />
                    </TableCell>
                    <TableCell numeric className="w-px">
                      <Button
                        size="sm"
                        variant="secondary"
                        // aria-disabled, not disabled: the button keeps keyboard
                        // focus while its cancel runs and after it lands.
                        aria-disabled={busy || state?.status === 'canceled'}
                        className="font-sans aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                        aria-label={`${action}: ${order.isBuy ? 'buy' : 'sell'} ${sideLabel(order, outcomes)} · ${name}`}
                        onClick={() => void cancel(order)}
                      >
                        {action}
                      </Button>
                    </TableCell>
                  </TableRow>
                  {state?.status === 'failed' && (
                    <TableRow>
                      <TableCell colSpan={7} className="pt-0 pb-2 text-right font-sans text-sm text-down-text">
                        Not canceled: {state.message}
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {gone.length > 0 && (
        <Callout role="status" className="mx-4 my-3">
          {gone.map(([oid, state]) => (
            <p key={oid}>Canceled: {state.order}.</p>
          ))}
        </Callout>
      )}
    </>
  )
}

export default OpenOrdersTable
