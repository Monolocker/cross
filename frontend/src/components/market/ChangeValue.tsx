import { cn } from '@/lib/utils'
import { formatChange } from '../../features/markets/pricing'

// A 24h change: "+5.4 pts" in green, "−3.2 pts" in red. The sign is in
// the text too, so color is never the only cue.
function ChangeValue({ change, className }: { change: number; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono tabular-nums',
        change > 0 ? 'text-up-text' : change < 0 ? 'text-down-text' : 'text-fg-3',
        className,
      )}
    >
      {formatChange(change)}
    </span>
  )
}

export default ChangeValue
