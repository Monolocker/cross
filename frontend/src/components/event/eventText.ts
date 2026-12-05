// Small text helpers for the Event page (M3). Pure, so they are tested.

// The first sentence of a link note, kept visible under the venue name
// while the whole note sits on the Comparable badge. A sentence ends at
// ".", "!" or "?" followed by a space and a capital letter, or at the end
// of the text, so "KXSB-27" or "2026.5" never cut it short.
export function firstSentence(note: string): string {
  const text = note.trim()
  const match = /^.*?[.!?](?=\s+[A-Z]|$)/s.exec(text)
  return match === null ? text : match[0]
}

// Rules text runs long; the preview shows this many lines with a fade
// and a "Show full rules" button (M3 decision 3).
export const RULES_PREVIEW_LINES = 6
