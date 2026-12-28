import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '../../components/Button'
import { KpiCard } from '../../components/Card'
import { classNames } from '../../components/classNames'
import { type Column, DataTable } from '../../components/DataTable'
import { CheckboxChip, SearchField, Select } from '../../components/Field'
import { acquisitionLabel } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { GlobalSearch } from '../../components/shell/GlobalSearch'
import { PageHeader, SignOutButton, TimeZoneNote } from '../../components/shell/PageHeader'
import { SignedAmount } from '../../components/SignedAmount'
import { AssetStatusBadge } from '../../components/StatusBadge'
import { useWorkspace } from '../../context/useApp'
import { formatEur, formatEurCompact, withSign } from '../../domain/money'
import { formatBookingDays, formatDate, localDate } from '../../domain/time'
import type { ListView, Paging, Sorting } from '../../hooks/useListView'
import type { AssetFilters } from './assetFilters'
import type { AssetRow } from './assetRows'
import type { FleetSummary } from './fleetSummary'

export interface CatalogProps {
  view: ListView<AssetFilters>
  sorting: Sorting
  paging: Paging<AssetRow>
  summary: FleetSummary
  /** Set when the company has no assets at all. */
  empty: ReactNode
  canManage: boolean
  onOpen: (row: AssetRow) => void
}

