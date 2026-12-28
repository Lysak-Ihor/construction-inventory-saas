import { classNames } from './classNames'

const SIZES = {
  /** Sign-in on phones. */
  touch: 'py-2.5 text-body-md',
  md: 'py-gutter-sm text-body-md',
  sm: 'py-gutter-sm text-body-sm',
  /** Filter bars. */
  filter: 'py-1.5 text-body-sm',
  /** Inside table rows. */
  row: 'py-1 text-body-sm',
}

export type ControlSize = keyof typeof SIZES

export function controlClasses(size: ControlSize, invalid = false): string {
  return classNames(
    'rounded border bg-surface text-on-surface placeholder:text-on-surface-muted focus:ring-1',
    invalid
      ? 'border-danger focus:border-danger focus:ring-danger'
      : 'border-outline-variant focus:border-primary focus:ring-primary',
    'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-on-surface-muted',
    SIZES[size],
  )
}
