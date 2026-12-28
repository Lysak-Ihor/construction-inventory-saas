import { can, type Permission } from '../domain/permissions'
import type {
  AppData,
  Asset,
  AssetType,
  BookingRequest,
  Company,
  Customer,
  Invite,
  Invoice,
  Job,
  LedgerEntry,
  Membership,
  Reservation,
  Role,
  User,
} from '../domain/types'

export interface Member extends Membership {
  user: User
}

/** What the signed-in user can see of the open company. Nothing from another company is in here. */
export interface Workspace {
  user: User
  company: Company
  role: Role
  can: (permission: Permission) => boolean
  assetTypes: AssetType[]
  assets: Asset[]
  /** Active only for Foremen. */
  customers: Customer[]
  /** Active only for Foremen. */
  jobs: Job[]
  /** Foremen see their own. */
  requests: BookingRequest[]
  /** Foremen see their own. */
  reservations: Reservation[]
  /** Every request of the company. Only for availability: show others' to Foremen as busy. */
  allRequests: BookingRequest[]
  /** Every reservation of the company. Only for availability: show others' to Foremen as busy. */
  allReservations: Reservation[]
  /** Empty for Foremen. */
  invoices: Invoice[]
  /** Empty for Foremen. */
  ledger: LedgerEntry[]
  members: Member[]
  invites: Invite[]
  findAsset: (id: string) => Asset | undefined
  findAssetType: (id: string) => AssetType | undefined
  findCustomer: (id: string) => Customer | undefined
  findJob: (id: string) => Job | undefined
  findUser: (id: string | null) => User | undefined
}

export function openWorkspace(data: AppData): Workspace | null {
  const user = data.users.find(({ id }) => id === data.currentUserId)
  const company = data.companies.find(({ id }) => id === data.currentCompanyId)
  const membership = data.memberships.find(
    ({ userId, companyId }) => userId === user?.id && companyId === company?.id,
  )
  if (!user || !company || !membership) return null

  const { role } = membership
  const own = <T extends { companyId: string }>(list: T[]): T[] =>
    list.filter(({ companyId }) => companyId === company.id)

  const seesEverything = can(role, 'bookings.viewAll')
  const seesInactive = can(role, 'customers.manage')
  const seesFinance = can(role, 'finance.view')

  const assets = own(data.assets)
  const assetTypes = own(data.assetTypes)
  const customers = own(data.customers)
  const jobs = own(data.jobs)
  const allRequests = own(data.requests)
  const allReservations = own(data.reservations)
  const visible = <T extends { requestedBy: string }>(list: T[]): T[] =>
    seesEverything ? list : list.filter(({ requestedBy }) => requestedBy === user.id)

  return {
    user,
    company,
    role,
    can: (permission) => can(role, permission),
    assetTypes,
    assets,
    customers: seesInactive ? customers : customers.filter(({ active }) => active),
    jobs: seesInactive ? jobs : jobs.filter(({ active }) => active),
    requests: visible(allRequests),
    reservations: visible(allReservations),
    allRequests,
    allReservations,
    invoices: seesFinance ? own(data.invoices) : [],
    ledger: seesFinance ? own(data.ledger) : [],
    members: own(data.memberships).flatMap((member): Member[] => {
      const person = data.users.find(({ id }) => id === member.userId)
      return person ? [{ ...member, user: person }] : []
    }),
    invites: own(data.invites),
    findAsset: finder(assets),
    findAssetType: finder(assetTypes),
    findCustomer: finder(customers),
    findJob: finder(jobs),
    findUser: finder(data.users),
  }
}

function finder<T extends { id: string }>(list: T[]) {
  const byId = new Map(list.map((item) => [item.id, item]))
  return (id: string | null): T | undefined => (id === null ? undefined : byId.get(id))
}
