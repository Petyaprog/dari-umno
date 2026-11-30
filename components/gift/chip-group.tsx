'use client'

import { cn } from '@/lib/utils'

type ChipGroupProps<T extends string> = {
  label: string
  hint?: string
  options: { id: T; label: string }[]
  selected: T[]
  onToggle: (id: T) => void
  multiple?: boolean
}

export function ChipGroup<T extends string>({
  label,
  hint,
  options,
  selected,
  onToggle,
  multiple = false,
}: ChipGroupProps<T>) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 flex items-baseline gap-2 text-sm font-semibold text-foreground">
        {label}
        {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-2" role={multiple ? 'group' : 'radiogroup'} aria-label={label}>
        {options.map((option) => {
          const active = selected.includes(option.id)
          return (
            <button
              key={option.id}
              type="button"
              role={multiple ? 'checkbox' : 'radio'}
              aria-checked={active}
              onClick={() => onToggle(option.id)}
              className={cn(
                'rounded-full border px-4 py-2 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
