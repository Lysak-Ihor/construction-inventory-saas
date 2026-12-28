import type { Workspace } from '../../context/workspace'
import { assetStatus, holdsAsset } from '../../domain/availability'
import { netEffect } from '../../domain/ledger'
import type { Asset, AssetStatus, Cents, Reservation } from '../../domain/types'

export interface AssetRow {
  asset: Asset
  typeName: string
  status: AssetStatus
  /** What the catalog says about bookings, or null when nothing is booked. */
  booking: BookingNote | null
  /** Null for roles that do not see money. */
  netCents: Cents | null
}

export interface BookingNote {
  /** A conflict is a reservation of an asset that needs maintenance. */
  kind: 'current' | 'next' | 'conflict'
  reservation: Reservation
  /** False for a Foreman when it is somebody else's: then only the dates may be shown. */
  isVisible: boolean
}

export function assetRows(workspace: Workspace): AssetRow[] {
  const net = new Map<string, Cents>()
  for (const entry of workspace.ledger) {
    net.set(entry.assetId, (net.get(entry.assetId) ?? 0) + netEffect(entry))
  }
  const seesMoney = workspace.can('finance.view')
  return workspace.assets.map((asset) => ({
    asset,
    typeName: workspace.findAssetType(asset.typeId)?.name ?? '',
    status: assetStatus(asset, workspace.allReservations),
    booking: bookingNote(asset, workspace),
    netCents: seesMoney ? (net.get(asset.id) ?? 0) : null,
  }))
}

/** The booking that matters now: a conflict first, then the one on site, then the next one. */
function bookingNote(
  asset: Asset,
  { allReservations, reservations }: Workspace,
): BookingNote | null {
  const upcoming = allReservations
    .filter((reservation) => reservation.assetId === asset.id && holdsAsset(reservation))
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
  const onSite = upcoming.find(({ state }) => state === 'on_site')
  const next = upcoming.find(({ state }) => state === 'reserved')
  const blocked = assetStatus(asset, allReservations) === 'needs_maintenance'
  const note = (kind: BookingNote['kind'], reservation: Reservation): BookingNote => ({
    kind,
    reservation,
    isVisible: reservations.includes(reservation),
  })
  if (blocked && next) return note('conflict', next)
  if (onSite) return note('current', onSite)
  return next ? note('next', next) : null
}
