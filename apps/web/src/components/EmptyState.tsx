import type { ReactNode } from 'react'
import { classNames } from './classNames'
import { Icon, type IconName } from './Icon'

interface EmptyStateProps {
  icon: IconName
  title: string
  text: string
  /** What to do next. */
  action?: ReactNode
  /** Red when access is refused or something expired. */
  tone?: 'neutral' | 'danger'
  /** Without its own card, for places that already are one. */
  bare?: boolean
}

/** Fills a place that has nothing to show, and says why. */
export function EmptyState({
  icon,
  title,
  text,
  action,
  tone = 'neutral',
  bare = false,
}: EmptyStateProps) {
  return (
    <section
      className={classNames(
        'flex flex-col items-center gap-gutter-md p-gutter-xl text-center',
        !bare && 'rounded-md border border-outline-variant bg-surface',
      )}
    >
      <span
        className={classNames(
          'inline-flex h-12 w-12 items-center justify-center rounded-full',
          tone === 'danger'
            ? 'bg-danger-container text-on-danger-container'
            : 'bg-surface-subtle text-on-surface-muted',
        )}
      >
        <Icon name={icon} size={20} />
      </span>
      <div className="flex max-w-md flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
        <p className="font-body text-body-md text-on-surface-muted">{text}</p>
      </div>
      {action}
    </section>
  )
}
