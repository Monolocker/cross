import { TriangleAlert } from 'lucide-react'
import { Callout } from '@/components/ui/callout'
import { formatTime } from '../../utils/format'
import { closeGapText, type CloseGap } from './linking'

interface CloseGapNoteProps {
  gap: CloseGap
  variant: 'line' | 'callout' | 'review'
  venueName?: string
  closesAt?: string | null
}

// Critique F2: a linked market that closes far from when this one is
// decided. Show the dates while choosing or reviewing a link.
function CloseGapNote({ gap, variant, venueName, closesAt = null }: CloseGapNoteProps) {
  const close = formatTime(closesAt)
  if (variant === 'line') {
    // With closesAt, the line names the date it measured, so the warning
    // can be checked without opening Review (Event critique, 2026-12-10).
    return (
      <span className="flex items-start gap-1 text-sm text-warn-text">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          <span className="sr-only">Warning: </span>
          {closeGapText(gap)}
          {close !== null && (
            <>
              : <span className="font-mono tabular-nums">{close.utc}</span>
              {close.local !== null && <span className="font-mono tabular-nums"> ({close.local})</span>}
            </>
          )}
        </span>
      </span>
    )
  }
  const ours = formatTime(gap.against)
  const ourName = gap.relation === 'after-deadline' ? "this market's resolve-by date" : "this market's event"
  return (
    <Callout
      variant={variant === 'review' ? 'info' : 'warn'}
      title={variant === 'review' ? 'Different close dates' : closeGapText(gap)}
    >
      {close !== null && ours !== null && (
        <p>
          {venueName ?? 'It'} closes <span className="font-mono tabular-nums">{close.utc}</span>
          {close.local !== null && <span className="font-mono tabular-nums"> ({close.local})</span>}; {ourName} is{' '}
          <span className="font-mono tabular-nums">{ours.utc}</span>
          {ours.local !== null && <span className="font-mono tabular-nums"> ({ours.local})</span>}.
        </p>
      )}
      {variant !== 'review' && (
        <p className="mt-1">
          A link should cover the same event. If this is still the right market, it can only be Comparable, with the difference in
          the note.
        </p>
      )}
    </Callout>
  )
}

export default CloseGapNote
