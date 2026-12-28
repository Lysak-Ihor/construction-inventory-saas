import { type Actor, RuleError } from '../domain/actor'
import {
  addAssetType,
  addManualEntry,
  type AssetInput,
  buyOutLease,
  clearMaintenance,
  createAsset,
  flagMaintenance,
  hasHistory,
  type ManualEntryInput,
  renameAssetType,
  retireAsset,
  setAssetTypeActive,
  updateAsset,
} from '../domain/assets'
import {
  approveRequest,
  cancelRequest,
  cancelReservation,
  declineRequest,
  type RequestInput,
  submitRequest,
} from '../domain/bookings'
import { advance } from '../domain/clock'
import {
  changeRole,
  type CompanyInput,
  createCompany,
  endSession,
  findUserByEmail,
  inviteMember,
  removeMember,
  resendInvite,
  revokeInvite,
  signUp,
  type SignUpInput,
  startSession,
  switchCompany,
  updateCompany,
} from '../domain/company'
import {
  createCustomer,
  createJob,
  type CustomerInput,
  renameJob,
  setCustomerActive,
  setJobActive,
  updateCustomer,
} from '../domain/directory'
import { ROLE_NAMES } from '../domain/permissions'
import { localDate } from '../domain/time'
import type { AppData, Cents, Instant, Role } from '../domain/types'

export type Action =
  | { type: 'clock/tick' }
  | { type: 'notice/dismiss' }
  | { type: 'session/start'; userId: string }
  | { type: 'session/signUp'; input: SignUpInput }
  | { type: 'session/end' }
  | { type: 'company/switch'; companyId: string }
  | { type: 'company/create'; input: CompanyInput }
  | { type: 'company/update'; input: CompanyInput }
  | { type: 'member/invite'; email: string; role: Role }
  | { type: 'member/changeRole'; membershipId: string; role: Role }
  | { type: 'member/remove'; membershipId: string }
  | { type: 'invite/resend'; inviteId: string }
  | { type: 'invite/revoke'; inviteId: string }
  | { type: 'assetType/add'; name: string }
  | { type: 'assetType/rename'; typeId: string; name: string }
  | { type: 'assetType/setActive'; typeId: string; active: boolean }
  | { type: 'asset/create'; assetId: string; input: AssetInput }
  | { type: 'asset/update'; assetId: string; input: AssetInput }
  | { type: 'asset/retire'; assetId: string }
  | { type: 'asset/flagMaintenance'; assetId: string; note: string }
  | { type: 'asset/clearMaintenance'; assetId: string }
  | { type: 'asset/buyOut'; assetId: string; priceCents: Cents }
  | { type: 'ledger/addManual'; assetId: string; input: ManualEntryInput }
  | { type: 'customer/create'; input: CustomerInput }
  | { type: 'customer/update'; customerId: string; input: CustomerInput }
  | { type: 'customer/setActive'; customerId: string; active: boolean }
  | { type: 'job/create'; customerId: string; name: string }
  | { type: 'job/rename'; jobId: string; name: string }
  | { type: 'job/setActive'; jobId: string; active: boolean }
  | { type: 'request/submit'; input: RequestInput }
  | { type: 'request/approve'; requestId: string }
  | { type: 'request/decline'; requestId: string; reason: string }
  | { type: 'request/cancel'; requestId: string }
  | { type: 'reservation/cancel'; reservationId: string }

/** A short message about the last action. */
export interface Notice {
  id: number
  tone: 'success' | 'error'
  text: string
}

export interface AppState {
  /** The only part that is saved. */
  data: AppData
  now: Instant
  notice: Notice | null
}

/**
 * Pure: the time comes in with the action. Every action first catches up with the clock, so a rule
 * never looks at a reservation that should already have started or ended.
 */
export function reducer(state: AppState, { now, ...action }: Action & { now: Instant }): AppState {
  if (action.type === 'notice/dismiss') return { ...state, notice: null }

  const data = advance(state.data, now)
  if (action.type === 'clock/tick') return { ...state, data, now }

  const say = (tone: Notice['tone'], text: string): Notice => ({
    id: (state.notice?.id ?? 0) + 1,
    tone,
    text,
  })
  try {
    const result = perform(data, action, now)
    const notice = result.text ? say(result.failed ? 'error' : 'success', result.text) : null
    return { data: result.data, now, notice }
  } catch (error) {
    if (!(error instanceof RuleError)) throw error
    return { data, now, notice: say('error', error.message) }
  }
}

interface Result {
  data: AppData
  text?: string
  failed?: boolean
}

type PerformedAction = Exclude<Action, { type: 'clock/tick' | 'notice/dismiss' }>

