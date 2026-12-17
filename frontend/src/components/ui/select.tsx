import { Check, ChevronDown } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
  labelClassName?: string
  // Shown right-aligned in the mono face, e.g. how many markets match.
  count?: number
  disabled?: boolean
}

interface SelectProps {
  // Visible label inside the trigger ("Deployer"), also its accessible name.
  label: string
  value: string
  options: SelectOption[]
  onValueChange: (value: string) => void
  onCloseAutoFocus?: (event: Event) => void
  disabled?: boolean
  title?: string
  className?: string
  align?: 'start' | 'end'
}

// A compact labelled select (Radix: arrow keys, type-ahead, Esc). The
// label sits inside the trigger so a filter bar reads "Deployer All".
// Radix reserves "" as "no value": callers map an empty value to a
// sentinel of their own.
function Select({ label, value, options, onValueChange, onCloseAutoFocus, disabled, title, className, align = 'start' }: SelectProps) {
  const current = options.find((option) => option.value === value)
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        aria-label={`${label}: ${current?.label ?? value}`}
        title={title}
        className={cn(
          'inline-flex h-8 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface px-2 text-base whitespace-nowrap text-fg outline-none',
          'transition-colors duration-100 hover:border-fg-4 data-[state=open]:border-primary',
          'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span className="text-fg-3">{label}</span>
        <SelectPrimitive.Value>{current && <OptionLabel option={current} />}</SelectPrimitive.Value>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-3.5 text-fg-3" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          onCloseAutoFocus={onCloseAutoFocus}
          position="popper"
          sideOffset={4}
          align={align}
          className={cn(
            'z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden',
            'rounded-panel border border-line-strong bg-raised font-sans text-base text-fg shadow-lg',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none!',
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectItem key={option.value} option={option} />
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

function OptionLabel({ option }: { option: SelectOption }) {
  return option.labelClassName ? <span className={option.labelClassName}>{option.label}</span> : option.label
}

function SelectItem({ option }: { option: SelectOption }): ReactNode {
  return (
    <SelectPrimitive.Item
      value={option.value}
      disabled={option.disabled}
      className={cn(
        'relative flex h-8 cursor-pointer items-center gap-4 rounded-control pr-2 pl-7 text-fg-2 outline-none select-none',
        'data-[highlighted]:bg-primary-soft data-[highlighted]:text-fg data-[state=checked]:text-fg',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      )}
    >
      <span className="absolute left-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="size-4 text-primary-text" aria-hidden="true" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>
        <OptionLabel option={option} />
      </SelectPrimitive.ItemText>
      {option.count !== undefined && (
        <span className="ml-auto font-mono text-sm text-fg-3 tabular-nums">{option.count}</span>
      )}
    </SelectPrimitive.Item>
  )
}

export { Select }
