import { Callout } from '@/components/ui/callout'
import { venueLabel } from '../features/markets/discovery'
import { humanizeSpecKey } from '../features/markets/lookalikes'
import type { Lookalike } from '../types/market'
import MarketLink from './market/MarketLink'

interface LookalikesSectionProps {
  lookalikes: Lookalike[]
  onSelectMarket: (marketId: string) => void
}

// "Similar markets, different rules" (Milestone 20.3, decision 2). Each
// lookalike is shown as a comparison: what the OTHER market says, next
// to what THIS market says, for every field that differs. An amber
// notice under the Event page's stat strip (M3c, critique E-F9), where
// it is seen before the prices are trusted, not beside the rules.
function LookalikesSection({ lookalikes, onSelectMarket }: LookalikesSectionProps) {
  if (lookalikes.length === 0) {
    return null
  }

  return (
    <Callout variant="warn" title="Similar markets, different rules" aria-label="Similar markets, different rules">
      <p>These markets share this title but settle on different terms, so their prices are not directly comparable.</p>
      <ul className="mt-2 flex flex-col gap-2">
        {lookalikes.map((lookalike) => (
          <li key={lookalike.marketId}>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-medium">
                {venueLabel(lookalike.venue)} · market <span className="font-mono tabular-nums">{lookalike.marketId}</span>
              </span>
              <MarketLink
                marketId={lookalike.marketId}
                onOpenMarket={onSelectMarket}
                className="rounded-control underline underline-offset-2 outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Open
              </MarketLink>
            </p>
            <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
              {lookalike.differences.map((difference) => (
                <div key={difference.key} className="contents">
                  <dt className="first-letter:uppercase">{humanizeSpecKey(difference.key)}</dt>
                  <dd>
                    {difference.otherValue}
                    <span className="opacity-80"> · this market: {difference.thisValue}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </Callout>
  )
}

export default LookalikesSection
