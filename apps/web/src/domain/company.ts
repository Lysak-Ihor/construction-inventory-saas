import { type Actor, findOwn, replaceById, requirePermission, RuleError, sameText } from './actor'
import type { AppData, Instant, Role } from './types'

const INVITE_DAYS = 7
const DAY_MS = 86_400_000

/** Every new company starts with these; Admins and Equipment Managers can change the list. */
const STARTER_ASSET_TYPES = ['Excavator', 'Crane', 'Loader', 'Compactor']

export function findUserByEmail(data: AppData, email: string) {
  return data.users.find((user) => sameText(user.email, email))
}

/** Signs a user in, joins the companies that invited them and reopens their last company. */
export function startSession(data: AppData, userId: string, now: Instant): AppData {
  const joined = acceptInvites(data, userId, now)
  const user = joined.users.find(({ id }) => id === userId)
  if (!user) throw new RuleError('This account no longer exists.')
  const own = joined.memberships.filter((membership) => membership.userId === userId)
  const last = own.find((membership) => membership.companyId === user.lastCompanyId) ?? own[0]
  return openCompany({ ...joined, currentUserId: userId }, last?.companyId ?? null)
}

export function endSession(data: AppData): AppData {
  return { ...data, currentUserId: null, currentCompanyId: null }
}

export interface SignUpInput {
  name: string
  email: string
  passwordDigest: string
  timeZone: string
}

/** Creates an account. Invited people join that company; everyone else gets one of their own. */
export function signUp(data: AppData, input: SignUpInput, now: Instant): AppData {
  const name = input.name.trim()
  if (!name) throw new RuleError('Enter your name.')
  if (findUserByEmail(data, input.email)) {
    throw new RuleError('There is already an account with this email.')
  }
  const userId = `user-${data.nextId}`
  const withUser: AppData = {
    ...data,
    nextId: data.nextId + 1,
    users: [
      ...data.users,
      {
        id: userId,
        name,
        email: input.email.trim().toLowerCase(),
        passwordDigest: input.passwordDigest,
        lastCompanyId: null,
      },
    ],
  }
  const session = startSession(withUser, userId, now)
  if (session.currentCompanyId) return session
  return createCompany(session, userId, { name: `${name}'s Company`, timeZone: input.timeZone })
}

function acceptInvites(data: AppData, userId: string, now: Instant): AppData {
  const user = data.users.find(({ id }) => id === userId)
  if (!user) return data
  let next = data
  for (const invite of data.invites) {
    if (!sameText(invite.email, user.email) || invite.expiresAt <= now) continue
    next = {
      ...addMember(next, invite.companyId, userId, invite.role),
      invites: next.invites.filter(({ id }) => id !== invite.id),
    }
  }
  return next
}

function addMember(data: AppData, companyId: string, userId: string, role: Role): AppData {
  return {
    ...data,
    nextId: data.nextId + 1,
    memberships: [
      ...data.memberships,
      { id: `member-${data.nextId}`, companyId, userId, role },
    ],
  }
}

function openCompany(data: AppData, companyId: string | null): AppData {
  return {
    ...data,
    currentCompanyId: companyId,
    users: replaceById(data.users, data.currentUserId ?? '', { lastCompanyId: companyId }),
  }
}

export function switchCompany(data: AppData, userId: string, companyId: string): AppData {
  const member = data.memberships.some(
    (membership) => membership.userId === userId && membership.companyId === companyId,
  )
  if (!member) throw new RuleError('You are not a member of this company.')
  return openCompany(data, companyId)
}

export interface CompanyInput {
  name: string
  timeZone: string
}

/** Any signed-in user can create a company. They become its first Admin and it opens right away. */
export function createCompany(data: AppData, userId: string, input: CompanyInput): AppData {
  const name = input.name.trim()
  if (!name) throw new RuleError('Enter a company name.')
  const companyId = `company-${data.nextId}`
  const withCompany: AppData = {
    ...data,
    nextId: data.nextId + 1 + STARTER_ASSET_TYPES.length,
    companies: [
      ...data.companies,
      {
        id: companyId,
        name,
        timeZone: input.timeZone,
        nextRequestNumber: 1,
        nextReservationNumber: 1,
        nextInvoiceNumber: 1,
      },
    ],
    assetTypes: [
      ...data.assetTypes,
      ...STARTER_ASSET_TYPES.map((typeName, index) => ({
        id: `type-${data.nextId + 1 + index}`,
        companyId,
        name: typeName,
        active: true,
      })),
    ],
  }
  return openCompany(addMember(withCompany, companyId, userId, 'admin'), companyId)
}

