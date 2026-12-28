import { classNames } from './classNames'

interface Variant {
  rest: string
  hover: string
  /** Half transparent unless given. */
  disabled?: string
}

const VARIANTS = {
  primary: { rest: 'bg-primary text-on-primary', hover: 'hover:bg-primary-hover' },
  secondary: {
    rest: 'bg-surface border border-outline-variant text-on-surface',
    hover: 'hover:bg-surface-subtle',
    disabled: 'bg-surface-subtle border border-outline-variant text-on-surface-muted opacity-60',
  },
  /** A secondary button that should not draw attention, such as Deactivate. */
  muted: {
    rest: 'bg-surface border border-outline-variant text-on-surface-muted',
    hover: 'hover:bg-surface-subtle',
  },
  destructive: {
    rest: 'bg-surface border border-outline-variant text-danger',
    hover: 'hover:bg-danger-container',
  },
  tertiary: { rest: 'text-on-surface-muted', hover: 'hover:text-on-surface' },
} satisfies Record<string, Variant>

const SIZES = {
  /** The bar at the bottom of a phone form. */
  xl: 'px-gutter-md py-2.5 text-label-lg',
  /** The main action of a page or form. */
  lg: 'px-gutter-md py-gutter-sm text-label-lg',
  /** Several actions side by side in a page header. */
  toolbar: 'px-gutter-sm py-gutter-sm text-label-lg',
  /** Actions in phone cards. */
  touch: 'px-gutter-sm py-2 text-label-md',
  md: 'px-gutter-md py-1.5 text-label-md',
  sm: 'px-gutter-sm py-1.5 text-label-md',
  xs: 'px-gutter-sm py-1 text-label-md',
  /** Phone headers. */
  compact: 'px-gutter-sm py-1.5 text-label-sm',
  /** Actions in table rows. */
  row: 'px-gutter-sm py-1 text-label-sm',
}

const GAPS = { xs: 'gap-gutter-xs', sm: 'gap-gutter-sm' }

export interface ButtonStyle {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  /** Space between icon and text. */
  gap?: keyof typeof GAPS
  fullWidth?: boolean
}

export function buttonClasses(
  { variant = 'primary', size = 'lg', gap, fullWidth }: ButtonStyle,
  disabled = false,
): string {
  const { rest, hover, disabled: dimmed = `${rest} opacity-50` }: Variant = VARIANTS[variant]
  return classNames(
    'inline-flex shrink-0 items-center justify-center rounded font-label transition-colors duration-state-change',
    GAPS[gap ?? (size === 'lg' || size === 'xl' ? 'sm' : 'xs')],
    SIZES[size],
    disabled ? classNames('cursor-not-allowed', dimmed) : classNames(rest, hover),
    fullWidth && 'w-full',
  )
}
