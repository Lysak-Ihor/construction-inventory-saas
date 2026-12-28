import { Outlet } from 'react-router'
import { useWorkspace } from '../../context/useApp'
import type { Permission } from '../../domain/permissions'
import { ForbiddenPage } from '../../pages/StatePages'
import { AppShell } from './AppShell'

interface RequirePermissionProps {
  permission: Permission
  /** For pages without the sidebar. The refusal is shown with it, so there is a way on. */
  outsideShell?: boolean
}

/** Shows the pages below it only to roles with a permission. */
export function RequirePermission({ permission, outsideShell }: RequirePermissionProps) {
  const { can } = useWorkspace()
  if (can(permission)) return <Outlet />
  const refusal = <ForbiddenPage permission={permission} />
  return outsideShell ? <AppShell>{refusal}</AppShell> : refusal
}
