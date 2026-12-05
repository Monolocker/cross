import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { OutcomeMarketDetail } from '../../types/market'
import { RULES_PREVIEW_LINES } from './eventText'

// Body text is 13px on a 20px line, so the preview is this tall.
const PREVIEW_HEIGHT = RULES_PREVIEW_LINES * 20

interface RulesPanelProps {
  detail: OutcomeMarketDetail | null
  detailError: string | null
}

// "Resolution rules" (M3 decision 3): the first 6 lines with a fade and
// a "Show full rules" button, so the rules no longer push the rest of
// the page down. Only the view opens and closes; the text is untouched,
// and screen readers get all of it either way.
function RulesPanel({ detail, detailError }: RulesPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const textRef = useRef<HTMLDivElement>(null)
  const textId = useId()

  // Whether the text runs past the preview at the panel's current width.
  useEffect(() => {
    const element = textRef.current
    if (element === null) return
    const observer = new ResizeObserver(() => {
      setOverflows(element.scrollHeight > PREVIEW_HEIGHT + 1)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [detail])

  let body
  if (detailError !== null) {
    body = (
      <Callout variant="error" role="alert">
        Could not load the rules: {detailError}
      </Callout>
    )
  } else if (detail === null) {
    body = (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading rules…</span>
        {Array.from({ length: RULES_PREVIEW_LINES }, (_, index) => (
          <Skeleton key={index} className={cn('h-3', index === RULES_PREVIEW_LINES - 1 ? 'w-2/3' : 'w-full')} />
        ))}
      </div>
    )
  } else if (detail.rules === null && detail.questionGroup?.rules == null) {
    body = <p className="text-base text-fg-3">No rules template for this market. See the spec below.</p>
  } else {
    const clipped = overflows && !expanded
    body = (
      <div className="flex flex-col gap-2">
        <div
          id={textId}
          ref={textRef}
          className={cn(
            'flex flex-col gap-2 overflow-hidden text-base whitespace-pre-line text-fg-2',
            clipped && '[mask-image:linear-gradient(to_bottom,black_50%,transparent)]',
          )}
          style={expanded ? undefined : { maxHeight: PREVIEW_HEIGHT }}
        >
          {detail.rules !== null && <p>{detail.rules}</p>}
          {detail.questionGroup?.rules != null && (
            <>
              <p className="text-sm text-fg-3">
                Rules for the whole question{detail.questionGroup.title !== null && `: ${detail.questionGroup.title}`}
              </p>
              <p>{detail.questionGroup.rules}</p>
            </>
          )}
        </div>
        {overflows && (
          <Button
            variant="link"
            size="sm"
            className="self-start px-0"
            aria-expanded={expanded}
            aria-controls={textId}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? 'Show less' : 'Show full rules'}
          </Button>
        )}
        <p className="text-sm text-fg-3">Rendered from Hyperliquid's validator-approved market template.</p>
      </div>
    )
  }

  return (
    <Panel aria-labelledby="rules-heading">
      <PanelHeader>
        <PanelTitle id="rules-heading">Resolution rules</PanelTitle>
      </PanelHeader>
      <PanelBody>{body}</PanelBody>
    </Panel>
  )
}

export default RulesPanel
