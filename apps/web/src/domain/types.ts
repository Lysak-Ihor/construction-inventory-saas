/** UTC instant in ISO 8601, e.g. "2026-12-18T06:00:00.000Z". Same format everywhere, so it sorts as text. */
export type Instant = string
/** Calendar date in the company's time zone, e.g. "2026-12-18". */
export type LocalDate = string
/** Money is integer cents in EUR. */
export type Cents = number

export type Role = 'admin' | 'pm' | 'equipment_manager' | 'foreman'

export interface User {
  id: string
  name: string
  email: string
  /** Digest of the password, never the password itself. */
  passwordDigest: string
  /** Reopened at the next sign-in. */
  lastCompanyId: string | null
}

export interface Company {
  id: string
  name: string
  timeZone: string
  nextRequestNumber: number
  nextReservationNumber: number
  nextInvoiceNumber: number
}

export interface Membership {
  id: string
  companyId: string
  userId: string
  role: Role
}

export interface Invite {
  id: string
  companyId: string
  email: string
  role: Role
  expiresAt: Instant
}

export interface AssetType {
  id: string
  companyId: string
  name: string
  active: boolean
}

export type RateUnit = 'hourly' | 'daily' | 'weekly' | 'block28'
export type Rates = Record<RateUnit, Cents | null>

export type Acquisition =
  | { type: 'purchase'; priceCents: Cents; date: LocalDate }
  | {
      type: 'financed'
      downPaymentCents: Cents
      alreadyPaidCents: Cents
      monthlyPaymentCents: Cents
      firstPaymentDate: LocalDate
      lastPaymentDate: LocalDate
    }
  | {
      type: 'lease'
      alreadyPaidCents: Cents
      monthlyPaymentCents: Cents
      firstPaymentDate: LocalDate
      endDate: LocalDate
      buyoutCents: Cents | null
    }

export type AcquisitionType = Acquisition['type']

export interface MaintenancePeriod {
  startAt: Instant
  /** Null while the asset still needs maintenance. */
  endAt: Instant | null
  note: string
}

export interface Asset {
  id: string
  companyId: string
  /** Unique in the company, e.g. "EX-12". */
  number: string
  name: string
  typeId: string
  makeModel: string
  year: number | null
  serial: string
  homeYard: string
  notes: string
  acquisition: Acquisition
  /** Next scheduled payment to post, or null when none is left. */
  nextPaymentDate: LocalDate | null
  rates: Rates
  /** Oldest first. Only the last one can be open. */
  maintenance: MaintenancePeriod[]
  archivedAt: Instant | null
}

export type AssetStatus = 'available' | 'on_site' | 'needs_maintenance' | 'archived'

export type CustomerKind = 'internal' | 'external'

export type ExpenseCategory =
  | 'purchase'
  | 'down_payment'
  | 'already_paid'
  | 'monthly_payment'
  | 'buyout'
  | 'maintenance'
  | 'parts'
  | 'labor'
  | 'financing'
  | 'other'

export type LedgerLine =
  | { kind: 'expense'; category: ExpenseCategory }
  | { kind: 'income'; category: CustomerKind }

export type LedgerEntry = LedgerLine & {
  id: string
  companyId: string
  assetId: string
  date: LocalDate
  /** Positive in the direction of its kind. Negative only for manual corrections. */
  amountCents: Cents
  comment: string
  source: 'acquisition' | 'scheduled' | 'manual' | 'invoice'
  invoiceId: string | null
  /** Null when the system posted it. */
  createdBy: string | null
}

export interface Customer {
  id: string
  companyId: string
  name: string
  kind: CustomerKind
  contact: string
  active: boolean
}

export interface Job {
  id: string
  companyId: string
  customerId: string
  name: string
  active: boolean
}

export type RequestStatus = 'pending' | 'approved' | 'declined' | 'canceled' | 'failed'

export interface BookingRequest {
  id: string
  companyId: string
  /** Shown to people, e.g. "REQ-812". */
  number: string
  assetId: string
  customerId: string
  jobId: string
  requestedBy: string
  startAt: Instant
  endAt: Instant
  status: RequestStatus
  /** Why it was declined or failed. */
  reason: string
  createdAt: Instant
  decidedBy: string | null
  decidedAt: Instant | null
}

export interface PriceLine {
  unit: RateUnit
  quantity: number
  rateCents: Cents
  totalCents: Cents
}

export interface PriceQuote {
  hours: number
  lines: PriceLine[]
  totalCents: Cents
}

export type ReservationState = 'reserved' | 'on_site' | 'returned' | 'canceled'

export interface Reservation {
  id: string
  companyId: string
  /** Shown to people, e.g. "RES-2041". */
  number: string
  requestId: string
  assetId: string
  customerId: string
  jobId: string
  requestedBy: string
  startAt: Instant
  endAt: Instant
  state: ReservationState
  /** Fixed at approval and never recalculated. */
  price: PriceQuote
}

/** A full copy of what was billed, so later edits elsewhere cannot change it. */
export interface Invoice {
  id: string
  companyId: string
  number: string
  reservationId: string
  reservationNumber: string
  issuedAt: Instant
  kind: CustomerKind
  companyName: string
  timeZone: string
  customerId: string
  customerName: string
  jobId: string
  jobName: string
  assetId: string
  assetNumber: string
  assetName: string
  assetType: string
  startAt: Instant
  endAt: Instant
  hours: number
  lines: PriceLine[]
  totalCents: Cents
}

export interface AppData {
  /** Bumped when the stored shape changes, so old data is reseeded instead of misread. */
  version: number
  currentUserId: string | null
  currentCompanyId: string | null
  nextId: number
  users: User[]
  companies: Company[]
  memberships: Membership[]
  invites: Invite[]
  assetTypes: AssetType[]
  assets: Asset[]
  ledger: LedgerEntry[]
  customers: Customer[]
  jobs: Job[]
  requests: BookingRequest[]
  reservations: Reservation[]
  invoices: Invoice[]
}
