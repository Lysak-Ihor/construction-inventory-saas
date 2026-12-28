import { NavLink } from 'react-router'
import { useApp, useWorkspace } from '../../context/useApp'
import { ROLE_NAMES } from '../../domain/permissions'
import { CountBadge } from '../Badge'
import { classNames } from '../classNames'
import { Icon } from '../Icon'
import { CompanySwitcher } from './CompanySwitcher'
import { navItems, pendingCount, REQUESTS } from './navigation'

/** The drawer under the phone header: company, every page the role can open, and sign-out. */
export function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  const { dispatch } = useApp()
  const workspace = useWorkspace()
  const pending = pendingCount(workspace)

  return (
    <div className="flex flex-col gap-gutter-md border-b border-outline-variant bg-surface p-gutter-md">
      <CompanySwitcher showRole />
      <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-gutter-xs">
        {navItems(workspace).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              classNames(
                'flex items-center justify-between rounded px-gutter-sm py-gutter-sm font-label text-label-md',
                item.to === '/settings' && 'col-span-2',
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-body hover:bg-surface-subtle',
              )
            }
          >
            <span className="flex items-center gap-gutter-xs">
              <Icon name={item.icon} />
              {item.menuLabel ?? item.label}
            </span>
            {item === REQUESTS && pending > 0 && <CountBadge count={pending} label="pending" />}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm">
        <span className="min-w-0 truncate font-body text-body-sm text-on-surface-muted">
          {workspace.user.name} ({ROLE_NAMES[workspace.role]})
        </span>
        <button
          type="button"
          onClick={() => dispatch({ type: 'session/end' })}
          className="shrink-0 font-label text-label-md text-primary"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
