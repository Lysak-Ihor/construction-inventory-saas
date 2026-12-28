import type { Role } from './types'

const EVERY_ROLE: Role[] = ['admin', 'pm', 'equipment_manager', 'foreman']
const OFFICE: Role[] = ['admin', 'pm', 'equipment_manager']

/** Who may do what (SRS 2.3). Used by the pages to show actions and by the reducer to refuse them. */
const PERMISSIONS = {
  'assets.manage': ['admin', 'equipment_manager'],
  'maintenance.set': OFFICE,
  'finance.view': OFFICE,
  'customers.manage': OFFICE,
  'requests.create': EVERY_ROLE,
  'requests.decide': OFFICE,
  'bookings.viewAll': OFFICE,
  'reservations.cancel': OFFICE,
  'company.manage': ['admin'],
} satisfies Record<string, Role[]>

export type Permission = keyof typeof PERMISSIONS

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as Role[]).includes(role)
}

export const ROLE_NAMES: Record<Role, string> = {
  admin: 'Admin',
  pm: 'PM',
  equipment_manager: 'Equipment Manager',
  foreman: 'Foreman',
}
