import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { cn } from '@/lib/utils'
import { useCreateLinks, useReviewLink } from '../api/queries'
import { VENUE_NAMES } from '../features/markets/venues'
import type { MatchLevel, Venue } from '../types/venue'

interface LinkConfirmFormProps {
  venue: Venue
  // The outcome-to-market pairs this confirmation would save.
  links: { marketId: string; externalId: string }[]
  // Told once the write succeeds. The links list refetches and would now
  // call this venue "already linked"; the parent keeps showing this form
  // (and its success message) instead.
  onSaved?: () => void
  // Why "Identical" can't be chosen here (critique F2: the markets close
  // far apart), or null when it can.
  identicalUnavailable?: string | null
  // Reviewing an existing (automatic) link instead of creating one (M5
  // extension, decision 1a): the same judgement, saved with PATCH.
  reviewLinkId?: number
}

const LEVELS: { value: MatchLevel; label: string; detail: string }[] = [
  { value: 'comparable', label: 'Comparable', detail: 'Same in the normal case, different at the edges' },
  { value: 'identical', label: 'Identical', detail: 'Same payout in every scenario' },
]

// The "judge and confirm" step shared by suggestions (22.3b) and manual
// linking (22.5): pick a level, write the note a comparable link needs,
// confirm. Both flows enforce decision 2 (22.2) identically. On the
// design system in M5: the missing note is said, not just a disabled
// button, and the button names the exact write.
function LinkConfirmForm({ venue, links, onSaved, identicalUnavailable = null, reviewLinkId }: LinkConfirmFormProps) {
  const [level, setLevel] = useState<MatchLevel>('comparable')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const createLinks = useCreateLinks()
  const review = useReviewLink()
  const reviewing = reviewLinkId !== undefined
  // One shape for both writes: pending, error, success.
  const create = reviewing ? review : createLinks
  const name = VENUE_NAMES[venue]
  // What would be sent: never Identical while it's blocked.
  const effective: MatchLevel = identicalUnavailable !== null ? 'comparable' : level
  const needsNote = effective === 'comparable' && note.trim() === ''
  const noteId = useId()
  const hintId = useId()
  const count = `${links.length} ${links.length === 1 ? 'link' : 'links'}`
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const doneRef = useRef<HTMLDivElement>(null)

  // The form is replaced by the result: focus goes to it, not <body>.
  useEffect(() => {
    if (create.isSuccess) doneRef.current?.focus()
  }, [create.isSuccess])

  if (reviewing && review.isSuccess) {
    return (
      <div ref={doneRef} tabIndex={-1} className="rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary">
        <Callout variant="info" role="status" title={`Reviewed: the ${name} link is ${effective === 'identical' ? 'Identical' : 'Comparable'}`}>
          It no longer shows as auto-matched. Remove it from its row in Venues if it turns out wrong.
        </Callout>
      </div>
    )
  }
  if (!reviewing && createLinks.isSuccess) {
    const saved = createLinks.data.length
    return (
      <div ref={doneRef} tabIndex={-1} className="rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary">
        <Callout variant="info" role="status" title={`Linked ${saved} ${saved === 1 ? 'outcome' : 'outcomes'} on ${name}`}>
          Venues now compares {name} for {saved === 1 ? 'this outcome' : 'these outcomes'}. Remove the link from its row in Venues if it
          turns out wrong.
        </Callout>
      </div>
    )
  }

  function confirm() {
    setTried(true)
    if (needsNote) {
      // Say it where the fix is: the note field takes focus, and its
      // hint (now an alert) is what it's described by.
      noteRef.current?.focus()
      return
    }
    // A blocked Identical can't be sent even if it was picked before the
    // block applied.
    if (reviewLinkId !== undefined) {
      review.mutate({ linkId: reviewLinkId, review: { matchLevel: effective, note: note.trim() } }, { onSuccess: () => onSaved?.() })
    } else {
      createLinks.mutate({ venue, matchLevel: effective, note: note.trim(), links }, { onSuccess: () => onSaved?.() })
    }
  }

  return (
    <div className="flex flex-col gap-4 border-t border-line pt-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-medium text-fg">How do the rules compare?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {LEVELS.map((option) => {
            const blocked = option.value === 'identical' && identicalUnavailable !== null
            return (
              <label
                key={option.value}
                className={cn(
                  'flex items-start gap-2 rounded-control border px-3 py-2 transition-colors duration-100',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                  blocked
                    ? 'cursor-not-allowed border-line'
                    : level === option.value
                      ? 'cursor-pointer border-primary-line bg-primary-soft'
                      : 'cursor-pointer border-line-strong hover:bg-raised',
                )}
              >
                <input
                  type="radio"
                  name={`level-${venue}`}
                  value={option.value}
                  checked={level === option.value}
                  disabled={blocked}
                  onChange={() => setLevel(option.value)}
                  className="mt-0.5 accent-primary outline-none"
                />
                <span className="flex flex-col">
                  <span className={cn('text-base font-medium', blocked ? 'text-fg-3' : 'text-fg')}>{option.label}</span>
                  <span className={cn('text-sm', blocked ? 'text-warn-text' : 'text-fg-3')}>{blocked ? identicalUnavailable : option.detail}</span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor={noteId} className="text-sm text-fg-2">
          Note {effective === 'comparable' ? '(required)' : '(optional)'}
        </label>
        <textarea
          ref={noteRef}
          id={noteId}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          aria-invalid={tried && needsNote}
          aria-describedby={hintId}
          placeholder="e.g. If the event is postponed past the deadline, this venue resolves No; Hyperliquid follows its fallback rules."
          className={cn(
            'w-full min-w-0 rounded-control border border-line-strong bg-bg-sunk px-2 py-1.5 text-base text-fg',
            'placeholder:text-fg-4 outline-none transition-colors duration-100',
            'focus-visible:border-primary focus-visible:outline-1 focus-visible:outline-solid focus-visible:outline-offset-0 focus-visible:outline-primary',
            'aria-invalid:border-down',
          )}
        />
        <p id={hintId} className={cn('text-sm', tried && needsNote ? 'text-down-text' : 'text-fg-3')} role={tried && needsNote ? 'alert' : undefined}>
          {effective === 'comparable'
            ? 'A comparable link needs a note saying how the rules differ. It shows on the link everywhere it appears.'
            : 'Optional: anything a trader should know about this link.'}
        </p>
      </div>

      {create.isError && (
        // The message already says what failed ("Could not confirm the
        // links: …"), so the title only says nothing was saved.
        <Callout variant="error" role="alert" title="Nothing saved">
          {create.error.message}
        </Callout>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={create.isPending} onClick={confirm} aria-describedby={needsNote ? hintId : undefined}>
          {create.isPending ? 'Saving…' : reviewing ? `Save review of the ${name} link` : `Confirm ${count} on ${name}`}
        </Button>
        <span className="text-sm text-fg-3">
          {reviewing ? 'Saved to your links: the link becomes yours, at this level.' : `Saved to your links: Venues starts comparing ${name}.`}
        </span>
      </div>
    </div>
  )
}

export default LinkConfirmForm
