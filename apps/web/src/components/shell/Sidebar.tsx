import { NavLink } from 'react-router'
import { useApp, useWorkspace } from '../../context/useApp'
import { CountBadge } from '../Badge'
import { classNames } from '../classNames'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { SHORT_ROLE_NAMES } from '../roleNames'
import { CompanySwitcher } from './CompanySwitcher'
import { navItems, pendingCount, REQUESTS } from './navigation'

export function Sidebar() {
  const { dispatch } = useApp()
  const workspace = useWorkspace()
  const { user, role } = workspace
  const pending = pendingCount(workspace)

  return (
    <aside className="w-64 shrink-0 border-r border-outline-variant bg-surface">
      {/* The column is as tall as the page. What is in it stays in view. */}
      <div className="sticky top-0 flex h-screen flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex flex-col gap-gutter-md border-b border-outline-variant p-gutter-md">
            <Logo />
            <CompanySwitcher />
          </div>
          <nav aria-label="Main navigation" className="flex flex-col gap-gutter-xs p-gutter-sm">
            {navItems(workspace).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  classNames(
                    'flex items-center justify-between rounded px-gutter-sm py-gutter-sm font-label text-label-lg',
                    isActive
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-body hover:bg-surface-subtle',
                  )
                }
              >
                <span className="flex items-center gap-gutter-sm">
                  <Icon name={item.icon} />
                  {item.label}
                </span>
                {item === REQUESTS && pending > 0 && <CountBadge count={pending} label="pending" />}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm border-t border-outline-variant p-gutter-md">
          <div className="min-w-0">
            <p className="truncate font-label text-label-lg text-on-surface">{user.name}</p>
            <p className="truncate font-body text-body-sm text-on-surface-muted" title={user.email}>
              {user.email}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <span className="rounded-full bg-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-primary-container">
              {SHORT_ROLE_NAMES[role]}
            </span>
            <button
              type="button"
              onClick={() => dispatch({ type: 'session/end' })}
              className="-my-1.5 py-1.5 font-label text-label-sm text-primary hover:underline"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
