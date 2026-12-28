import type { Workspace } from '../../context/workspace'
import { archiveProblem, hasHistory } from '../../domain/assets'
import { assetStatus, holdsAsset, openMaintenance } from '../../domain/availability'
import { type LedgerSummary, summarizeLedger } from '../../domain/ledger'
import { formatEur } from '../../domain/money'
import { addDays, formatDate, localDate } from '../../domain/time'
import type {
  Acquisition,
  AppData,
  Asset,
  AssetStatus,
  Instant,
  LocalDate,
  MaintenancePeriod,
  Reservation,
} from '../../domain/types'
import { type LedgerRow, ledgerRows } from './ledgerRows'

/** How long before a lease ends the page asks what to do with the asset. */
const LEASE_NOTICE_DAYS = 30

export interface AssetBooking {
  reservation: Reservation
  /** False for a Foreman when it is somebody else's: then only the dates may be shown. */
  isVisible: boolean
}

export interface AssetDetails {
  asset: Asset
  typeName: string
  status: AssetStatus
  maintenance: MaintenancePeriod | null
  /** Running and coming, soonest first. */
  bookings: AssetBooking[]
  /** Why it cannot be archived now, or null when it can. */
  archiveProblem: string | null
  /** An asset that was never used is deleted, any other is archived. */
  hasHistory: boolean
  /** The end of the lease, once it is time to decide what comes next. */
  leaseEnds: LocalDate | null
  /** Null for roles that do not see money. */
  money: AssetMoney | null
}

export interface AssetMoney {
  /** What the asset costs, by label. */
  acquisition: { label: string; value: string }[]
  summary: LedgerSummary
  ledger: LedgerRow[]
}

export function assetDetails(
  data: AppData,
  workspace: Workspace,
  asset: Asset,
  now: Instant,
): AssetDetails {
  const { allReservations, can, company, ledger, reservations } = workspace
  const entries = ledger.filter(({ assetId }) => assetId === asset.id)
  return {
    asset,
    typeName: workspace.findAssetType(asset.typeId)?.name ?? '',
    status: assetStatus(asset, allReservations),
    maintenance: openMaintenance(asset),
    bookings: allReservations
      .filter((reservation) => reservation.assetId === asset.id && holdsAsset(reservation))
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
      .map((reservation) => ({ reservation, isVisible: reservations.includes(reservation) })),
    archiveProblem: archiveProblem(data, asset),
    hasHistory: hasHistory(data, asset.id),
    leaseEnds: leaseEnds(asset, localDate(now, company.timeZone)),
    money: can('finance.view')
      ? {
          acquisition: acquisitionFacts(asset.acquisition),
          summary: summarizeLedger(entries),
          ledger: ledgerRows(workspace, entries),
        }
      : null,
  }
}

function acquisitionFacts(acquisition: Acquisition): AssetMoney['acquisition'] {
  if (acquisition.type === 'purchase') {
    return [{ label: 'Acquisition Cost', value: formatEur(acquisition.priceCents) }]
  }
  const monthly = { label: 'Monthly Payment', value: formatEur(acquisition.monthlyPaymentCents) }
  if (acquisition.type === 'financed') {
    return [monthly, { label: 'Last Payment', value: formatDate(acquisition.lastPaymentDate) }]
  }
  const { buyoutCents, endDate } = acquisition
  return [
    monthly,
    { label: 'Lease End', value: formatDate(endDate) },
    { label: 'Buyout Option', value: buyoutCents === null ? '—' : formatEur(buyoutCents) },
  ]
}

function leaseEnds({ acquisition, archivedAt }: Asset, today: LocalDate): LocalDate | null {
  if (acquisition.type !== 'lease' || archivedAt) return null
  return acquisition.endDate <= addDays(today, LEASE_NOTICE_DAYS) ? acquisition.endDate : null
}
