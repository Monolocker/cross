import { EstimateTip } from './event/EstimateTip'
import { cn } from '@/lib/utils'
import { isOldQuote } from './event/eventText'
import { clockTime } from './market/clock'
import type { BookSummary } from '../types/market'
import { formatPrecisePrice } from '../utils/format'

interface BookQualityNoteProps {
  book: BookSummary | null
  // The page clock, to call an old check out (amber past 10 min).
  now: number
}

// Why an unreliable price is unreliable, in words a trader can act on.
function describeUnreliable(book: BookSummary): string {
  if (book.source === 'mark') {
    return 'Never traded: no reliable price'
  }
  if (book.bid === null && book.ask === null) {
    return 'Empty order book: no reliable price'
  }
  if (book.bid === null || book.ask === null) {
    return 'One-sided order book: no reliable price'
  }
  return `Very wide book (${formatPrecisePrice(book.bid)} bid / ${formatPrecisePrice(book.ask)} ask): no reliable price`
}

// "in the book check at 21:35:10 UTC (3:35:10 PM)", plus ", over 10 min
// old" when it is. The note reads the background book check, not the live
// socket book further down the page, so it says when it was taken (M3d
// decision 3a, critique E-F7).
function CheckedAt({ at, now }: { at: string | null; now: number }) {
  const time = clockTime(at)
  if (time === null) return null
  const old = isOldQuote(at, now)
  return (
    <span className={cn(old && 'text-warn-text')}>
      {' '}
      in the book check at <span className="font-mono tabular-nums">{time.utc}</span>{' '}
      <span className="font-mono tabular-nums">({time.local})</span>
      {old && ', over 10 min old'}
    </span>
  )
}

// Renders nothing for tight books (or no data): a normal market needs no
// caption. Wide books get a spread hint; unreliable books get a warning.
// Both are dated, and an unreliable one says the live book can differ.
function BookQualityNote({ book, now }: BookQualityNoteProps) {
  if (book === null || book.quality === 'tight') {
    return null
  }

  if (book.quality === 'wide') {
    return (
      <p className="text-sm text-fg-3">
        Wide spread: <span className="font-mono text-fg-2 tabular-nums">{formatPrecisePrice(book.spread)}</span>
        <CheckedAt at={book.checkedAt} now={now} />
      </p>
    )
  }

  return (
    <EstimateTip label="Unreliable book">
      {describeUnreliable(book)}
      <CheckedAt at={book.checkedAt} now={now} />. The live order book below can differ.
    </EstimateTip>
  )
}

export default BookQualityNote
