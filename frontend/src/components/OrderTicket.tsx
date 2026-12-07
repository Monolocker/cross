import { useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { OrderAction } from '../features/trading/actions'
import { readAgent } from '../features/trading/agentStore'
import type { Network } from '../features/trading/client'
import { placeOrder } from '../features/trading/orders'
import { refreshAfterTrade, useAvailableBalances, useBookTop, useOutcomeVolumes, useTestnetOutcomes } from '../features/trading/queries'
import { searchOutcomes, trendingOutcomes } from '../features/trading/testnetMarkets'
import { checkTicket, describeOrderResult, SUGGESTED_SLIPPAGE, type OrderKind, type TicketTif } from '../features/trading/ticket'
import { walletErrorMessage } from '../features/wallet/eip1193'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'
import TicketSafeguards from './ticket/TicketSafeguards'
import { orderSentence, priceInCents } from './ticket/orderText'

// A labelled field: the label above, a hint under (DESIGN.md, Inputs).
function Field({ label, hint, children }: { label: string; hint?: string | null; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm text-fg-3">
      {label}
      {children}
      <span className="min-h-5 font-mono text-sm text-fg-3 tabular-nums">{hint ?? ''}</span>
    </label>
  )
}

interface OrderTicketProps {
  network: Network
  master: string
}

// Milestone 27.5/27.6: the testnet order ticket. It reads testnet
// markets and balances straight from Hyperliquid, checks the order and
// shows the exact action. Review, then Send: the trading key signs THAT
// action and it goes to testnet. Testnet funds have no value.
// 28.0b: market orders (an IOC limit priced from the book) and your
// positions, whose Close button fills this ticket with a market sell.
// M4: rebuilt on the design system, with the safeguards beside the form
// and the reviewed order stated in words before it is signed. The order
// logic is unchanged.
function OrderTicket({ network, master }: OrderTicketProps) {
  const queryClient = useQueryClient()
  const listId = useId()
  const outcomes = useTestnetOutcomes()
  const volumes = useOutcomeVolumes(network)
  const balances = useAvailableBalances(network, master)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)  // the search box has focus
  // The highlighted result (M4 audit P0): arrow keys move it, Enter picks it.
  const [active, setActive] = useState(0)
  // Where focus goes after Review, Back or Send (M4 audit P1): the
  // control that was pressed unmounts, so focus would fall to <body>.
  const focusNext = useRef<'confirm' | 'review' | 'result' | null>(null)
  const confirmRef = useRef<HTMLDivElement>(null)
  const reviewRef = useRef<HTMLButtonElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [side, setSide] = useState<0 | 1>(0)
  const [isBuy, setIsBuy] = useState(true)
  const [kind, setKind] = useState<OrderKind>('limit')
  const [price, setPrice] = useState('')
  const [size, setSize] = useState('')
  const [tif, setTif] = useState<TicketTif>('Gtc')
  // Empty until the user chooses: the ticket suggests 0.05 but does not 
  // pick it for the user. Kept across orders once chosen 
  const [slippage, setSlippage] = useState('')
  const [reviewed, setReviewed] = useState<OrderAction | null>(null)  // what Send will sign
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)

  const selected = outcomes.data?.find((outcome) => outcome.id === selectedId) ?? null
  const encoding = selected === null ? null : 10 * selected.id + side
  const book = useBookTop(network, encoding === null ? null : `#${encoding}`)
  // Typing searches; an empty, focused box shows the busiest outcomes.
  const trending = query.trim() === ''
  const matches = useMemo(() => {
    if (outcomes.data === undefined) {
      return []
    }
    if (!trending) {
      return searchOutcomes(outcomes.data, query)
    }
    return volumes.data === undefined ? [] : trendingOutcomes(outcomes.data, volumes.data)
  }, [outcomes.data, volumes.data, query, trending])
  const showList = searching && matches.length > 0
  const activeIndex = Math.min(active, matches.length - 1)
  const optionId = (id: number) => `${listId}-option-${id}`
  const activeOption = showList && activeIndex >= 0 ? matches[activeIndex] : undefined

  const availableUsdc = balances.data?.get('USDC') ?? (balances.data === undefined ? null : 0)
  const heldContracts = encoding === null || balances.data === undefined ? null : balances.data.get(`+${encoding}`) ?? 0
  const check = selected === null
    ? null
    : checkTicket(
        { outcomeId: selected.id, side, isBuy, kind, price, size, tif, slippage },
        book.data ?? null,
        { availableUsdc, heldContracts },
      )

  // The confirmation shows only while the inputs still build exactly the
  // reviewed action, so what you confirm is what is signed. A market
  // order's price follows the book: if the best price moves, the
  // confirmation closes and the new price must be reviewed.
  const confirming = reviewed !== null && check !== null && check.action !== null
    && JSON.stringify(reviewed) === JSON.stringify(check.action)

  // Move focus once the control it should land on has rendered.
  useEffect(() => {
    const target = focusNext.current
    if (target === 'confirm' && confirming) confirmRef.current?.focus()
    else if (target === 'review' && !confirming) reviewRef.current?.focus()
    else if (target === 'result' && !sending) resultRef.current?.focus()
    else return
    focusNext.current = null
  }, [confirming, sending, sendResult, sendError])

  // Keep the highlighted result in view as the arrow keys move it.
  useEffect(() => {
    if (activeOption !== undefined) document.getElementById(optionId(activeOption.id))?.scrollIntoView({ block: 'nearest' })
  })

  async function send() {
    if (reviewed === null) {
      return
    }
    const agent = readAgent(network, master)
    if (agent === null) {
      setSendError('Approve a trading key in Settings first.')
      return
    }
    setSending(true)
    focusNext.current = 'result'
    setSendResult(null)
    setSendError(null)
    try {
      const requested = reviewed.orders[0].s
      const result = await placeOrder(network, agent, reviewed)
      setSendResult(describeOrderResult(result, requested, network.name))
      setReviewed(null)
      if (result.kind !== 'error') {
        setSize('')  // a stale size would raise errors against the new balance
      }
    } catch (exc) {
      setSendError(walletErrorMessage(exc))
    } finally {
      setSending(false)
      refreshAfterTrade(queryClient, network)
    }
  }

  function choose(id: number) {
    setSelectedId(id)
    setQuery('')
    setSearching(false)
    setActive(0)
    setSide(0)
    setPrice('')
  }

  // Clicking a quote means "this price": a limit order.
  function pickQuote(px: number | undefined) {
    if (px !== undefined) {
      setKind('limit')
      setPrice(String(px))
    }
  }

  function volumeLabel(id: number): string {
    const volume = volumes.data?.get(id)
    return volume === undefined ? '' : ` · 24h ${volume.toLocaleString(undefined, { maximumFractionDigits: 0 })} USDC`
  }

  const quoteClass =
    'rounded-control px-1 font-mono text-sm text-primary-text tabular-nums outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-primary'
  const sideName = selected?.sides[side] ?? ''

  return (
    <section aria-label={`${network.name} order ticket`} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="text-sm text-fg-3">
          Orders are real on {network.name}, with test funds. {network.name} outcomes are their own set, not the mainnet
          markets on Discover: search for one here.
        </p>

        <div className="relative">
          {/* An ARIA combobox (APG list autocomplete): focus stays in the
              box, the arrow keys move the highlighted result, Enter picks
              it, Esc closes the list. */}
          <Input
            type="text"
            role="combobox"
            aria-label={`Search ${network.name} outcomes`}
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={listId}
            aria-activedescendant={activeOption === undefined ? undefined : optionId(activeOption.id)}
            autoComplete="off"
            placeholder={outcomes.isPending ? `Loading ${network.name} outcomes…` : `Search ${network.name} outcomes`}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSearching(true)
              setActive(0)
            }}
            onFocus={() => setSearching(true)}
            onClick={() => setSearching(true)}
            onBlur={() => setSearching(false)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setSearching(false)
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                if (!showList) {
                  setSearching(true)
                  return
                }
                const step = event.key === 'ArrowDown' ? 1 : -1
                setActive((activeIndex + step + matches.length) % matches.length)
              } else if (event.key === 'Enter' && activeOption !== undefined) {
                event.preventDefault()
                choose(activeOption.id)
              }
            }}
          />
          {showList && (
            // preventDefault keeps focus in the search box, so a click on a
            // result lands before the box's blur hides the list.
            <div
              id={listId}
              className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-panel border border-line-strong bg-raised p-1 shadow-lg"
              onMouseDown={(event) => event.preventDefault()}
            >
              {trending && (
                <p className="px-2 py-1 text-sm text-fg-3" aria-hidden="true">
                  Trending on {network.name} (24h volume)
                </p>
              )}
              <ul role="listbox" aria-label={trending ? `Trending on ${network.name}` : `${network.name} outcomes`}>
                {matches.map((outcome, index) => (
                  // Options are not focusable: focus stays in the box and
                  // aria-activedescendant names the highlighted one.
                  <li
                    key={outcome.id}
                    id={optionId(outcome.id)}
                    role="option"
                    aria-selected={index === activeIndex}
                    onClick={() => choose(outcome.id)}
                    onMouseMove={() => setActive(index)}
                    className={cn(
                      'flex cursor-pointer flex-col items-start gap-0.5 rounded-control px-2 py-1.5',
                      index === activeIndex && 'bg-raised-2 outline-1 -outline-offset-1 outline-primary',
                    )}
                  >
                    <span className="text-base text-fg">{outcome.label}</span>
                    <span className="font-mono text-sm text-fg-3 tabular-nums">
                      #{outcome.id}
                      {outcome.detail !== '' && ` · ${outcome.detail}`}
                      {volumeLabel(outcome.id)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {outcomes.isError && (
          <Callout variant="error" role="alert">
            Could not load {network.name} outcomes from the backend: {outcomes.error.message}
          </Callout>
        )}
        {searching && trending && volumes.isSuccess && matches.length === 0 && (
          <p className="text-sm text-fg-3">
            {volumes.data.size === 0
              ? `${network.name} reported no 24h volumes for outcomes. Type to search.`
              : `No ${network.name} outcome has traded in the last 24 hours. Type to search.`}
          </p>
        )}

        {selected === null || check === null ? (
          <p className="text-sm text-fg-3">Pick an outcome to build an order.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-lg font-semibold text-fg">{selected.label}</p>
              <p className="font-mono text-sm text-fg-3 tabular-nums">
                outcome #{selected.id}
                {selected.detail !== '' && ` · ${selected.detail}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                aria-label="Side"
                value={String(side)}
                options={selected.sides.map((name, index) => ({ value: String(index), label: name }))}
                onValueChange={(value) => setSide(value === '1' ? 1 : 0)}
              />
              <SegmentedControl
                aria-label="Buy or sell"
                value={isBuy ? 'buy' : 'sell'}
                options={[
                  { value: 'buy', label: 'Buy' },
                  { value: 'sell', label: 'Sell' },
                ]}
                onValueChange={(value) => setIsBuy(value === 'buy')}
              />
              <SegmentedControl
                aria-label="Order type"
                value={kind}
                options={[
                  { value: 'limit', label: 'Limit', title: 'Rest at your price, or fill now (IOC)' },
                  { value: 'market', label: 'Market', title: 'Fill now from the book, up to your slippage' },
                ]}
                onValueChange={setKind}
              />
            </div>

            <p className="text-sm text-fg-3">
              {sideName} book:{' '}
              {book.data?.bestBid ? (
                <button
                  type="button"
                  className={quoteClass}
                  title={`Use ${book.data.bestBid.px} as the limit price`}
                  onClick={() => pickQuote(book.data?.bestBid?.px)}
                >
                  bid {priceInCents(String(book.data.bestBid.px)) ?? book.data.bestBid.px} × {book.data.bestBid.sz}
                </button>
              ) : (
                'no bids'
              )}
              {' · '}
              {book.data?.bestAsk ? (
                <button
                  type="button"
                  className={quoteClass}
                  title={`Use ${book.data.bestAsk.px} as the limit price`}
                  onClick={() => pickQuote(book.data?.bestAsk?.px)}
                >
                  ask {priceInCents(String(book.data.bestAsk.px)) ?? book.data.bestAsk.px} × {book.data.bestAsk.sz}
                </button>
              ) : (
                'no asks'
              )}
            </p>

            <div className="grid max-w-[640px] grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-3">
              {kind === 'limit' ? (
                <Field label="Price (0 to 1)" hint={priceInCents(price)}>
                  <Input
                    inputMode="decimal"
                    className="font-mono tabular-nums"
                    value={price}
                    onChange={(event) => setPrice(event.target.value.trim())}
                    placeholder="0.42"
                  />
                </Field>
              ) : (
                <>
                  <Field label={`Slippage (${isBuy ? '+' : '−'})`} hint={priceInCents(slippage)}>
                    <Input
                      inputMode="decimal"
                      className="font-mono tabular-nums"
                      value={slippage}
                      onChange={(event) => setSlippage(event.target.value.trim())}
                      placeholder={String(SUGGESTED_SLIPPAGE)}
                    />
                  </Field>
                  <Field label="Worst price" hint={check.price === null ? null : priceInCents(check.price)}>
                    <Input
                      readOnly
                      className="font-mono text-fg-2 tabular-nums"
                      value={check.price ?? '—'}
                      title={`Best ${isBuy ? 'ask +' : 'bid −'} slippage`}
                    />
                  </Field>
                </>
              )}
              <Field label="Contracts">
                <Input
                  inputMode="numeric"
                  className="font-mono tabular-nums"
                  value={size}
                  onChange={(event) => setSize(event.target.value.trim())}
                  placeholder="1"
                />
              </Field>
              {kind === 'limit' && (
                <div className="flex flex-col gap-1 text-sm text-fg-3">
                  <span>Time in force</span>
                  <SegmentedControl
                    aria-label="Time in force"
                    className="self-start"
                    value={tif}
                    options={[
                      { value: 'Gtc', label: 'GTC', title: 'Good till canceled: rests until filled or canceled' },
                      { value: 'Ioc', label: 'IOC', title: 'Immediate or cancel: fills now, the rest is canceled' },
                    ]}
                    onValueChange={setTif}
                  />
                </div>
              )}
            </div>

            {kind === 'market' && slippage !== String(SUGGESTED_SLIPPAGE) && (
              <p className="text-sm text-fg-3">
                You pay the book&apos;s prices; slippage caps how far a moving book may take you, at most {SUGGESTED_SLIPPAGE}{' '}
                from the best {isBuy ? 'ask' : 'bid'} (the price band).{' '}
                <Button variant="link" size="sm" className="h-auto" onClick={() => setSlippage(String(SUGGESTED_SLIPPAGE))}>
                  Use {isBuy ? '+' : '−'}
                  {SUGGESTED_SLIPPAGE}
                </Button>
              </p>
            )}

            <dl className="grid max-w-[640px] grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
              <div className="flex flex-col">
                <dt className="text-fg-3">Available</dt>
                <dd className="font-mono text-fg tabular-nums">{availableUsdc === null ? '…' : `${availableUsdc.toFixed(2)} USDC`}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-fg-3">You hold</dt>
                <dd className="font-mono text-fg tabular-nums">
                  {heldContracts === null ? '…' : heldContracts} {sideName}
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-fg-3">{kind === 'market' ? 'Value at worst price' : 'Order value'}</dt>
                <dd className="font-mono text-fg tabular-nums">{check.notional === null ? '—' : `${check.notional.toFixed(2)} USDC`}</dd>
              </div>
            </dl>

            {check.errors.length > 0 && (
              <Callout variant="error" role="alert" title="This order can't be sent yet">
                <ul className="mt-1 list-disc pl-4">
                  {check.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </Callout>
            )}
            {check.notes.length > 0 && (
              <Callout variant="info">
                {check.notes.length === 1 ? (
                  <p>{check.notes[0]}</p>
                ) : (
                  <ul className="list-disc pl-4">
                    {check.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                )}
              </Callout>
            )}
            {check.action !== null && (
              <details className="group rounded-control border border-line">
                <summary className="cursor-pointer px-3 py-2 text-sm text-fg-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary">
                  Exact action the trading key signs (POST {network.apiUrl}/exchange)
                </summary>
                <pre className="overflow-x-auto border-t border-line bg-bg-sunk px-3 py-2 font-mono text-sm text-fg-2">
                  {JSON.stringify(check.action, null, 2)}
                </pre>
              </details>
            )}

            {check.action !== null && !confirming && (
              <Button
                ref={reviewRef}
                variant="primary"
                size="lg"
                className="self-start"
                disabled={sending}
                onClick={() => {
                  focusNext.current = 'confirm'
                  setReviewed(check.action)
                }}
              >
                Review order
              </Button>
            )}
            {confirming && (
              <div
                ref={confirmRef}
                tabIndex={-1}
                role="group"
                aria-label="Confirm order"
                className="flex flex-col gap-3 rounded-control border border-warn-line bg-warn-soft px-3 py-3 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <p className="text-sm text-fg-2">
                  {network.name} · {selected.label}
                </p>
                <p className="-mt-2 text-base font-medium text-fg">
                  {orderSentence({
                    kind,
                    isBuy,
                    size,
                    sideName,
                    price: check.price ?? '',
                    tif,
                    notional: check.notional,
                  })}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant={isBuy ? 'buy' : 'sell'} size="lg" disabled={sending} onClick={() => void send()}>
                    {sending ? 'Sending…' : `Send to ${network.name}`}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    disabled={sending}
                    onClick={() => {
                      focusNext.current = 'review'
                      setReviewed(null)
                    }}
                  >
                    Back
                  </Button>
                </div>
              </div>
            )}
            {/* Focus lands here after Send: the buttons it came from are gone. */}
            <div
              ref={resultRef}
              tabIndex={-1}
              className={cn(
                'flex flex-col gap-2 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
                sendResult === null && sendError === null && 'hidden',
              )}
            >
              {sendResult !== null && (
                <p className="text-sm text-fg-2" role="status">
                  {sendResult}
                </p>
              )}
              {sendError !== null && (
                <Callout variant="error" role="alert">
                  {sendError}
                </Callout>
              )}
            </div>
          </div>
        )}
      </div>

      <TicketSafeguards
        network={network}
        master={master}
        className="self-start rounded-panel border border-line bg-bg-sunk/40 p-4"
      />
    </section>
  )
}

export default OrderTicket
