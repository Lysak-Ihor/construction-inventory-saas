import { shortPersonName } from '../../components/personName'
import { SHORT_ROLE_NAMES } from '../../components/roleNames'
import type { Workspace } from '../../context/workspace'
import { bookingProblem, openMaintenance } from '../../domain/availability'
import { canCancelRequest } from '../../domain/bookings'
import { priceBooking } from '../../domain/pricing'
import { formatBookingDays, formatDuration, formatMoment, hoursBetween } from '../../domain/time'
import type {
  Asset,
  BookingRequest,
  Cents,
  Customer,
  Job,
  RequestStatus,
  Reservation,
} from '../../domain/types'

/** A request with everything its card shows. */
export interface RequestRow {
  request: BookingRequest
  asset: Asset
  customer: Customer
  job: Job
  /** "48h (2 days) · 26–28 Dec" */
  period: string
  /** "M. Hoffmann" */
  requester: string
  /** "M. Hoffmann (PM)" */
  requesterWithRole: string
  /**
   * At today's rates while pending, fixed once approved. Null for the other statuses and for roles
   * that do not see prices.
   */
  priceCents: Cents | null
  /** Why a pending request cannot be approved now. */
  conflict: string | null
  /** What an approval created. */
  reservation: Reservation | undefined
  /** "L. Weber · 19 Dec 15:00", or null while pending. */
  decision: string | null
  canCancel: boolean
}

/** Pending requests come soonest start first, all others latest decision first. */
export function requestRows(workspace: Workspace, status: RequestStatus): RequestRow[] {
  const requests = workspace.requests.filter((request) => request.status === status)
  const sorted =
    status === 'pending'
      ? requests.sort((a, b) => a.startAt.localeCompare(b.startAt))
      : requests.sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))
  return sorted.map((request) => requestRow(workspace, request))
}

function requestRow(workspace: Workspace, request: BookingRequest): RequestRow {
  const { allReservations, company, members, role, user } = workspace
  const { startAt, endAt, status, decidedAt } = request
  // Records are archived or deactivated but never deleted while a request uses them.
  const asset = workspace.findAsset(request.assetId)!
  const customer = workspace.findCustomer(request.customerId)!
  const job = workspace.findJob(request.jobId)!
  const reservation = allReservations.find(({ requestId }) => requestId === request.id)
  const hours = hoursBetween(startAt, endAt)

  const requester = shortPersonName(workspace.findUser(request.requestedBy)?.name ?? 'Unknown')
  const requesterRole = members.find(({ userId }) => userId === request.requestedBy)?.role
  const decider = workspace.findUser(request.decidedBy)

  let priceCents: Cents | null = null
  if (workspace.can('finance.view')) {
    if (reservation) priceCents = reservation.price.totalCents
    else if (status === 'pending') priceCents = priceBooking(hours, asset.rates).totalCents
  }

  return {
    request,
    asset,
    customer,
    job,
    period: [
      hours < 24 ? `${hours}h` : `${hours}h (${formatDuration(hours)})`,
      formatBookingDays(startAt, endAt, company.timeZone),
    ].join(' · '),
    requester,
    requesterWithRole: requesterRole
      ? `${requester} (${SHORT_ROLE_NAMES[requesterRole]})`
      : requester,
    priceCents,
    conflict: status === 'pending' ? conflictOf(workspace, asset, request) : null,
    reservation,
    decision: decidedAt
      ? [decider && shortPersonName(decider.name), formatMoment(decidedAt, company.timeZone)]
          .filter(Boolean)
          .join(' · ')
      : null,
    canCancel: canCancelRequest({ userId: user.id, role }, request),
  }
}

function conflictOf(
  { allReservations, company }: Workspace,
  asset: Asset,
  request: BookingRequest,
): string | null {
  const maintenance = openMaintenance(asset)
  if (maintenance && !asset.archivedAt) {
    const note = maintenance.note && ` (${maintenance.note})`
    return `Needs maintenance — booking blocked${note}`
  }
  return bookingProblem(asset, request, allReservations, company.timeZone)
}
