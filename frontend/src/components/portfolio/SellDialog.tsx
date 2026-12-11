import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cents, dollars, outcomeName, sideLabel } from '../../features/trading/account'
import { readAgent } from '../../features/trading/agentStore'
import type { Network } from '../../features/trading/client'
import { placeOrder } from '../../features/trading/orders'
import type { OutcomePosition } from '../../features/trading/positions'
import { refreshAfterTrade } from '../../features/trading/queries'
import type { TestnetOutcome } from '../../features/trading/testnetMarkets'
import { checkTicket, describeOrderResult, estimateFill, SUGGESTED_SLIPPAGE, type BookTop } from '../../features/trading/ticket'
import { walletErrorMessage } from '../../features/wallet/eip1193'
import { clockTime } from '../market/clock'
import NetworkBadge from '../shell/NetworkBadge'
import { contracts, priceCents, usd } from './format'
import { SELL_OUTCOME_BADGE, sellOutcome, thrownOutcome, type SellOutcome } from './sellResult'

interface SellResult {
  key: string
  label: string | null // "{outcome} · {side}"; null for a dialog-wide line
  outcome: SellOutcome
  message: string
}

export interface Closing {
  positions: OutcomePosition[]
  books: Map<string, BookTop | null> | null // null while loading
  fetchedAt: number | null
  error: string | null
}

interface SellDialogProps {
  network: Network
  master: string
  outcomes: TestnetOutcome[] | undefined
  closing: Closing
  slippage: string
  onSlippage: (value: string) => void
  onRefresh: () => void
  onDone: () => void
}

