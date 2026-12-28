import { classNames } from './classNames'

/**
 * Every icon in src/fonts/material-symbols-outlined.woff2. To use another one, add its name here
 * and download the font again with the same list (see README.md).
 */
export type IconName =
  | 'add'
  | 'archive'
  | 'arrow_back'
  | 'arrow_downward'
  | 'arrow_upward'
  | 'build'
  | 'calendar_month'
  | 'check'
  | 'check_circle'
  | 'chevron_left'
  | 'chevron_right'
  | 'close'
  | 'construction'
  | 'delete'
  | 'domain'
  | 'download'
  | 'edit'
  | 'error'
  | 'event_available'
  | 'event_upcoming'
  | 'group'
  | 'info'
  | 'lock'
  | 'logout'
  | 'menu'
  | 'pending_actions'
  | 'person_add'
  | 'picture_as_pdf'
  | 'precision_manufacturing'
  | 'receipt_long'
  | 'schedule'
  | 'search'
  | 'unfold_more'

const SIZES = {
  12: 'text-[12px]',
  13: 'text-[13px]',
  14: 'text-[14px]',
  15: 'text-[15px]',
  16: 'text-[16px]',
  18: 'text-[18px]',
  20: 'text-[20px]',
}

export type IconSize = keyof typeof SIZES

interface IconProps {
  name: IconName
  size?: IconSize
  className?: string
}

/** Decorative: always put it next to text, or inside a control that has a label. */
export function Icon({ name, size = 18, className }: IconProps) {
  return (
    <span
      className={classNames('material-symbols-outlined', SIZES[size], className)}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
