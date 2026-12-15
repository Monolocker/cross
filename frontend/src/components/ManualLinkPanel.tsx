import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useVenueLookup } from '../api/queries'
import { VENUE_NAMES } from '../features/markets/venues'
import type { OutcomeMarket } from '../types/market'
import type { Venue, VenueQuote } from '../types/venue'
import { formatTime } from '../utils/format'
import LinkConfirmForm from './LinkConfirmForm'
import RulesCompare from './links/RulesCompare'
import VenueSiteLink from './links/VenueSiteLink'
import { formatAsk } from './market/askFormat'
import CloseGapNote from './links/CloseGapNote'
import { byOpenFirst, closeGap, hyperliquidSides, isClosedQuote } from './links/linking'

const VENUES: Venue[] = ['polymarket', 'kalshi']

const HINTS: Record<Venue, string> = {
  polymarket: 'A polymarket.com link, a market id, or a few words',
  kalshi: 'A kalshi.com link or a ticker, such as KXFED-26DEC',
}

interface ManualLinkPanelProps {
  // This market: its id for the link, its sides for the pairing and its
  // times for the close-date check.
  market: OutcomeMarket
  linkedVenues: Venue[]
  ourRules: string | null
  // The venue to start on: a "Find on Kalshi" row picks Kalshi (M5
  // extension, decision 4a).
  initialVenue?: Venue
}