export function AssetCatalog({
  view,
  sorting,
  paging,
  summary,
  empty,
  canManage,
  onOpen,
}: CatalogProps) {
  const { assetTypes, can } = useWorkspace()
  const { state, change, reset } = view
  const seesMoney = can('finance.view')
  const columns = COLUMNS.filter(({ id }) => seesMoney || (id !== 'daily' && id !== 'net'))
  const showsArchived = state.archived === 'show' || state.status === 'archived'

  return (
    <>
      <PageHeader
        title="Asset Catalog"
        crumb="Assets"
        actions={
          <>
            <GlobalSearch />
            <TimeZoneNote />
            <SignOutButton />
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-gutter-lg p-gutter-lg">
        <FleetCards summary={summary} />
        {empty ?? (
          <>
            <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <SearchField
                  label="Filter by asset number or name"
                  placeholder="Filter by Asset # or name..."
                  value={state.search}
                  onChange={(search) => change({ search })}
                />
                <Select
                  aria-label="Filter by asset type"
                  options={[
                    { value: 'all', label: 'All Types' },
                    ...assetTypes.map(({ id, name }) => ({ value: id, label: name })),
                  ]}
                  value={state.type}
                  onChange={(type) => change({ type })}
                />
                <Select
                  aria-label="Filter by status"
                  options={STATUS_OPTIONS}
                  value={state.status}
                  onChange={(status) => change({ status })}
                />
                <CheckboxChip
                  label={`Include Archived (${summary.counts.archived})`}
                  checked={showsArchived}
                  onChange={(checked) =>
                    change({
                      archived: checked ? 'show' : 'hide',
                      status: state.status === 'archived' ? 'all' : state.status,
                    })
                  }
                />
                <Button variant="tertiary" size="sm" onClick={reset}>
                  Reset
                </Button>
              </div>
              {canManage && (
                <ButtonLink icon="add" to="/assets/create">
                  Add Asset
                </ButtonLink>
              )}
            </section>

            <DataTable
              label="Assets"
              columns={columns}
              rows={paging.rows}
              rowKey={({ asset }) => asset.id}
              sorting={sorting}
              onRowClick={onOpen}
              empty="No assets match these filters."
              footer={
                <Pagination paging={paging} noun={showsArchived ? 'assets' : 'active assets'} />
              }
            />
          </>
        )}
      </main>
    </>
  )
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Active Statuses' },
  { value: 'available', label: 'Available' },
  { value: 'on_site', label: 'On Site' },
  { value: 'needs_maintenance', label: 'Needs Maintenance' },
  { value: 'archived', label: 'Archived' },
]

function FleetCards({ summary: { activeCount, counts, money } }: { summary: FleetSummary }) {
  return (
    <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Active Fleet"
        value={activeCount === 1 ? '1 Asset' : `${activeCount} Assets`}
        note={`${counts.available} Available · ${counts.on_site} On Site · ${counts.needs_maintenance} Maint.`}
      />
      {money && (
        <>
          <KpiCard
            label="Fleet Spend (YTD)"
            value={formatEur(money.spendCents)}
            note="Purchase, lease & maintenance"
          />
          <KpiCard
            label="Fleet Earn (YTD)"
            value={formatEur(money.earnCents)}
            note={`Internal ${formatEurCompact(money.internalCents)} · External ${formatEurCompact(money.externalCents)}`}
          />
          <KpiCard
            label="Net Fleet Profitability"
            value={withSign(money.netCents)}
            note="Earn minus Spend (EUR)"
            trend={money.netCents < 0 ? 'loss' : 'gain'}
          />
        </>
      )}
    </section>
  )
}

const COLUMNS: Column<AssetRow>[] = [
  {
    id: 'number',
    header: 'Asset #',
    sortable: true,
    className: 'font-label text-label-lg text-primary tabular-nums whitespace-nowrap',
    render: ({ asset }) => (
      <Link to={`/assets/${asset.id}`} className="hover:underline">
        {asset.number}
      </Link>
    ),
  },
  {
    id: 'name',
    header: 'Asset Name',
    sortable: true,
    // Room for a serial number on one line.
    className: 'xl:min-w-43',
    render: ({ asset }) => (
      <>
        <p className="font-body text-body-md font-medium text-on-surface">{asset.name}</p>
        {asset.serial && (
          <p className="font-body text-body-sm text-on-surface-muted">SN: {asset.serial}</p>
        )}
      </>
    ),
  },
  {
    id: 'type',
    header: 'Type',
    sortable: true,
    className: 'font-body text-body-sm text-on-surface-body',
    render: ({ typeName }) => typeName,
  },
  {
    id: 'acquisition',
    header: 'Acquisition',
    sortable: true,
    // Room for "Lease (Ends" on one line.
    className: 'xl:min-w-27 font-body text-body-sm text-on-surface-body',
    render: ({ asset }) => acquisitionLabel(asset.acquisition),
  },
  {
    id: 'status',
    header: 'Status',
    sortable: true,
    render: ({ status }) => <AssetStatusBadge status={status} size="md" />,
  },
  {
    id: 'booking',
    header: 'Current / Next Booking',
    sortable: true,
    // Room for "Next: RES-2048 ·" on one line.
    className: 'xl:min-w-36 font-body text-body-sm text-on-surface-body tabular-nums',
    render: (row) => <BookingCell row={row} />,
  },
  {
    id: 'daily',
    header: 'Daily Rate',
    sortable: true,
    alignEnd: true,
    className: 'font-body text-body-md text-on-surface',
    render: ({ asset }) => (asset.rates.daily === null ? '—' : formatEur(asset.rates.daily)),
  },
  {
    id: 'net',
    header: 'Net (EUR)',
    sortable: true,
    alignEnd: true,
    className: 'font-label text-label-lg',
    render: ({ netCents }) => netCents !== null && <SignedAmount cents={netCents} />,
  },
]

function BookingCell({ row: { asset, status, booking } }: { row: AssetRow }) {
  const { company, findJob } = useWorkspace()
  if (!booking) {
    if (asset.archivedAt) {
      const date = formatDate(localDate(asset.archivedAt, company.timeZone))
      return <span className="text-on-surface-muted">Archived {date}</span>
    }
    return (
      <span className="text-on-surface-muted">
        No upcoming reservations
        {status === 'needs_maintenance' && (
          <span className="block">Booking blocked until cleared</span>
        )}
      </span>
    )
  }

  const { kind, reservation, isVisible } = booking
  const days = formatBookingDays(reservation.startAt, reservation.endAt, company.timeZone)
  const prefix = { current: '', next: 'Next: ', conflict: 'Conflict: ' }[kind]
  const secondLine =
    kind === 'conflict'
      ? 'Booking blocked until cleared'
      : isVisible && findJob(reservation.jobId)?.name
  return (
    <span className={classNames('block', kind === 'conflict' && 'text-danger')}>
      {prefix}
      <span className="whitespace-nowrap">{isVisible ? reservation.number : 'Busy'} ·</span>{' '}
      <span className="whitespace-nowrap">{days}</span>
      {secondLine && <span className="block text-on-surface-muted">{secondLine}</span>}
    </span>
  )
}