// Sell / Close All (Milestone 29.1; a dialog since M6, decision 2a).
// Each position becomes a market sell (an IOC limit at best bid −
// slippage, the ticket's own rules) of what is available. The books are
// fetched when this opens and held still until Refresh, so the orders
// shown are exactly the orders the Sell button signs. Focus starts on
// Cancel; Esc closes, except while orders are being sent.
function SellDialog({ network, master, outcomes, closing, slippage, onSlippage, onRefresh, onDone }: SellDialogProps) {
  const queryClient = useQueryClient()
  const [sending, setSending] = useState(false)
  const [results, setResults] = useState<SellResult[] | null>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (results !== null) doneRef.current?.focus()
  }, [results])

  const lines = closing.positions.map((position) => {
    const book = closing.books?.get(position.coin) ?? null
    const check = closing.books === null
      ? null
      : checkTicket(
          {
            outcomeId: position.outcomeId,
            side: position.side,
            isBuy: false,
            kind: 'market',
            price: '',
            size: String(position.available),
            tif: 'Ioc',
            slippage,
          },
          book,
          { availableUsdc: null, heldContracts: position.available },
        )
    const estimate = book !== null && check?.price != null
      ? estimateFill(book, false, position.available, Number(check.price))
      : null
    return { position, check, estimate, name: outcomeName(position.outcomeId, outcomes), side: sideLabel(position, outcomes) }
  })
  const ready = lines.filter((line) => line.check?.action != null)

  async function confirm() {
    const agent = readAgent(network, master)
    if (agent === null) {
      setResults([{ key: 'no-key', label: null, outcome: 'not-sent', message: 'Approve a trading key in Settings first. Nothing was sent.' }])
      return
    }
    setSending(true)
    const messages: SellResult[] = []
    for (const line of ready) {
      const label = `${line.name} · ${line.side}`
      try {
        const result = await placeOrder(network, agent, line.check!.action!)
        messages.push({
          key: line.position.coin,
          label,
          outcome: sellOutcome(result, line.position.available),
          message: describeOrderResult(result, String(line.position.available), network.name),
        })
      } catch (exc) {
        messages.push({ key: line.position.coin, label, outcome: thrownOutcome(exc), message: walletErrorMessage(exc) })
      }
    }
    setResults(messages)
    setSending(false)
    refreshAfterTrade(queryClient, network)
  }

  const count = closing.positions.length
  const title = count === 1 ? 'Sell position' : `Close ${count} positions`
  const bookTime = closing.fetchedAt === null ? null : clockTime(new Date(closing.fetchedAt).toISOString())

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !sending) onDone()
      }}
    >
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          cancelRef.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          if (sending) event.preventDefault()
        }}
        // A stray click on the scrim never throws the orders away.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {count === 1 ? 'A market sell' : 'A market sell each'} of what is available, at the bids.
            </DialogDescription>
          </div>
          <NetworkBadge network={network} />
        </div>

        {results === null ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-line py-2 text-sm text-fg-3">
              <span aria-live="polite">
                {bookTime === null ? (
                  'Fetching books…'
                ) : (
                  <>
                    Books as of <span className="font-mono text-fg-2 tabular-nums">{bookTime.utc}</span>{' '}
                    <span className="font-mono tabular-nums">({bookTime.local})</span>
                  </>
                )}
              </span>
              <Button size="sm" variant="ghost" disabled={sending} onClick={onRefresh}>
                <RefreshCw aria-hidden="true" />
                Refresh
              </Button>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="sell-slippage" className="text-sm text-fg-3">
                Slippage (−)
              </label>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Input
                  id="sell-slippage"
                  inputMode="decimal"
                  className="w-24 font-mono tabular-nums"
                  value={slippage}
                  placeholder={String(SUGGESTED_SLIPPAGE)}
                  disabled={sending}
                  aria-describedby="sell-slippage-hint"
                  onChange={(event) => onSlippage(event.target.value.trim())}
                />
                {slippage !== String(SUGGESTED_SLIPPAGE) && (
                  <Button variant="link" size="sm" className="h-auto" disabled={sending} onClick={() => onSlippage(String(SUGGESTED_SLIPPAGE))}>
                    Use −{SUGGESTED_SLIPPAGE}
                  </Button>
                )}
              </div>
              <p id="sell-slippage-hint" className="text-sm text-fg-3">
                You sell at the bids; slippage only caps how far below the best bid a fill may go.
              </p>
            </div>

            {closing.error !== null && (
              <Callout variant="error" role="alert">
                Could not fetch the books: {closing.error}
              </Callout>
            )}

            <ul className="flex flex-col divide-y divide-line-soft rounded-control border border-line" aria-label="Orders to send">
              {lines.map(({ position, check, estimate, name, side }) => (
                <li key={position.coin} className="flex flex-col gap-0.5 px-3 py-2">
                  <span className="text-base text-fg">
                    Sell <span className="font-mono tabular-nums">{contracts(position.available)}</span> {side}
                    <span className="text-fg-3"> · {name}</span>
                  </span>
                  {check === null ? (
                    <span className="text-sm text-fg-3">Pricing…</span>
                  ) : check.action !== null && check.price !== null ? (
                    <span className="text-sm text-fg-3">
                      No worse than{' '}
                      <span className="font-mono text-fg tabular-nums" title={cents(Number(check.price))}>
                        {priceCents(Number(check.price))}
                      </span>
                      {estimate?.averagePx != null && (
                        <>
                          {' · the book fills '}
                          <span className="font-mono tabular-nums">{contracts(estimate.filled)}</span>
                          {' at about '}
                          <span className="font-mono tabular-nums">{priceCents(estimate.averagePx)}</span>
                        </>
                      )}
                      {check.notional !== null && (
                        <>
                          {' · receives at least '}
                          <span className="font-mono text-fg tabular-nums" title={dollars(check.notional)}>
                            {usd(check.notional)}
                          </span>
                          {' before fees'}
                        </>
                      )}
                    </span>
                  ) : (
                    // Before a slippage is typed this is a prompt, not a failure.
                    <span className={slippage === '' ? 'text-sm text-fg-3' : 'text-sm text-down-text'}>{check.errors.join(' ')}</span>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <ul role="status" className="flex flex-col divide-y divide-line-soft rounded-control border border-line">
            {results.map(({ key, label, outcome, message }) => (
              <li key={key} className="flex flex-col gap-1 px-3 py-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Badge variant={SELL_OUTCOME_BADGE[outcome].variant}>{SELL_OUTCOME_BADGE[outcome].label}</Badge>
                  {label !== null && <span className="text-base text-fg">{label}</span>}
                </span>
                <span className="text-sm text-fg-2">{message}</span>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          {results === null ? (
            <>
              <Button ref={cancelRef} variant="secondary" disabled={sending} onClick={onDone}>
                Cancel
              </Button>
              <Button variant="sell" disabled={sending || ready.length === 0} onClick={() => void confirm()}>
                {sending ? 'Sending…' : ready.length === 0 ? `Sell on ${network.name}` : `Sell ${ready.length} on ${network.name}`}
              </Button>
            </>
          ) : (
            <Button ref={doneRef} variant="secondary" onClick={onDone}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default SellDialog
