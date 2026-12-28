import type { ReactNode } from 'react'
import { useApp, useWorkspace } from '../../context/useApp'
import { usePageTitle } from '../../hooks/usePageTitle'
import { Button } from '../Button'
import { classNames } from '../classNames'
import { Icon } from '../Icon'

interface PageHeaderProps {
  title: string
  /** Where the page is. Starts with the company unless another parent is given. */
  crumb: string
  parent?: string
  /** For the browser tab, when it differs from the title. */
  tabTitle?: string
  /** Before the title, such as a link back. */
  before?: ReactNode
  /** Beside the title, such as a status. */
  badge?: ReactNode
  /** On the right. */
  actions?: ReactNode
  /** Puts several action buttons closer together. */
  tight?: boolean
}

/** The desktop header of every page inside the app. */
export function PageHeader({
  title,
  crumb,
  parent,
  tabTitle,
  before,
  badge,
  actions,
  tight,
}: PageHeaderProps) {
  const { company } = useWorkspace()
  usePageTitle(tabTitle ?? title)
  return (
    <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface px-gutter-lg py-gutter-sm">
      <div className="flex min-w-0 items-center gap-gutter-sm">
        {before}
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-label text-label-sm text-on-surface-muted"
          >
            <span>{parent ?? company.name}</span>
            <span aria-hidden="true">/</span>
            <span className="text-on-surface tabular-nums">{crumb}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-on-surface tabular-nums">{title}</h1>
            {badge}
          </div>
        </div>
      </div>
      {actions && (
        <div
          className={classNames(
            'flex flex-wrap items-center',
            tight ? 'gap-gutter-sm' : 'gap-gutter-md',
          )}
        >
          {actions}
        </div>
      )}
    </header>
  )
}

/** Reminds people which clock and currency the page uses. */
export function TimeZoneNote() {
  const { company } = useWorkspace()
  return (
    <span className="hidden items-center gap-gutter-xs rounded border border-outline-variant bg-surface-subtle px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-body lg:inline-flex">
      <Icon name="schedule" size={14} className="text-on-surface-muted" />
      <span>Times shown in {company.timeZone} · Currency: EUR</span>
    </span>
  )
}

export function SignOutButton() {
  const { dispatch } = useApp()
  return (
    <Button
      variant="secondary"
      size="sm"
      icon="logout"
      iconAtEnd
      onClick={() => dispatch({ type: 'session/end' })}
    >
      Sign Out
    </Button>
  )
}
