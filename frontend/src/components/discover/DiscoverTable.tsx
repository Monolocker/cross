import { useState } from 'react'
import { categoryLabel, venueLabel } from '../../features/markets/discovery'
import {
  crossVenueView,
  formatGap,
  gapTone,
  VENUE_FULL,
  VENUE_SHORT,
  type CrossVenueView,
  type VenueQuoteView,
} from '../../features/markets/crossVenue'
import { closesLabel, formatUsdVolume } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry, type QuestionEntry } from '../../features/markets/grouping'
import { isPriceUnreliable, visibleChange } from '../../features/markets/pricing'
import type { OutcomeMarket } from '../../types/market'
import type { ElsewhereEntry } from '../../types/venue'
import { formatPrice } from '../../utils/format'
import ChangeBadge from '../ChangeBadge'

// A question shows this many outcomes until "Show all" is pressed.
const QUESTION_PREVIEW = 4
const COLUMNS = 7

// --- Cells ------------------------------------------------------------

function chipValue(quote: VenueQuoteView, unreliable: boolean): string {
  if (quote.ask !== null) {
    return formatPrice(quote.ask)
  }
  // No book check yet: Hyperliquid's own price (a mid), never for an
  // unreliable book.
  if (quote.venue === 'hyperliquid' && !unreliable && quote.price !== null) {
    return formatPrice(quote.price)
  }
  return '—'
}

function chipTitle(quote: VenueQuoteView): string {
  const name = VENUE_FULL[quote.venue]
  if (quote.error !== null) {
    return `${name}: ${quote.error}`
  }
  const parts = [quote.ask !== null ? `${name} best ask` : `${name} price (no ask)`]
  if (quote.matchLevel === 'comparable') {
    parts.push(`comparable link: ${quote.note}`)
  } else if (quote.matchLevel === 'identical') {
    parts.push('identical rules')
  }
  return parts.join(' · ')
}

function VenueChips({ view, unreliable }: { view: CrossVenueView; unreliable: boolean }) {
  return (
    <div className="venue-chips">
      {view.quotes.map((quote) => (
        <span key={quote.venue} className={`venue-chip venue-chip--${quote.venue}`} title={chipTitle(quote)}>
          <b>{VENUE_SHORT[quote.venue]}</b>
          {quote.matchLevel === 'comparable' ? ' ≈' : ' '}
          {chipValue(quote, unreliable)}
        </span>
      ))}
    </div>
  )
}

function BestCell({ market, view }: { market: OutcomeMarket; view: CrossVenueView }) {
  const unreliable = isPriceUnreliable(market)
  const price = market.sides[0]?.price ?? null
  let value = '—'
  let note = 'No usable book'
  let muted = true

  if (view.best !== null && view.best.ask !== null) {
    value = formatPrice(view.best.ask)
    note = view.linked > 0 ? `ask on ${VENUE_SHORT[view.best.venue]}` : 'ask · HIP-4 only'
    muted = false
  } else if (!unreliable && price !== null) {
    value = formatPrice(price)
    note = view.linked > 0 ? 'mid' : 'mid · HIP-4 only'
    muted = false
  }

  return (
    <td className="num">
      <div className={muted ? 'dt-best dt-best--muted' : 'dt-best'}>{value}</div>
      <div className="dt-sub">{note}</div>
    </td>
  )
}

interface MarketRowProps {
  market: OutcomeMarket
  entries: ElsewhereEntry[] | undefined
  now: number
  // Inside a question: the outcome's own name and an indent.
  nested: boolean
  onOpenMarket: (marketId: string) => void
}

