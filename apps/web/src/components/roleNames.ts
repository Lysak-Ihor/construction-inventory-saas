import { ROLE_NAMES } from '../domain/permissions'
import type { Role } from '../domain/types'

/** For places where the full name does not fit. */
export const SHORT_ROLE_NAMES: Record<Role, string> = {
  ...ROLE_NAMES,
  equipment_manager: 'Equip. Mgr',
}
