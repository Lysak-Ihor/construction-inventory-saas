import { formatBookingDays } from './time'
import type { Asset, AssetStatus, Instant, MaintenancePeriod, Reservation } from './types'

export interface Period {
  startAt: Instant
  endAt: Instant
}

/** Periods are half-open: one that ends at 10:00 does not overlap one that starts at 10:00. */
export function overlaps(a: Period, b: Period): boolean {
  return a.startAt < b.endAt && b.startAt < a.endAt
}

/** Only reserved and on-site reservations keep an asset busy. */
export function holdsAsset(reservation: Reservation): boolean {
  return reservation.state === 'reserved' || reservation.state === 'on_site'
}

export function openMaintenance(asset: Asset): MaintenancePeriod | null {
  const last = asset.maintenance.at(-1)
  return last && last.endAt === null ? last : null
}

export function assetStatus(asset: Asset, reservations: Reservation[]): AssetStatus {
  if (asset.archivedAt) return 'archived'
  if (openMaintenance(asset)) return 'needs_maintenance'
  const onSite = reservations.some(
    (reservation) => reservation.assetId === asset.id && reservation.state === 'on_site',
  )
  return onSite ? 'on_site' : 'available'
}

/** The reservation that stops an asset from being booked for a period. */
function findClash(
  assetId: string,
  period: Period,
  reservations: Reservation[],
): Reservation | undefined {
  return reservations.find(
    (reservation) =>
      reservation.assetId === assetId && holdsAsset(reservation) && overlaps(reservation, period),
  )
}

/** Why an asset cannot be booked for a period, in plain words, or null when it can. */
export function bookingProblem(
  asset: Asset,
  period: Period,
  reservations: Reservation[],
  timeZone: string,
): string | null {
  if (asset.archivedAt) return `${asset.number} is archived`
  if (openMaintenance(asset)) return `${asset.number} needs maintenance`
  const clash = findClash(asset.id, period, reservations)
  if (!clash) return null
  return `${asset.number} is already booked ${formatBookingDays(clash.startAt, clash.endAt, timeZone)}`
}