function MarketRow({ market, entries, now, nested, onOpenMarket }: MarketRowProps) {
  const view = crossVenueView(market, entries)
  const unreliable = isPriceUnreliable(market)
  const change = visibleChange(market)
  const closes = closesLabel(market, now)
  const title = nested ? (market.parent?.outcomeLabel ?? market.question) : market.question
  // Outside its question (the Price gaps tab lists outcomes flat), an
  // outcome names its question in the meta line.
  const question = !nested && market.parent !== null ? ` · ${market.parent.title ?? `Question ${market.parent.id}`}` : ''
  const meta = nested
    ? `#${market.id}`
    : `${categoryLabel(market.category ?? 'uncategorized')} · ${venueLabel(market.venue)}${question}`

  return (
    // The whole row opens the market. The title is a real button, so the
    // keyboard reaches it; its click bubbles up to the row's handler.
    <tr className={nested ? 'dt-row dt-row--nested' : 'dt-row'} onClick={() => onOpenMarket(market.id)}>
      <td className="dt-market">
        <button type="button" className="dt-title">
          {title}
        </button>
        <div className="dt-meta">
          <span>{meta}</span>
          {market.lookalikes.length > 0 && (
            <span className="tag tag--warn" title="Another market has this title with different rules">
              Lookalike
            </span>
          )}
          {market.book?.quality === 'wide' && <span className="tag tag--warn">Wide spread</span>}
        </div>
      </td>
      <td>
        <VenueChips view={view} unreliable={unreliable} />
      </td>
      <BestCell market={market} view={view} />
      <td className="num">
        {view.gap !== null ? (
          <span className={`gap gap--${gapTone(view.gap)}`}>+{formatGap(view.gap)}</span>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
      <td className="num mono">{change !== null ? <ChangeBadge change={change} /> : <span className="muted">—</span>}</td>
      <td className="num mono">{formatUsdVolume(market.volume24h)}</td>
      <td className="num dt-closes" title={closes.full ?? undefined}>
        <div>{closes.when}</div>
        <div className="dt-sub">{closes.relative}</div>
      </td>
    </tr>
  )
}

interface QuestionRowsProps {
  entry: QuestionEntry
  expanded: boolean
  onToggle: () => void
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  now: number
  onOpenMarket: (marketId: string) => void
}

function QuestionRows({ entry, expanded, onToggle, elsewhereByMarket, now, onOpenMarket }: QuestionRowsProps) {
  const members = entryMembers(entry)
  const first = members[0]
  const named = expanded ? entry.named : entry.named.slice(0, QUESTION_PREVIEW)
  const hidden = entry.named.length - named.length
  const volumes = members.map((market) => market.volume24h).filter((volume): volume is number => volume !== null)
  const volume = volumes.length > 0 ? volumes.reduce((total, value) => total + value, 0) : null
  const closes = closesLabel(first, now)

  return (
    <>
      <tr className="dt-group">
        <td colSpan={COLUMNS - 2}>
          <div className="dt-group-title">{entry.title}</div>
          <div className="dt-meta">
            <span>
              {entry.totalNamed} outcomes · {categoryLabel(first.category ?? 'uncategorized')} · {venueLabel(first.venue)}
            </span>
          </div>
        </td>
        <td className="num mono">{formatUsdVolume(volume)}</td>
        <td className="num dt-closes" title={closes.full ?? undefined}>
          <div>{closes.when}</div>
          <div className="dt-sub">{closes.relative}</div>
        </td>
      </tr>
      {named.map((market) => (
        <MarketRow
          key={market.id}
          market={market}
          entries={elsewhereByMarket.get(market.id)}
          now={now}
          nested
          onOpenMarket={onOpenMarket}
        />
      ))}
      {entry.fallback !== null && (expanded || hidden === 0) && (
        <MarketRow
          market={entry.fallback}
          entries={elsewhereByMarket.get(entry.fallback.id)}
          now={now}
          nested
          onOpenMarket={onOpenMarket}
        />
      )}
      {(hidden > 0 || (expanded && entry.named.length > QUESTION_PREVIEW)) && (
        <tr className="dt-more">
          <td colSpan={COLUMNS}>
            <button type="button" className="link-button" onClick={onToggle}>
              {expanded ? 'Show fewer' : `Show all ${entry.named.length + (entry.fallback !== null ? 1 : 0)} outcomes`}
            </button>
          </td>
        </tr>
      )}
    </>
  )
}

// --- Table ------------------------------------------------------------

interface DiscoverTableProps {
  entries: ListEntry[]
  elsewhereByMarket: Map<string, ElsewhereEntry[]>
  now: number
  emptyMessage: string
  onOpenMarket: (marketId: string) => void
}

function DiscoverTable({ entries, elsewhereByMarket, now, emptyMessage, onOpenMarket }: DiscoverTableProps) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())

  function toggle(questionId: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(questionId)) {
        next.delete(questionId)
      } else {
        next.add(questionId)
      }
      return next
    })
  }

  return (
    <div className="dt-scroll">
      <table className="dt">
        <thead>
          <tr>
            <th>Market</th>
            <th>Yes ask by venue</th>
            <th className="num">Best Yes</th>
            <th className="num">Gap</th>
            <th className="num">24h</th>
            <th className="num">Vol 24h</th>
            <th className="num">Closes</th>
          </tr>
        </thead>
        <tbody>
          {entries.length === 0 ? (
            <tr>
              <td colSpan={COLUMNS} className="dt-empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            entries.map((entry) =>
              entry.kind === 'market' ? (
                <MarketRow
                  key={entry.key}
                  market={entry.market}
                  entries={elsewhereByMarket.get(entry.market.id)}
                  now={now}
                  nested={false}
                  onOpenMarket={onOpenMarket}
                />
              ) : (
                <QuestionRows
                  key={entry.key}
                  entry={entry}
                  expanded={expanded.has(entry.id)}
                  onToggle={() => toggle(entry.id)}
                  elsewhereByMarket={elsewhereByMarket}
                  now={now}
                  onOpenMarket={onOpenMarket}
                />
              ),
            )
          )}
        </tbody>
      </table>
    </div>
  )
}

export default DiscoverTable