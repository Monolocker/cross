// Wording for lookalike warnings (Milestone 20.3). A pure function, so
// every view describes a lookalike's differences the same way.

// "listingDeadline" -> "listing deadline", "priceDescription" ->
// "price description". Spec keys are camelCase; a regex inserts a space
// before each capital letter, then everything is lower-cased.
export function humanizeSpecKey(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').toLowerCase().trim()
}
