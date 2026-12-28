import type { Workspace } from '../../context/workspace'
import { holdsAsset } from '../../domain/availability'
import {
  addHours,
  formatBookingDays,
  formatDayMonth,
  formatPeriod,
  localDate,
} from '../../domain/time'
import type {
  Asset,
  Cents,
  Customer,
  Invoice,
  Job,
  Reservation,
  ReservationState,
} from '../../domain/types'
import { type RequestFormValues, toMomentInput } from '../requests/requestValues'

/** A reservation with everything its row and its details show. */
export interface ReservationRow {
  reservation: Reservation
  asset: Asset
  customer: Customer
  job: Job
  /** Once returned, for roles that see invoices. */
  invoice: Invoice | undefined
  /** "04 Jan 07:00 – 09 Jan 17:00", or only the days once it is over. */
  period: string
  /** The same for phones: "08–16 Dec". */
  shortPeriod: string
  /** Nothing is billed for a canceled reservation. */
  billedCents: Cents
}

/** Latest start first. */
export function reservationRows(
  workspace: Workspace,
  state: ReservationState | 'all',
): ReservationRow[] {
  return workspace.reservations
    .filter((reservation) => state === 'all' || reservation.state === state)
    .sort((a, b) => b.startAt.localeCompare(a.startAt) || b.number.localeCompare(a.number))
    .map((reservation) => reservationRow(workspace, reservation))
}

function reservationRow(workspace: Workspace, reservation: Reservation): ReservationRow {
  const { timeZone } = workspace.company
  const { startAt, endAt, state, price } = reservation
  const dayOf = (instant: string) => formatDayMonth(localDate(instant, timeZone))
  const isOpen = holdsAsset(reservation)
  const fullPeriod = formatPeriod(startAt, endAt, timeZone)
  return {
    reservation,
    // Records are archived or deactivated but never deleted while a reservation uses them.
    asset: workspace.findAsset(reservation.assetId)!,
    customer: workspace.findCustomer(reservation.customerId)!,
    job: workspace.findJob(reservation.jobId)!,
    invoice: workspace.invoices.find(({ reservationId }) => reservationId === reservation.id),
    period: isOpen ? fullPeriod : `${dayOf(startAt)} – ${dayOf(endAt)}`,
    shortPeriod: isOpen ? fullPeriod : formatBookingDays(startAt, endAt, timeZone),
    billedCents: state === 'canceled' ? 0 : price.totalCents,
  }
}

/**
 * What a new request takes over from a reservation: the asset and job, and for one that is still
 * open also the end, so the new booking continues where this one stops.
 */
export function followUpRequest(
  { reservation, asset, customer, job }: ReservationRow,
  timeZone: string,
): Partial<RequestFormValues> {
  const { endAt } = reservation
  return {
    assetId: asset.archivedAt ? '' : asset.id,
    ...(customer.active && job.active && { customerId: customer.id, jobId: job.id }),
    ...(holdsAsset(reservation) && {
      start: toMomentInput(endAt, timeZone),
      end: toMomentInput(addHours(endAt, 24), timeZone),
    }),
  }
}
