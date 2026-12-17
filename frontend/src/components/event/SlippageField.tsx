import { Popover } from 'radix-ui'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { EstimateTip } from './EstimateTip'
import { parseMaxSlippage } from './ticketEstimate'

interface Props {
  estimate: number | null
  maximum: number
  over: boolean
  onChange: (value: number) => void
}

export default function SlippageField({ estimate, maximum, over, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const value = parseMaxSlippage(draft)

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <EstimateTip label="Slippage">
          Average execution price compared to Hyperliquid mid price based on current orders
        </EstimateTip>
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            if (next) setDraft(maximum.toFixed(2))
            setOpen(next)
          }}
        >
          <Popover.Trigger asChild>
            <Button variant="link" size="sm" className={cn('ml-auto px-0 font-mono tabular-nums', over && 'text-down-text')}>
              <span className="sr-only">Edit maximum slippage. </span>
              Est: {estimate === null ? '—' : estimate.toFixed(2) + '%'} / Max: {maximum.toFixed(2)}%
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={6}
              collisionPadding={12}
              aria-label="Edit maximum slippage"
              className="z-50 w-72 max-w-[calc(100vw-2rem)] rounded-panel border border-line-strong bg-raised p-4 text-fg shadow-lg"
            >
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (value === null) return
                  onChange(value)
                  setOpen(false)
                }}
              >
                <label htmlFor="event-max-slippage" className="block font-medium">
                  Maximum slippage
                </label>
                <div className="relative">
                  <Input
                    id="event-max-slippage"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={draft}
                    onFocus={(event) => event.target.select()}
                    onChange={(event) => setDraft(event.target.value)}
                    aria-describedby="event-max-help"
                    aria-invalid={value === null}
                    className="bg-transparent pr-7 text-right font-mono tabular-nums"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-fg-3">%</span>
                </div>
                <p id="event-max-help" className={cn('text-sm', value === null ? 'text-down-text' : 'text-fg-3')}>
                  {value === null
                    ? 'Enter 0 to 100 with up to two decimal places.'
                    : 'Flags estimates above your maximum for this market. Testnet orders use separate limits.'}
                </p>
                <div className="flex justify-end gap-2">
                  <Popover.Close asChild>
                    <Button>Cancel</Button>
                  </Popover.Close>
                  <Button type="submit" variant="primary" disabled={value === null}>
                    Apply
                  </Button>
                </div>
              </form>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
      {over && (
        <p role="status" className="text-right text-sm text-down-text">
          Above your maximum
        </p>
      )}
    </div>
  )
}