function perform(data: AppData, action: PerformedAction, now: Instant): Result {
  // Actions that work without an open company.
  switch (action.type) {
    case 'session/start':
      return { data: startSession(data, action.userId, now) }
    case 'session/signUp':
      return { data: signUp(data, action.input, now) }
    case 'session/end':
      return { data: endSession(data) }
    case 'company/switch':
      return { data: switchCompany(data, signedInUserId(data), action.companyId) }
    case 'company/create':
      return {
        data: createCompany(data, signedInUserId(data), action.input),
        text: `${action.input.name.trim()} created.`,
      }
  }

  const actor = currentActor(data, now)
  switch (action.type) {
    case 'company/update':
      return { data: updateCompany(data, actor, action.input), text: 'Company settings saved.' }
    case 'member/invite': {
      const user = findUserByEmail(data, action.email)
      return {
        data: inviteMember(data, actor, action.email, action.role),
        text: user
          ? `${user.name} added as ${ROLE_NAMES[action.role]}.`
          : `Invitation created. ${action.email.trim().toLowerCase()} joins when they sign up with this email.`,
      }
    }
    case 'member/changeRole':
      return {
        data: changeRole(data, actor, action.membershipId, action.role),
        text: `Role changed to ${ROLE_NAMES[action.role]}.`,
      }
    case 'member/remove': {
      const member = data.memberships.find(({ id }) => id === action.membershipId)
      const user = data.users.find(({ id }) => id === member?.userId)
      const company = data.companies.find(({ id }) => id === actor.companyId)
      return {
        data: removeMember(data, actor, action.membershipId),
        text: user?.id === actor.userId ? `You left ${company?.name}.` : `${user?.name} removed.`,
      }
    }
    case 'invite/resend':
      return { data: resendInvite(data, actor, action.inviteId), text: 'Invitation renewed.' }
    case 'invite/revoke':
      return { data: revokeInvite(data, actor, action.inviteId), text: 'Invitation revoked.' }

    // The dialog for types stays open and shows these changes itself.
    case 'assetType/add':
      return { data: addAssetType(data, actor, action.name) }
    case 'assetType/rename':
      return { data: renameAssetType(data, actor, action.typeId, action.name) }
    case 'assetType/setActive':
      return { data: setAssetTypeActive(data, actor, action.typeId, action.active) }

    case 'asset/create':
      return {
        data: createAsset(data, actor, action.assetId, action.input),
        text: `${action.input.number.trim()} added to the catalog.`,
      }
    case 'asset/update':
      return {
        data: updateAsset(data, actor, action.assetId, action.input),
        text: `${action.input.number.trim()} updated.`,
      }
    case 'asset/retire': {
      const number = assetNumber(data, action.assetId)
      return {
        data: retireAsset(data, actor, action.assetId),
        text: `${number} ${hasHistory(data, action.assetId) ? 'archived' : 'deleted'}.`,
      }
    }
    case 'asset/flagMaintenance':
      return {
        data: flagMaintenance(data, actor, action.assetId, action.note),
        text: `${assetNumber(data, action.assetId)} now needs maintenance and cannot be booked.`,
      }
    case 'asset/clearMaintenance':
      return {
        data: clearMaintenance(data, actor, action.assetId),
        text: `${assetNumber(data, action.assetId)} can be booked again.`,
      }
    case 'asset/buyOut':
      return {
        data: buyOutLease(data, actor, action.assetId, action.priceCents),
        text: `${assetNumber(data, action.assetId)} bought out.`,
      }
    case 'ledger/addManual':
      return {
        data: addManualEntry(data, actor, action.assetId, action.input),
        text: 'Entry posted to the ledger.',
      }

    case 'customer/create':
      return {
        data: createCustomer(data, actor, action.input),
        text: `${action.input.name.trim()} added.`,
      }
    case 'customer/update':
      return {
        data: updateCustomer(data, actor, action.customerId, action.input),
        text: `${action.input.name.trim()} updated.`,
      }
    case 'customer/setActive':
      return { data: setCustomerActive(data, actor, action.customerId, action.active) }
    case 'job/create':
      return {
        data: createJob(data, actor, action.customerId, action.name),
        text: `${action.name.trim()} added.`,
      }
    case 'job/rename':
      return {
        data: renameJob(data, actor, action.jobId, action.name),
        text: `Job renamed to ${action.name.trim()}.`,
      }
    case 'job/setActive':
      return { data: setJobActive(data, actor, action.jobId, action.active) }

    case 'request/submit': {
      const next = submitRequest(data, actor, action.input)
      return { data: next, text: `${next.requests.at(-1)?.number} submitted for approval.` }
    }
    case 'request/approve': {
      const next = approveRequest(data, actor, action.requestId)
      const request = next.requests.find(({ id }) => id === action.requestId)
      if (request?.status === 'failed') {
        return { data: next, text: `${request.number} failed: ${request.reason}.`, failed: true }
      }
      return {
        data: next,
        text: `${request?.number} approved as ${next.reservations.at(-1)?.number}.`,
      }
    }
    case 'request/decline':
      return {
        data: declineRequest(data, actor, action.requestId, action.reason),
        text: `${requestNumber(data, action.requestId)} declined.`,
      }
    case 'request/cancel':
      return {
        data: cancelRequest(data, actor, action.requestId),
        text: `${requestNumber(data, action.requestId)} canceled.`,
      }
    case 'reservation/cancel': {
      const number = data.reservations.find(({ id }) => id === action.reservationId)?.number
      return {
        data: cancelReservation(data, actor, action.reservationId),
        text: `${number} canceled.`,
      }
    }
  }
}

function signedInUserId(data: AppData): string {
  if (!data.currentUserId) throw new RuleError('Sign in to continue.')
  return data.currentUserId
}

function currentActor(data: AppData, now: Instant): Actor {
  const userId = signedInUserId(data)
  const company = data.companies.find(({ id }) => id === data.currentCompanyId)
  const membership = data.memberships.find(
    (member) => member.userId === userId && member.companyId === company?.id,
  )
  if (!company || !membership) throw new RuleError('You are not a member of this company.')
  return {
    userId,
    companyId: company.id,
    role: membership.role,
    timeZone: company.timeZone,
    now,
    today: localDate(now, company.timeZone),
  }
}

function assetNumber(data: AppData, assetId: string): string | undefined {
  return data.assets.find(({ id }) => id === assetId)?.number
}

function requestNumber(data: AppData, requestId: string): string | undefined {
  return data.requests.find(({ id }) => id === requestId)?.number
}
