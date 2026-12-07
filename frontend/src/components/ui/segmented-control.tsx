import { ToggleGroup } from 'radix-ui'
import { cn } from '@/lib/utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  // Shown as the segment's tooltip, e.g. what a time window covers.
  title?: string
}

interface SegmentedControlProps<T extends string> {
  value: T
  options: SegmentedOption<T>[]
  onValueChange: (value: T) => void
  // Names the group for screen readers ("Time window").
  'aria-label': string
  className?: string
}

// One choice out of a few (DESIGN.md: one shared component for every
// segmented switch). The selected segment is a primary-soft fill.
// Arrow keys move between segments (Radix roving focus).
function SegmentedControl<T extends string>({
  value,
  options,
  onValueChange,
  className,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      // Radix lets a single group be emptied by pressing the selected
      // segment again; a segmented control always has one value.
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next)
        if (option !== undefined) {
          onValueChange(option.value)
        }
      }}
      aria-label={props['aria-label']}
      className={cn('inline-flex h-8 items-center gap-0.5 rounded-control border border-line bg-bg-sunk p-0.5', className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          title={option.title}
          className={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-control px-2 text-sm font-medium text-fg-3 outline-none',
            'transition-colors duration-100 hover:text-fg',
            'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-primary',
            'data-[state=on]:bg-primary-soft data-[state=on]:text-primary-text',
          )}
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}

export { SegmentedControl }
