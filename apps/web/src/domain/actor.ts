import { can, type Permission } from './permissions'
import type { Instant, LocalDate, Role } from './types'

/** Who is acting, in which company, and when. Every rule takes the time from here. */
export interface Actor {
  userId: string
  companyId: string
  role: Role
  timeZone: string
  now: Instant
  today: LocalDate
}

/** A refused action. The message is shown to the user as it is. */
export class RuleError extends Error {}

export function requirePermission(actor: Actor, permission: Permission): void {
  if (!can(actor.role, permission)) throw new RuleError('Your role does not allow this.')
}

/** Finds a record of the actor's own company, so one company can never touch another's data. */
export function findOwn<T extends { id: string; companyId: string }>(
  list: T[],
  id: string,
  actor: Actor,
): T {
  const record = list.find((item) => item.id === id && item.companyId === actor.companyId)
  if (!record) throw new RuleError('This record no longer exists.')
  return record
}

export function replaceById<T extends { id: string }>(
  list: T[],
  id: string,
  change: Partial<T>,
): T[] {
  return list.map((item) => (item.id === id ? { ...item, ...change } : item))
}

export function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}
