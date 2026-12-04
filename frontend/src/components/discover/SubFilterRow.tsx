import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { FilterChip } from '@/components/ui/filter-chip'
import { AssetLogo, SportIcon } from './SubFilterIcons'
import type { SubFilterItem, SubFilterKind } from './subfilters'

// Assets past this many hide behind "+ N more".
const VISIBLE_ITEMS = 8

interface SubFilterRowProps {
  kind: SubFilterKind
  // "Sports", "Crypto": names the group and its All chip.
  categoryLabel: string
  items: SubFilterItem[]
  // The category's outcome count with the other filters, for "All".
  total: number
  value: string | null
  onChange: (value: string | null) => void
}

// The second chip row under the category chips (M2d decision 1b): a
// category's sports or assets, each with its ball or logo and its count.
// One pick at a time; "All" clears it.
export default function SubFilterRow({ kind, categoryLabel, items, total, value, onChange }: SubFilterRowProps) {
  const [expanded, setExpanded] = useState(false)
  const overflow = items.length - VISIBLE_ITEMS
  // The picked item always shows, even past the fold.
  const shown =
    expanded || overflow <= 0
      ? items
      : items.filter((item, index) => index < VISIBLE_ITEMS || item.value === value)
  const hidden = items.length - shown.length

  return (
    <div
      role="group"
      aria-label={`${categoryLabel} by ${kind === 'sport' ? 'sport' : 'asset'}`}
      className="flex flex-wrap items-center gap-2"
    >
      <FilterChip label={`All ${categoryLabel.toLowerCase()}`} count={total} active={value === null} onClick={() => onChange(null)} />
      {shown.map((item) => (
        <FilterChip
          key={item.value}
          label={item.label}
          count={item.count}
          active={item.value === value}
          disabled={item.value !== value && item.count === 0}
          icon={kind === 'sport' ? <SportIcon sport={item.value} /> : <AssetLogo coin={item.value} />}
          onClick={() => onChange(item.value === value ? null : item.value)}
          title={kind === 'asset' && item.label !== item.value ? item.value : undefined}
        />
      ))}
      {overflow > 0 && (
        <Button variant="link" size="sm" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}>
          {expanded ? 'Show fewer' : `+ ${hidden} more`}
        </Button>
      )}
    </div>
  )
}
