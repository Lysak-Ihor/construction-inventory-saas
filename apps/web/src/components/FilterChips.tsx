import { classNames } from './classNames'

interface Chip<Value extends string> {
  value: Value
  label: string
}

interface FilterChipsProps<Value extends string> {
  /** What is being filtered, read out loud. */
  label: string
  chips: Chip<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** One more chip at the end that is on or off by itself, such as a month. */
  toggle?: { label: string; isOn: boolean; onChange: (isOn: boolean) => void }
  /** Round chips that scroll sideways on phones; square ones that wrap on desktop. */
  round?: boolean
}

/** Shows one group at a time, such as reservations of one state. */
export function FilterChips<Value extends string>({
  label,
  chips,
  value,
  onChange,
  toggle,
  round = false,
}: FilterChipsProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={classNames(
        'flex items-center gap-gutter-xs',
        round ? 'overflow-x-auto pb-1' : 'flex-wrap',
      )}
    >
      {chips.map((chip) => (
        <ChipButton
          key={chip.value}
          label={chip.label}
          isOn={chip.value === value}
          round={round}
          onClick={() => onChange(chip.value)}
        />
      ))}
      {toggle && (
        <ChipButton
          label={toggle.label}
          isOn={toggle.isOn}
          round={round}
          onClick={() => toggle.onChange(!toggle.isOn)}
        />
      )}
    </div>
  )
}

interface ChipButtonProps {
  label: string
  isOn: boolean
  round: boolean
  onClick: () => void
}

function ChipButton({ label, isOn, round, onClick }: ChipButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={classNames(
        'px-gutter-sm py-1 font-label tabular-nums',
        round
          ? classNames(
              'shrink-0 rounded-full text-label-sm',
              isOn
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface text-on-surface-body',
            )
          : classNames(
              'rounded text-label-md',
              isOn
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-body hover:bg-surface-subtle',
            ),
      )}
    >
      {label}
    </button>
  )
}