export function updateCompany(data: AppData, actor: Actor, input: CompanyInput): AppData {
  requirePermission(actor, 'company.manage')
  const name = input.name.trim()
  if (!name) throw new RuleError('Enter a company name.')
  return {
    ...data,
    companies: replaceById(data.companies, actor.companyId, { name, timeZone: input.timeZone }),
  }
}

/** Why someone cannot be invited, or null when they can. */
export function inviteProblem(
  data: AppData,
  companyId: string,
  email: string,
  now: Instant,
): string | null {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address.'
  const user = findUserByEmail(data, email)
  const member = data.memberships.some(
    (membership) => membership.companyId === companyId && membership.userId === user?.id,
  )
  if (member) return `${user?.name} is already a member.`
  const invited = data.invites.some(
    (invite) =>
      invite.companyId === companyId && sameText(invite.email, email) && invite.expiresAt > now,
  )
  return invited ? 'This person already has a pending invitation.' : null
}

/** Invites a person. Someone who already has an account joins at once. */
export function inviteMember(data: AppData, actor: Actor, email: string, role: Role): AppData {
  requirePermission(actor, 'company.manage')
  const problem = inviteProblem(data, actor.companyId, email, actor.now)
  if (problem) throw new RuleError(problem)
  // An expired invitation to the same person is replaced by the new one.
  const invites = data.invites.filter(
    (invite) => invite.companyId !== actor.companyId || !sameText(invite.email, email),
  )
  const user = findUserByEmail(data, email)
  if (user) return addMember({ ...data, invites }, actor.companyId, user.id, role)
  return {
    ...data,
    nextId: data.nextId + 1,
    invites: [
      ...invites,
      {
        id: `invite-${data.nextId}`,
        companyId: actor.companyId,
        email: email.trim().toLowerCase(),
        role,
        expiresAt: inviteExpiry(actor.now),
      },
    ],
  }
}

export function resendInvite(data: AppData, actor: Actor, inviteId: string): AppData {
  requirePermission(actor, 'company.manage')
  findOwn(data.invites, inviteId, actor)
  return {
    ...data,
    invites: replaceById(data.invites, inviteId, { expiresAt: inviteExpiry(actor.now) }),
  }
}

export function revokeInvite(data: AppData, actor: Actor, inviteId: string): AppData {
  requirePermission(actor, 'company.manage')
  findOwn(data.invites, inviteId, actor)
  return { ...data, invites: data.invites.filter(({ id }) => id !== inviteId) }
}

function inviteExpiry(now: Instant): Instant {
  return new Date(Date.parse(now) + INVITE_DAYS * DAY_MS).toISOString()
}

/** Whole days until an invitation expires, rounded up. Zero or less means it has expired. */
export function inviteDaysLeft(expiresAt: Instant, now: Instant): number {
  return Math.ceil((Date.parse(expiresAt) - Date.parse(now)) / DAY_MS)
}

/** A company always keeps at least one Admin. */
export function isLastAdmin(data: AppData, membershipId: string): boolean {
  const membership = data.memberships.find(({ id }) => id === membershipId)
  if (membership?.role !== 'admin') return false
  return !data.memberships.some(
    (other) =>
      other.companyId === membership.companyId &&
      other.role === 'admin' &&
      other.id !== membershipId,
  )
}

export function changeRole(
  data: AppData,
  actor: Actor,
  membershipId: string,
  role: Role,
): AppData {
  requirePermission(actor, 'company.manage')
  findOwn(data.memberships, membershipId, actor)
  if (role !== 'admin' && isLastAdmin(data, membershipId)) {
    throw new RuleError('A company needs at least one Admin.')
  }
  return { ...data, memberships: replaceById(data.memberships, membershipId, { role }) }
}

/** Takes a member out of this company only. Removing yourself opens your next company. */
export function removeMember(data: AppData, actor: Actor, membershipId: string): AppData {
  requirePermission(actor, 'company.manage')
  const membership = findOwn(data.memberships, membershipId, actor)
  if (isLastAdmin(data, membershipId)) {
    throw new RuleError('A company needs at least one Admin.')
  }
  const memberships = data.memberships.filter(({ id }) => id !== membershipId)
  if (membership.userId !== actor.userId) return { ...data, memberships }
  const next = memberships.find(({ userId }) => userId === actor.userId)
  return openCompany({ ...data, memberships }, next?.companyId ?? null)
}
