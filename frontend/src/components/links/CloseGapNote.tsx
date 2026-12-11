import { TriangleAlert } from 'lucide-react'
import { Callout } from '@/components/ui/callout'
import { Tooltip } from '@/components/ui/tooltip'
import { formatTime } from '../../utils/format'
import { closeGapShort, closeGapText, type CloseGap } from './linking'

interface CloseGapNoteProps {
  gap: CloseGap
  // "line" under a lookup result or a link; "short" in a Venues row's
  // Match cell (full sentence and date on hover, focus and to screen
  // readers); "callout" in the confirm step, with both times spelled out.
  variant: 'line' | 'short' | 'callout'
  venueName?: string
  closesAt?: string | null
}

// Critique F2: a linked market that closes far from when this one is
// decided. Amber, never in a tooltip: it's a warning about the link.
function CloseGapNote({ gap, variant, venueName, closesAt = null }: CloseGapNoteProps) {
  const close = formatTime(closesAt)
  if (variant === 'short') {
    // V-F8: the name cell had grown to 5–7 lines; this keeps the warning
    // visible in two words beside the link's badge.
    const full = (
      <>
        {closeGapText(gap)}
        {close !== null && (
          <>
            : <span className="font-mono tabular-nums">{close.utc}</span>
            {close.local !== null && <span className="font-mono tabular-nums"> ({close.local})</span>}
          </>
        )}
      </>
    )
    return (
      <Tooltip content={full}>
        <span
          tabIndex={0}
          className="inline-flex items-center gap-1 rounded-control text-sm whitespace-nowrap text-warn-text outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary"
        >
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          <span aria-hidden="true">{closeGapShort(gap)}</span>
          <span className="sr-only">Warning: {full}</span>
        </span>
      </Tooltip>
    )
  }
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
    <Callout variant="warn" title={closeGapText(gap)}>
      {close !== null && ours !== null && (
        <p>
          {venueName ?? 'It'} closes <span className="font-mono tabular-nums">{close.utc}</span>
          {close.local !== null && <span className="font-mono tabular-nums"> ({close.local})</span>}; {ourName} is{' '}
          <span className="font-mono tabular-nums">{ours.utc}</span>
          {ours.local !== null && <span className="font-mono tabular-nums"> ({ours.local})</span>}.
        </p>
      )}
      <p className="mt-1">
        A link should cover the same event. If this is still the right market, it can only be Comparable, with the difference in the
        note.
      </p>
    </Callout>
  )
}

export default CloseGapNote