// "Paste a market" (22.5): for markets the suggestions don't cover. The
// person pastes the other venue's market, picks the right result, reads
// both rules side by side, and the confirm form saves one link for this
// one outcome.
function ManualLinkPanel({ market, linkedVenues, ourRules, initialVenue = 'polymarket' }: ManualLinkPanelProps) {
  const sides = hyperliquidSides(market)
  const [venue, setVenue] = useState<Venue>(initialVenue)
  const [text, setText] = useState('')
  // What was last looked up; null until "Look up" is pressed.
  const [reference, setReference] = useState<string | null>(null)
  const [chosen, setChosen] = useState<VenueQuote | null>(null)
  const lookup = useVenueLookup(venue, reference)
  const name = VENUE_NAMES[venue]
  const inputId = useId()
  const hintId = useId()
  const [submitted, setSubmitted] = useState(false)
  const linked = linkedVenues.includes(venue)
  const confirmRef = useRef<HTMLElement>(null)

  // Picking a result puts the confirm step below a long list: bring it
  // into view, so the pick visibly did something.
  useEffect(() => {
    // Keep a keyboard user's selected radio in view while they compare results.
    if (chosen !== null && !document.activeElement?.matches('input[type=radio]:focus-visible')) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      confirmRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'instant' : 'smooth' })
    }
  }, [chosen])

  function chooseVenue(next: Venue) {
    setVenue(next)
    setReference(null)
    setSubmitted(false)
    setChosen(null)
  }

  function lookUp() {
    setSubmitted(false)
    setChosen(null)
    setReference(text.trim() === '' ? null : text.trim())
  }

  const chosenGap = chosen !== null ? closeGap(market, chosen.closesAt) : null

  let results = null
  if (linked) {
    results = (
      <Callout variant="info">
        Already linked on {name}. Choose Review link from the {name} menu in Compare venues to check the match.
      </Callout>
    )
  } else if (reference !== null && lookup.isPending) {
    results = (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Looking up on {name}…</span>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  } else if (lookup.isError) {
    results = (
      <Callout variant="error" role="alert">
        <p>Lookup failed: {lookup.error.message}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => void lookup.refetch()}>
          Try again
        </Button>
      </Callout>
    )
  } else if (lookup.data !== undefined && lookup.data.length === 0) {
    results = <p className="text-base text-fg-3">Nothing found on {name} for that. Try its link or ticker.</p>
  } else if (lookup.data !== undefined) {
    results = (
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-fg-2">
          {lookup.data.length} {lookup.data.length === 1 ? 'result' : 'results'} on {name}: pick the market that pays out when Hyperliquid's {sides.first} does
        </legend>
        {byOpenFirst(lookup.data).map((quote) => {
          const selected = chosen?.externalId === quote.externalId
          const closes = formatTime(quote.closesAt)
          const closed = isClosedQuote(quote)
          const gap = closeGap(market, quote.closesAt)
          return (
            <label
              key={quote.externalId}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-control border px-3 py-2 transition-colors duration-100',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                selected ? 'border-primary-line bg-primary-soft' : 'border-line hover:bg-raised',
                closed && !selected && 'opacity-stale',
              )}
            >
              <input
                type="radio"
                name="lookup-result"
                checked={selected}
                onChange={() => {
                  setSubmitted(false)
                  setChosen(quote)
                }}
                className="mt-1 accent-primary outline-none"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-base font-medium text-fg">{quote.title}</span>
                <span className="text-sm text-fg-3">
                  {closed && <span className="font-medium text-warn-text">Closed · </span>}
                  {quote.sideLabel} ask <span className="font-mono text-fg-2 tabular-nums">{formatAsk(quote.ask)}</span>
                  {closes !== null && (
                    <>
                      {' '}
                      · {closed ? 'closed' : 'closes'} <span className="font-mono tabular-nums">{closes.utc}</span>
                      {closes.local !== null && <span className="font-mono tabular-nums"> ({closes.local})</span>}
                    </>
                  )}
                </span>
                {gap !== null && <CloseGapNote gap={gap} variant="line" />}
              </span>
            </label>
          )
        })}
      </fieldset>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <SegmentedControl aria-label="Venue" value={venue} options={VENUES.map((option) => ({ value: option, label: VENUE_NAMES[option] }))} onValueChange={chooseVenue} />
        <label htmlFor={inputId} className="text-sm text-fg-2">
          {name} market
        </label>
        <div className="flex gap-2">
          <Input
            id={inputId}
            // The sheet starts here: typing is the whole first step.
            data-autofocus="true"
            type="search"
            value={text}
            aria-describedby={hintId}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') lookUp()
            }}
          />
          <Button variant="secondary" onClick={lookUp} disabled={text.trim() === ''}>
            Look up
          </Button>
        </div>
        <p id={hintId} className="text-sm text-fg-3">
          {HINTS[venue]}
        </p>
      </div>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {!linked && reference && lookup.isSuccess && !lookup.isFetching &&
          `${lookup.data.length} ${lookup.data.length === 1 ? 'result' : 'results'} on ${name}`}
      </span>
      {!(linked && submitted) && results}

      {chosen !== null && (!linked || submitted) && (
        <section ref={confirmRef} aria-label="Confirm the link" className="flex scroll-mt-4 flex-col gap-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            {/* Critique F1: say which side lines up with which, both ways.
                The backend compares our first side with the venue
                market's first outcome (sideLabel), our second with its
                other one. */}
            <p className="max-w-[60ch] text-base text-fg-2">
              Hyperliquid's <span className="font-medium text-fg">{sides.first}</span> is compared with{' '}
              <span className="font-medium text-fg">{chosen.sideLabel}</span> on{' '}
              <span className="font-medium text-fg">{chosen.title}</span> ({name}), and {sides.second} with that market's other side.
              Check both pay out in the same case.
            </p>
            {chosen.url != null && <VenueSiteLink venue={venue} url={chosen.url} />}
          </div>
          {chosenGap !== null && <CloseGapNote gap={chosenGap} variant="callout" venueName={name} closesAt={chosen.closesAt} />}
          {isClosedQuote(chosen) && (
            <Callout variant="warn">This {name} market is closed. Check it is the one you mean before linking it.</Callout>
          )}
          <RulesCompare ours={ourRules} venue={venue} theirs={chosen.rules} headingLevel={3} />
          {/* key: a different chosen market gets a fresh form. */}
          <LinkConfirmForm
            key={chosen.externalId}
            venue={venue}
            links={[{ marketId: market.id, externalId: chosen.externalId }]}
            identicalUnavailable={chosenGap !== null ? 'Unavailable: the close dates differ, so the payout cannot match in every case' : null}
            onSubmitted={setSubmitted}
          />
        </section>
      )}
    </div>
  )
}

export default ManualLinkPanel
