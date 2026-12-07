import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { OutcomeMarket } from '../../types/market'
import GapBadge from './GapBadge'

interface MarketFlagsProps {
  // The outcomes the card or panel shows.
  markets: OutcomeMarket[]
  // The largest price gap across linked venues among them, if any.
  gap: number | null
  className?: string
}

// What a trader should know before trusting the prices below (critique
// D-F2, D-F3): the largest price gap across venues, a lookalike title,
// a wide book. Shared by market cards and the featured panel (M3d), so
// the most prominent price on Discover carries the same warnings as the
// cards. Renders nothing when no flag applies.
export default function MarketFlags({ markets, gap, className }: MarketFlagsProps) {
  const lookalike = markets.some((market) => market.lookalikes.length > 0)
  const wide = markets.some((market) => market.book?.quality === 'wide')
  if (!lookalike && !wide && gap === null) return null
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5 text-sm text-fg-3', className)}>
      {gap !== null && (
        <span className="inline-flex items-center gap-1" title="Dearest minus cheapest Yes ask across linked venues">
          Gap <GapBadge gap={gap} />
        </span>
      )}
      {lookalike && (
        <Badge variant="warn" title="Another market has this title with different rules">
          Lookalike
        </Badge>
      )}
      {wide && (
        <Badge variant="warn" title="Bid and ask are 2–10¢ apart">
          Wide spread
        </Badge>
      )}
    </div>
  )
}
