import { type Actor, findOwn, replaceById, requirePermission, RuleError } from './actor'
import { addEntry } from './assets'
import { bookingProblem, type Period } from './availability'
import { can } from './permissions'
import { priceBooking } from './pricing'
import { hoursBetween, localDate } from './time'
import type { AppData, BookingRequest, Instant, Invoice, Reservation } from './types'

export interface RequestInput extends Period {
  assetId: string
  customerId: string
  jobId: string
}

const HOUR_MS = 3_600_000

/** Why a period cannot be booked by anyone, or null when it can. */
export function periodProblem({ startAt, endAt }: Period, now: Instant): string | null {
  const wholeHours = [startAt, endAt].every((instant) => Date.parse(instant) % HOUR_MS === 0)
  if (!wholeHours) return 'Start and end must be on whole hours.'
  if (endAt <= startAt) return 'The end must be at least 1 hour after the start.'
  if (startAt < now) return 'The start cannot be in the past.'
  return null
}

export function submitRequest(data: AppData, actor: Actor, input: RequestInput): AppData {
  requirePermission(actor, 'requests.create')
  const asset = findOwn(data.assets, input.assetId, actor)
  const customer = findOwn(data.customers, input.customerId, actor)
  const job = findOwn(data.jobs, input.jobId, actor)
  if (!customer.active) throw new RuleError(`${customer.name} is not active.`)
  if (!job.active || job.customerId !== customer.id) {
    throw new RuleError(`${job.name} is not an active job of ${customer.name}.`)
  }
  const problem =
    periodProblem(input, actor.now) ??
    bookingProblem(asset, input, data.reservations, actor.timeZone)
  if (problem) throw new RuleError(problem)

  const company = data.companies.find(({ id }) => id === actor.companyId)!
  const request: BookingRequest = {
    id: `request-${data.nextId}`,
    companyId: actor.companyId,
    number: `REQ-${company.nextRequestNumber}`,
    assetId: asset.id,
    customerId: customer.id,
    jobId: job.id,
    requestedBy: actor.userId,
    startAt: input.startAt,
    endAt: input.endAt,
    status: 'pending',
    reason: '',
    createdAt: actor.now,
    decidedBy: null,
    decidedAt: null,
  }
  return {
    ...data,
    nextId: data.nextId + 1,
    companies: replaceById(data.companies, company.id, {
      nextRequestNumber: company.nextRequestNumber + 1,
    }),
    requests: [...data.requests, request],
  }
}

/**
 * Approves a pending request. Availability is checked again: if the asset is no longer free the
 * request fails with the reason and no reservation is made.
 */
export function approveRequest(data: AppData, actor: Actor, requestId: string): AppData {
  requirePermission(actor, 'requests.decide')
  const request = findPending(data, actor, requestId)
  const asset = findOwn(data.assets, request.assetId, actor)
  const problem =
    request.startAt <= actor.now
      ? 'The start time passed without a decision'
      : bookingProblem(asset, request, data.reservations, actor.timeZone)
  if (problem) {
    return decide(data, request, { status: 'failed', reason: problem }, actor.userId, actor.now)
  }

  const company = data.companies.find(({ id }) => id === actor.companyId)!
  const reservation: Reservation = {
    id: `reservation-${data.nextId}`,
    companyId: actor.companyId,
    number: `RES-${company.nextReservationNumber}`,
    requestId: request.id,
    assetId: request.assetId,
    customerId: request.customerId,
    jobId: request.jobId,
    requestedBy: request.requestedBy,
    startAt: request.startAt,
    endAt: request.endAt,
    state: 'reserved',
    price: priceBooking(hoursBetween(request.startAt, request.endAt), asset.rates),
  }
  return decide(
    {
      ...data,
      nextId: data.nextId + 1,
      companies: replaceById(data.companies, company.id, {
        nextReservationNumber: company.nextReservationNumber + 1,
      }),
      reservations: [...data.reservations, reservation],
    },
    request,
    { status: 'approved' },
    actor.userId,
    actor.now,
  )
}

export function declineRequest(
  data: AppData,
  actor: Actor,
  requestId: string,
  reason: string,
): AppData {
  requirePermission(actor, 'requests.decide')
  const request = findPending(data, actor, requestId)
  return decide(
    data,
    request,
    { status: 'declined', reason: reason.trim() },
    actor.userId,
    actor.now,
  )
}

/** Foremen may cancel only what they asked for themselves. */
export function canCancelRequest(actor: Pick<Actor, 'userId' | 'role'>, request: BookingRequest) {
  return (
    request.status === 'pending' &&
    (request.requestedBy === actor.userId || can(actor.role, 'requests.decide'))
  )
}

