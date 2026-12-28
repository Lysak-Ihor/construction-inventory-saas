import type { AssetStatus, CustomerKind, RequestStatus, ReservationState } from '../domain/types'
import { Badge, type Tone } from './Badge'
import {
  ASSET_STATUS_NAMES,
  KIND_NAMES,
  REQUEST_STATUS_NAMES,
  RESERVATION_STATE_NAMES,
} from './labels'

const ASSET_TONES: Record<AssetStatus, Tone> = {
  available: 'success',
  on_site: 'info',
  needs_maintenance: 'warning',
  archived: 'neutral',
}

interface AssetStatusBadgeProps {
  status: AssetStatus
  /** Phones say "Maint." instead of "Needs Maintenance". */
  short?: boolean
  size?: 'md' | 'sm' | 'xs'
  /** Says that On Site comes from a reservation and is not set by hand. */
  derived?: boolean
  title?: string
}

export function AssetStatusBadge({ status, short, size, derived, title }: AssetStatusBadgeProps) {
  const name = short && status === 'needs_maintenance' ? 'Maint.' : ASSET_STATUS_NAMES[status]
  return (
    <Badge tone={ASSET_TONES[status]} dot={size !== 'xs'} size={size} title={title}>
      {derived && status === 'on_site' ? `${name} (Derived)` : name}
    </Badge>
  )
}

const RESERVATION_TONES: Record<ReservationState, Tone> = {
  reserved: 'warning',
  on_site: 'info',
  returned: 'success',
  canceled: 'danger',
}

interface ReservationBadgeProps {
  state: ReservationState
  size?: 'md' | 'sm' | 'slim' | 'xs'
}

export function ReservationBadge({ state, size }: ReservationBadgeProps) {
  return (
    <Badge tone={RESERVATION_TONES[state]} size={size}>
      {RESERVATION_STATE_NAMES[state]}
    </Badge>
  )
}

const REQUEST_TONES: Record<RequestStatus, Tone> = {
  pending: 'warning',
  approved: 'success',
  declined: 'danger',
  canceled: 'neutral',
  failed: 'danger',
}

export function RequestBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={REQUEST_TONES[status]}>{REQUEST_STATUS_NAMES[status]}</Badge>
}

interface KindBadgeProps {
  kind: CustomerKind
  size?: 'sm' | 'xs'
  /** Shows a lock when the customer already has reservations. */
  locked?: boolean
}

/** Internal and external work is told apart by color everywhere. */
export function KindBadge({ kind, size, locked = false }: KindBadgeProps) {
  return (
    <Badge
      tone={kind === 'external' ? 'info' : 'warning'}
      size={size}
      icon={locked ? 'lock' : undefined}
      title={locked ? 'Internal or External is fixed once a customer has a reservation' : undefined}
    >
      {KIND_NAMES[kind]}
    </Badge>
  )
}

/** For customers, jobs and asset types. Inactive ones cannot be chosen for anything new. */
export function ActiveBadge({ active, size }: { active: boolean; size?: 'sm' | 'xs' }) {
  return (
    <Badge tone={active ? 'success' : 'neutral'} size={size}>
      {active ? 'Active' : 'Inactive'}
    </Badge>
  )
}
