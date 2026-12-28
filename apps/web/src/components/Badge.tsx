import type { ReactNode } from 'react'
import { classNames } from './classNames'
import { Icon, type IconName } from './Icon'

export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'accent' | 'primary' | 'neutral'

const TONES: Record<Tone, string> = {
  success: 'bg-success-container text-on-success-container',
  info: 'bg-info-container text-on-info-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
  accent: 'bg-accent-container text-on-accent-container',
  primary: 'bg-primary-container text-on-primary-container',
  neutral: 'border border-outline-variant bg-surface-subtle text-on-surface-body',
}

const DOTS: Record<Tone, string> = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  danger: 'bg-danger',
  accent: 'bg-accent',
  primary: 'bg-primary',
  neutral: 'bg-on-surface-muted',
}

const SIZES = {
  md: 'px-gutter-sm py-gutter-xs text-label-sm',
  sm: 'px-gutter-sm py-0.5 text-label-sm',
  /** Tight rows on phones. */
  slim: 'px-gutter-xs py-0.5 text-label-sm',
  xs: 'px-1.5 py-0.5 text-[11px]',
}

interface BadgeProps {
  tone: Tone
  size?: keyof typeof SIZES
  /** Pills say what state something is in. Square badges describe what it is. */
  square?: boolean
  dot?: boolean
  icon?: IconName
  title?: string
  children: ReactNode
}

export function Badge({
  tone,
  size = 'sm',
  square = false,
  dot = false,
  icon,
  title,
  children,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={classNames(
        'inline-flex shrink-0 items-center gap-gutter-xs font-label tabular-nums',
        square ? 'rounded' : 'rounded-full',
        SIZES[size],
        TONES[tone],
      )}
    >
      {dot && (
        <span className={classNames('h-1.5 w-1.5 rounded-full', DOTS[tone])} aria-hidden="true" />
      )}
      {icon && <Icon name={icon} size={size === 'xs' ? 12 : 13} />}
      {children}
    </span>
  )
}

interface LockBadgeProps {
  /** Why it cannot be changed. */
  title?: string
  compact?: boolean
  children: ReactNode
}

/** Marks records that nobody can change: Append-Only, Read-Only, Non-Editable. */
export function LockBadge({ title, compact = false, children }: LockBadgeProps) {
  return (
    <span
      title={title}
      className={classNames(
        'inline-flex shrink-0 items-center gap-gutter-xs rounded border border-outline-variant bg-surface-subtle py-0.5 font-label text-label-sm text-on-surface-body',
        compact ? 'px-1.5' : 'px-gutter-sm',
      )}
    >
      <Icon name="lock" size={compact ? 13 : 14} />
      <span>{children}</span>
    </span>
  )
}

/** A number that waits for attention, such as pending requests. */
export function CountBadge({ count, label }: { count: number; label: string }) {
  return (
    <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-accent-container px-1.5 py-0.5 font-label text-label-sm text-on-accent-container tabular-nums">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{`${count} ${label}`}</span>
    </span>
  )
}