export function cancelRequest(data: AppData, actor: Actor, requestId: string): AppData {
  const request = findPending(data, actor, requestId)
  if (!canCancelRequest(actor, request)) throw new RuleError('Your role does not allow this.')
  return decide(data, request, { status: 'canceled' }, actor.userId, actor.now)
}

function findPending(data: AppData, actor: Actor, requestId: string): BookingRequest {
  const request = findOwn(data.requests, requestId, actor)
  if (request.status !== 'pending') {
    throw new RuleError(`${request.number} is already ${request.status}.`)
  }
  return request
}

function decide(
  data: AppData,
  request: BookingRequest,
  outcome: Pick<BookingRequest, 'status'> & Partial<Pick<BookingRequest, 'reason'>>,
  decidedBy: string | null,
  decidedAt: Instant,
): AppData {
  return {
    ...data,
    requests: replaceById(data.requests, request.id, { ...outcome, decidedBy, decidedAt }),
  }
}

export function cancelReservation(data: AppData, actor: Actor, reservationId: string): AppData {
  requirePermission(actor, 'reservations.cancel')
  const reservation = findOwn(data.reservations, reservationId, actor)
  if (reservation.state !== 'reserved' || reservation.startAt <= actor.now) {
    throw new RuleError(`${reservation.number} has already started and cannot be canceled.`)
  }
  return {
    ...data,
    reservations: replaceById(data.reservations, reservationId, { state: 'canceled' }),
  }
}

/**
 * Moves bookings along with the clock: reserved to on site, on site to returned with its invoice,
 * and pending requests that were never decided to failed. Safe to run at any time and catches up
 * after a gap, because invoices are issued in the order the reservations ended.
 */
export function advanceBookings(data: AppData, now: Instant): AppData {
  let next = data
  const byEnd = data.reservations.toSorted((a, b) => a.endAt.localeCompare(b.endAt))
  for (const reservation of byEnd) {
    if (reservation.state !== 'reserved' && reservation.state !== 'on_site') continue
    if (reservation.endAt <= now) {
      next = returnReservation(next, reservation)
    } else if (reservation.startAt <= now && reservation.state === 'reserved') {
      next = {
        ...next,
        reservations: replaceById(next.reservations, reservation.id, { state: 'on_site' }),
      }
    }
  }
  for (const request of data.requests) {
    if (request.status !== 'pending' || request.startAt > now) continue
    next = decide(
      next,
      request,
      { status: 'failed', reason: 'The start time passed without a decision' },
      null,
      request.startAt,
    )
  }
  return next
}

/** Returns a reservation, issues its one invoice and posts the income, all in one step. */
function returnReservation(data: AppData, reservation: Reservation): AppData {
  const company = data.companies.find(({ id }) => id === reservation.companyId)!
  const customer = data.customers.find(({ id }) => id === reservation.customerId)!
  const job = data.jobs.find(({ id }) => id === reservation.jobId)!
  const asset = data.assets.find(({ id }) => id === reservation.assetId)!
  const assetType = data.assetTypes.find(({ id }) => id === asset.typeId)!
  const issuedOn = localDate(reservation.endAt, company.timeZone)

  const invoice: Invoice = {
    id: `invoice-${data.nextId}`,
    companyId: company.id,
    number: `INV-${issuedOn.slice(0, 4)}-${String(company.nextInvoiceNumber).padStart(4, '0')}`,
    reservationId: reservation.id,
    reservationNumber: reservation.number,
    issuedAt: reservation.endAt,
    kind: customer.kind,
    companyName: company.name,
    timeZone: company.timeZone,
    customerId: customer.id,
    customerName: customer.name,
    jobId: job.id,
    jobName: job.name,
    assetId: asset.id,
    assetNumber: asset.number,
    assetName: asset.name,
    assetType: assetType.name,
    startAt: reservation.startAt,
    endAt: reservation.endAt,
    hours: reservation.price.hours,
    lines: reservation.price.lines,
    totalCents: reservation.price.totalCents,
  }
  return addEntry(
    {
      ...data,
      nextId: data.nextId + 1,
      companies: replaceById(data.companies, company.id, {
        nextInvoiceNumber: company.nextInvoiceNumber + 1,
      }),
      reservations: replaceById(data.reservations, reservation.id, { state: 'returned' }),
      invoices: [...data.invoices, invoice],
    },
    {
      kind: 'income',
      category: customer.kind,
      companyId: company.id,
      assetId: asset.id,
      date: issuedOn,
      amountCents: invoice.totalCents,
      comment: '',
      source: 'invoice',
      invoiceId: invoice.id,
      createdBy: null,
    },
  )
}
