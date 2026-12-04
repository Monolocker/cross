import type { CategoryFilter } from '../../features/markets/discoverView'
import { CATEGORY_FILTERS } from '../../features/markets/discoverView'
import { entryMembers, type ListEntry } from '../../features/markets/grouping'
import { inTab } from '../../features/markets/tabs'

// Discover's category buckets (M2c): on All markets with no category
// picked, the list below the featured panel is grouped by category,
// each showing its first few entries in the current sort order. Pure,
// tested in buckets.test.ts.

export const BUCKET_SIZE = 6

export type BucketCategory = Exclude<CategoryFilter, 'all'>

export interface Bucket {
  // null: entries in none of the four categories. They have no category
  // page, so their bucket has no link.
  category: BucketCategory | null
  label: string
  // Every entry in the bucket, in input order; the page shows the first
  // BUCKET_SIZE.
  entries: ListEntry[]
}

const CATEGORIES = CATEGORY_FILTERS.flatMap((option) =>
  option.value === 'all' ? [] : [{ category: option.value, label: option.label }],
)

// An entry belongs to the first category its lead outcome is in. A
// question's outcomes share one template, so the lead speaks for all.
function categoryOf(entry: ListEntry): BucketCategory | null {
  const lead = entryMembers(entry)[0]
  if (lead === undefined) return null
  return CATEGORIES.find(({ category }) => inTab(lead, category))?.category ?? null
}

// Fixed order (Sports, Crypto, Econ, Tradfi, then Other), empty buckets
// left out.
export function bucketEntries(entries: ListEntry[]): Bucket[] {
  const byCategory = new Map<BucketCategory | null, ListEntry[]>()
  for (const entry of entries) {
    const category = categoryOf(entry)
    const list = byCategory.get(category)
    if (list === undefined) byCategory.set(category, [entry])
    else list.push(entry)
  }
  const buckets: Bucket[] = [...CATEGORIES, { category: null, label: 'Other' }].map(({ category, label }) => ({
    category,
    label,
    entries: byCategory.get(category) ?? [],
  }))
  return buckets.filter((bucket) => bucket.entries.length > 0)
}
