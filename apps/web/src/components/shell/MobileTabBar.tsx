import { NavLink, useLocation } from 'react-router'
import { useWorkspace } from '../../context/useApp'
import { classNames } from '../classNames'
import { Icon } from '../Icon'
import { pendingCount, REQUESTS, tabItems } from './navigation'

export function MobileTabBar() {
  const workspace = useWorkspace()
  const { pathname } = useLocation()
  const pending = pendingCount(workspace)

  return (
    <nav
      aria-label="Primary mobile tabs"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 gap-1 border-t border-outline-variant bg-surface px-gutter-sm py-1.5"
    >
      {tabItems(workspace, pathname).map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            classNames(
              'relative flex flex-col items-center justify-center rounded py-1 font-label text-label-sm',
              isActive ? 'text-primary' : 'text-on-surface-body hover:text-on-surface',
            )
          }
        >
          <Icon name={item.icon} size={20} />
          <span>{item.tabLabel ?? item.label}</span>
          {item === REQUESTS && pending > 0 && (
            <span className="absolute top-0.5 right-4 rounded-full bg-accent-container px-1 font-label text-[10px] leading-tight text-on-accent-container tabular-nums">
              {pending}
              <span className="sr-only"> pending</span>
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
