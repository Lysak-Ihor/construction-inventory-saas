import type { Workspace } from '../../context/workspace'
import type { Permission } from '../../domain/permissions'
import type { IconName } from '../Icon'

export interface NavItem {
  to: string
  icon: IconName
  label: string
  /** In the phone menu, when it differs. */
  menuLabel?: string
  /** In the phone tab bar, when it differs. */
  tabLabel?: string
  /** Hidden from roles without it. */
  permission?: Permission
}

const ASSETS: NavItem = { to: '/assets', icon: 'construction', label: 'Assets' }
const AVAILABILITY: NavItem = {
  to: '/availability',
  icon: 'calendar_month',
  label: 'Availability',
  tabLabel: 'Calendar',
}
export const REQUESTS: NavItem = { to: '/requests', icon: 'pending_actions', label: 'Requests' }
const RESERVATIONS: NavItem = {
  to: '/reservations',
  icon: 'event_available',
  label: 'Reservations',
  tabLabel: 'Bookings',
}
const CUSTOMERS: NavItem = {
  to: '/customers-and-jobs',
  icon: 'domain',
  label: 'Customers & Jobs',
  menuLabel: 'Customers',
  tabLabel: 'Customers',
}
const INVOICES: NavItem = {
  to: '/invoices',
  icon: 'receipt_long',
  label: 'Invoices',
  permission: 'finance.view',
}
const USERS: NavItem = {
  to: '/settings',
  icon: 'group',
  label: 'Users',
  menuLabel: 'Users & Company Settings',
  permission: 'company.manage',
}

const NAV_ITEMS = [
  ASSETS,
  AVAILABILITY,
  REQUESTS,
  RESERVATIONS,
  CUSTOMERS,
  INVOICES,
  USERS,
]

function isAllowed({ can }: Workspace, { permission }: NavItem): boolean {
  return !permission || can(permission)
}

export function navItems(workspace: Workspace): NavItem[] {
  return NAV_ITEMS.filter((item) => isAllowed(workspace, item))
}

/** Three fixed tabs, and a fourth for the current page when it is not one of those. */
export function tabItems(workspace: Workspace, pathname: string): NavItem[] {
  const fallback = isAllowed(workspace, INVOICES) ? INVOICES : RESERVATIONS
  const current = [RESERVATIONS, CUSTOMERS, INVOICES, USERS].find(
    (item) => pathname.startsWith(item.to) && isAllowed(workspace, item),
  )
  return [ASSETS, AVAILABILITY, REQUESTS, current ?? fallback]
}

/** Requests that wait for a decision. Foremen count their own. */
export function pendingCount(workspace: Workspace): number {
  return workspace.requests.filter(({ status }) => status === 'pending').length
}

/** "Nordbau" for "Nordbau Tiefbau GmbH", for the small line in phone headers. */
export function shortCompanyName(name: string): string {
  const [first, ...rest] = name.split(/\s+/)
  return rest.reduce((short, word) => (short.length < 5 ? `${short} ${word}` : short), first)
}
