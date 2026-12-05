import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { SocketStatus } from '../../api/hlSocket'
import { clockTime } from './clock'

interface LiveBadgeProps {
  socketStatus: SocketStatus | 'idle'
  attempt: number
  // Where the book on screen came from: the HTTP snapshot, or the socket.
  bookSource: 'snapshot' | 'live' | null
  updatedAt: string | null
}

// The order book's freshness (DESIGN.md, Live / stale badge): a green
// dot and "Live" while the socket streams, amber "Reconnecting" while it
// is down, neutral "Snapshot" before the first live update. The last
// update sits beside it, UTC first. States come from the socket adapter
// as they are; nothing new is computed.
function LiveBadge({ socketStatus, attempt, bookSource, updatedAt }: LiveBadgeProps) {
  const time = clockTime(updatedAt)
  const reconnecting = socketStatus === 'reconnecting'
  const live = socketStatus === 'open' && bookSource === 'live'

  let badge
  if (reconnecting) {
    badge = (
      <Badge variant="warn">
        Reconnecting
        <span className="font-mono tabular-nums">({attempt})</span>
      </Badge>
    )
  } else if (live) {
    badge = (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-up-text">
        <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
        Live
      </span>
    )
  } else {
    badge = <Badge variant="neutral">{bookSource === 'snapshot' ? 'Snapshot' : 'Connecting'}</Badge>
  }

  return (
    <div className="flex items-center gap-2">
      {/* Announces Live / Reconnecting changes, not every new timestamp. */}
      <span role="status">{badge}</span>
      {time !== null && (
        <span className={cn('font-mono text-xs tabular-nums', reconnecting ? 'text-warn-text' : 'text-fg-3')}>
          {reconnecting ? 'last update ' : ''}
          {time.utc}
          <span className="ml-1.5 text-fg-4">{time.local}</span>
        </span>
      )}
    </div>
  )
}

export default LiveBadge
