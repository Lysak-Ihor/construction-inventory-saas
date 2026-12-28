import { classNames } from './classNames'
import type { Option } from './Field'

interface SegmentedControlProps<Value extends string> {
  /** What is being chosen, read out loud. */
  label: string
  options: Option<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** For phones. */
  compact?: boolean
}

/** Switches between two or three views of the same thing. */
export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
  compact = false,
}: SegmentedControlProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex overflow-hidden rounded border border-outline-variant"
    >
      {options.map((option) => {
        const isSelected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            className={classNames(
              'px-gutter-sm font-label tabular-nums focus-visible:-outline-offset-2',
              compact ? 'py-1 text-label-sm' : 'py-1.5 text-label-md',
              isSelected
                ? 'bg-primary text-on-primary'
                : 'bg-surface text-on-surface-body hover:bg-surface-subtle',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
