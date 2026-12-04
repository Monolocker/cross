import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { formatGap, gapTone } from '../../features/markets/crossVenue'

// The price gap between the dearest and cheapest venue (M2 decision 3:
// no hue, so amber stays for warnings and blue for interaction). Size
// reads as contrast: small gaps are faint text, notable ones a neutral
// badge, large ones a bright, bordered badge. Thresholds: gapTone.
function GapBadge({ gap, className }: { gap: number; className?: string }) {
  const tone = gapTone(gap)
  const text = `+${formatGap(gap)}`
  if (tone === 'small') {
    return <span className={cn('font-mono text-fg-3 tabular-nums', className)}>{text}</span>
  }
  return (
    <Badge
      variant="neutral"
      className={cn(
        'font-mono tabular-nums',
        tone === 'large' && 'border-fg-3 bg-raised-2 font-semibold text-fg',
        className,
      )}
      title={tone === 'large' ? 'Large gap: 3¢ or more' : 'Notable gap: 1.5¢ or more'}
    >
      {text}
    </Badge>
  )
}

export default GapBadge
