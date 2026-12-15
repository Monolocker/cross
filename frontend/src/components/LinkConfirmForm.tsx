import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { cn } from '@/lib/utils'
import { useCreateLinks, useReviewLink } from '../api/queries'
import { VENUE_NAMES } from '../features/markets/venues'
import { reviewPayload, type CloseGap } from './links/linking'
import type { MatchLevel, Venue, VenueLink } from '../types/venue'

interface LinkConfirmFormProps {
  venue: Venue
  // The outcome-to-market pairs this confirmation would save.
  links: { marketId: string; externalId: string }[]
  // The refetch can show the new link before the mutation resolves.
  // Keep the submitted form mounted through that refresh and its result.
  onSubmitted?: (submitted: boolean) => void
  // Why "Identical" can't be chosen here (critique F2: the markets close
  // far apart), or null when it can.
  identicalUnavailable?: string | null
  existing?: { link: VenueLink; gap: CloseGap | null; onSaved: () => void }
}

const LEVELS: { value: MatchLevel; label: string; detail: string }[] = [
  { value: 'comparable', label: 'Comparable', detail: 'Same in the normal case, different at the edges' },
  { value: 'identical', label: 'Identical', detail: 'Same payout in every scenario' },
]

// Creating a Comparable link requires an explanation. Reviewing an
// existing link only requires choosing the comparison and approving it.
function LinkConfirmForm({ venue, links, onSubmitted, identicalUnavailable = null, existing }: LinkConfirmFormProps) {
  const [level, setLevel] = useState<MatchLevel>(existing?.link.matchLevel ?? 'comparable')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const createLinks = useCreateLinks()
  const review = useReviewLink()
  const reviewing = existing !== undefined
  // One shape for both writes: pending, error, success.
  const create = reviewing ? review : createLinks
  const name = VENUE_NAMES[venue]
  // What would be sent: never Identical while it's blocked.
  const effective: MatchLevel = identicalUnavailable !== null ? 'comparable' : level
  const needsNote = !reviewing && effective === 'comparable' && note.trim() === ''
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
      <div
        ref={doneRef}
        tabIndex={-1}
        className="rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {review.data ? (
          <Callout variant="info" role="status" title="Review saved">
            {name} is marked {review.data.matchLevel === 'identical' ? 'Identical' : 'Comparable'}.
          </Callout>
        ) : (
          <Callout variant="error" role="alert">
            Could not verify the review. Check the link before trying again.
          </Callout>
        )}
      </div>
    )
  }
  if (!reviewing && createLinks.isSuccess) {
    const saved = createLinks.data.length
    return (
      <div
        ref={doneRef}
        tabIndex={-1}
        className="rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Callout variant="info" role="status" title={`Linked ${saved} ${saved === 1 ? 'outcome' : 'outcomes'} on ${name}`}>
          To check the match again, choose Review link from the {name} menu in Compare venues.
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
    if (existing) {
      review.mutate(
        { linkId: existing.link.id, review: reviewPayload(existing.link, effective, existing.gap) },
        {
          onSuccess: (saved) => {
            if (saved) existing.onSaved()
          },
        },
      )
    } else {
      onSubmitted?.(true)
      createLinks.mutate({ venue, matchLevel: effective, note: note.trim(), links }, { onError: () => onSubmitted?.(false) })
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
                    : effective === option.value
                      ? 'cursor-pointer border-primary-line bg-primary-soft'
                      : 'cursor-pointer border-line-strong hover:bg-raised',
                )}
              >
                <input
                  type="radio"
                  name={`level-${venue}`}
                  value={option.value}
                  checked={effective === option.value}
                  disabled={blocked || create.isPending}
                  onChange={() => setLevel(option.value)}
                  className="mt-0.5 accent-primary outline-none"
                />
                <span className="flex flex-col">
                  <span className={cn('text-base font-medium', blocked ? 'text-fg-3' : 'text-fg')}>{option.label}</span>
                  <span className={cn('text-sm', blocked && !reviewing ? 'text-warn-text' : 'text-fg-3')}>
                    {blocked ? identicalUnavailable : option.detail}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {!reviewing && (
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
          <p
            id={hintId}
            className={cn('text-sm', tried && needsNote ? 'text-down-text' : 'text-fg-3')}
            role={tried && needsNote ? 'alert' : undefined}
          >
            {effective === 'comparable'
              ? 'A comparable link needs a note saying how the rules differ. It shows on the link everywhere it appears.'
              : 'Optional: anything a trader should know about this link.'}
          </p>
        </div>
      )}

      {create.isError && (
        // The message already says what failed ("Could not confirm the
        // links: …"), so the title only says nothing was saved.
        <Callout variant="error" role="alert" title="Nothing saved">
          {create.error.message}
        </Callout>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {/* Keep focus on the action while saving so a refusal leaves Retry one Enter away. */}
        <Button
          variant="primary"
          aria-disabled={create.isPending}
          className="aria-disabled:cursor-wait aria-disabled:opacity-50"
          onClick={create.isPending ? undefined : confirm}
          aria-describedby={needsNote ? hintId : undefined}
        >
          {create.isPending
            ? 'Saving…'
            : reviewing
              ? existing.link.source === 'auto'
                ? 'Approve link'
                : 'Save review'
              : `Confirm ${count} on ${name}`}
        </Button>
        {reviewing && existing.link.source !== 'auto' && existing.link.matchLevel !== effective && existing.link.note.trim() && (
          <span className="text-sm text-fg-3">Changing the match level replaces the previous note.</span>
        )}
        {!reviewing && <span className="text-sm text-fg-3">Saved to your links: Venues starts comparing {name}.</span>}
      </div>
    </div>
  )
}

export default LinkConfirmForm
