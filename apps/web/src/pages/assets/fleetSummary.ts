import type { Workspace } from '../../context/workspace'
import { type LedgerSummary, summarizeLedger } from '../../domain/ledger'
import { localDate } from '../../domain/time'
import type { AssetStatus, Instant } from '../../domain/types'
import type { AssetRow } from './assetRows'

export interface FleetSummary {
  /** Without archived assets. */
  activeCount: number
  counts: Record<AssetStatus, number>
  /** This calendar year. Null for roles that do not see money. */
  money: LedgerSummary | null
}

export function fleetSummary(
  { can, company, ledger }: Workspace,
  rows: AssetRow[],
  now: Instant,
): FleetSummary {
  const counts = { available: 0, on_site: 0, needs_maintenance: 0, archived: 0 }
  for (const { status } of rows) counts[status]++
  const year = localDate(now, company.timeZone).slice(0, 4)
  return {
    activeCount: rows.length - counts.archived,
    counts,
    money: can('finance.view')
      ? summarizeLedger(ledger.filter(({ date }) => date.startsWith(year)))
      : null,
  }
}
