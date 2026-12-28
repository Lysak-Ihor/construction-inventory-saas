import type { ReactNode } from 'react'
import { classNames } from './classNames'
import { Icon, type IconName } from './Icon'

const KPI_SIZES = {
  md: {
    card: 'gap-gutter-xs p-gutter-md',
    label: 'text-label-md',
    value: 'font-headline text-headline-lg',
    note: '',
  },
  lg: {
    card: 'gap-gutter-xs p-gutter-lg',
    label: 'text-label-md',
    value: 'font-headline text-headline-lg',
    note: '',
  },
  /** Two in a row on phones. */
  sm: {
    card: 'gap-0.5 p-gutter-sm',
    label: 'text-label-sm',
    value: 'font-headline text-headline-sm',
    note: 'tabular-nums',
  },
  /** Three in a row on phones. */
  xs: {
    card: 'gap-0.5 p-gutter-sm',
    label: 'text-label-sm leading-6',
    value: 'font-label text-label-lg',
    note: '',
  },
}

interface KpiCardProps {
  label: string
  value: string
  note?: string
  /** Colors the value by gain or loss. */
  trend?: 'gain' | 'loss'
  /** Colors the note like the value. */
  trendNote?: boolean
  size?: keyof typeof KPI_SIZES
}

export function KpiCard({ label, value, note, trend, trendNote, size = 'md' }: KpiCardProps) {
  const styles = KPI_SIZES[size]
  const trendColor = trend && (trend === 'gain' ? 'text-success' : 'text-danger')
  return (
    <article
      className={classNames(
        'flex min-w-0 flex-col rounded-md border border-outline-variant bg-surface',
        styles.card,
      )}
    >
      <span className={classNames('font-label text-on-surface-muted', styles.label)}>{label}</span>
      <p className={classNames('tabular-nums', styles.value, trendColor ?? 'text-on-surface')}>
        {value}
      </p>
      {note && (
        <span
          className={classNames(
            'font-body text-body-sm',
            styles.note,
            (trendNote && trendColor) || 'text-on-surface-muted',
          )}
        >
          {note}
        </span>
      )}
    </article>
  )
}

interface ActionCardProps {
  icon: IconName
  title: string
  text: ReactNode
  actions?: ReactNode
}

/** Something that needs attention, such as a lease that ends, and what can be done about it. */
export function ActionCard({ icon, title, text, actions }: ActionCardProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-warning bg-warning-container p-gutter-md">
      <div className="flex items-start gap-gutter-sm">
        <Icon name={icon} size={20} className="mt-0.5 shrink-0 text-on-warning-container" />
        <div>
          <h2 className="font-title text-title-md text-on-warning-container">{title}</h2>
          <p className="font-body text-body-sm text-on-warning-container">{text}</p>
        </div>
      </div>
      {actions && <div className="flex items-center gap-gutter-sm">{actions}</div>}
    </section>
  )
}

const ALERT_TONES = {
  success: 'bg-success-container text-on-success-container',
  danger: 'bg-danger-container text-on-danger-container',
  neutral: 'border border-outline-variant bg-surface-subtle text-on-surface-body',
}

interface AlertProps {
  tone: keyof typeof ALERT_TONES
  icon: IconName
  /** Announces changes, for messages that appear while the user is working. */
  live?: boolean
  children: ReactNode
}

/** One line of explanation inside a card or form. */
export function Alert({ tone, icon, live = false, children }: AlertProps) {
  return (
    <div
      role={live ? 'status' : undefined}
      className={classNames(
        'flex items-start gap-gutter-xs rounded p-gutter-sm font-body text-body-sm md:items-center',
        ALERT_TONES[tone],
      )}
    >
      <Icon name={icon} size={16} className="mt-0.5 shrink-0 md:mt-0" />
      <span className="min-w-0">{children}</span>
    </div>
  )
}
