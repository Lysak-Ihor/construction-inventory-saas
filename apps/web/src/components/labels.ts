import type {
  Acquisition,
  AcquisitionType,
  AssetStatus,
  CustomerKind,
  RateUnit,
  RequestStatus,
  ReservationState,
} from '../domain/types'
import { formatMonth } from '../domain/time'

/** The words the app uses for the codes in its data. */

export const ASSET_STATUS_NAMES: Record<AssetStatus, string> = {
  available: 'Available',
  on_site: 'On Site',
  needs_maintenance: 'Needs Maintenance',
  archived: 'Archived',
}

export const REQUEST_STATUS_NAMES: Record<RequestStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
  canceled: 'Canceled',
  failed: 'Failed',
}

export const RESERVATION_STATE_NAMES: Record<ReservationState, string> = {
  reserved: 'Reserved',
  on_site: 'On Site',
  returned: 'Returned',
  canceled: 'Canceled',
}

export const KIND_NAMES: Record<CustomerKind, string> = {
  internal: 'Internal',
  external: 'External',
}

export const ACQUISITION_NAMES: Record<AcquisitionType, string> = {
  purchase: 'Purchase',
  financed: 'Financed',
  lease: 'Lease',
}

/** "Lease (Ends Mar 27)" for leases, so the end is never a surprise. */
export function acquisitionLabel(acquisition: Acquisition): string {
  const name = ACQUISITION_NAMES[acquisition.type]
  if (acquisition.type !== 'lease') return name
  const [month, year] = formatMonth(acquisition.endDate).split(' ')
  return `${name} (Ends ${month} ${year.slice(2)})`
}

export const RATE_NAMES: Record<RateUnit, string> = {
  hourly: 'Hourly',
  daily: 'Daily (24h)',
  weekly: 'Weekly (168h)',
  block28: '28-Day (672h)',
}

/** Rates as the lines of a price. */
export const TIER_NAMES: Record<RateUnit, string> = { ...RATE_NAMES, hourly: 'Hourly (1h)' }
