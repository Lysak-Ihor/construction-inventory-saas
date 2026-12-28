import { Link } from 'react-router'
import { ButtonLink } from '../../components/Button'
import { KpiCard } from '../../components/Card'
import { classNames } from '../../components/classNames'
import { SearchField } from '../../components/Field'
import { FilterChips } from '../../components/FilterChips'
import { Icon } from '../../components/Icon'
import { ACQUISITION_NAMES } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { AssetStatusBadge } from '../../components/StatusBadge'
import { useWorkspace } from '../../context/useApp'
import { formatEur, formatEurCompact, formatEurWhole, withSign } from '../../domain/money'
import { formatBookingDays } from '../../domain/time'
import type { CatalogProps } from './AssetCatalog'
import type { AssetRow } from './assetRows'
import type { FleetSummary } from './fleetSummary'

export function AssetCatalogPhone({ view, paging, summary, empty, canManage }: CatalogProps) {
  const { state, change } = view
  const { counts } = summary

  return (
    <>
      <MobileHeader
        title="Asset Catalog"
        action={
          canManage && (
            <ButtonLink size="sm" icon="add" to="/assets/create">
              Add Asset
            </ButtonLink>
          )
        }
      />
      <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
        <FleetCards summary={summary} />
        {empty ?? (
          <>
            <section className="flex flex-col gap-gutter-sm">
              <SearchField
                large
                label="Search by asset number or name"
                placeholder="Search Asset # or name..."
                value={state.search}
                onChange={(search) => change({ search })}
              />
              <FilterChips
                round
                label="Status"
                chips={[
                  { value: 'all', label: `All (${summary.activeCount})` },
                  { value: 'available', label: `Available (${counts.available})` },
                  { value: 'on_site', label: `On Site (${counts.on_site})` },
                  { value: 'needs_maintenance', label: `Maint. (${counts.needs_maintenance})` },
                  ...(counts.archived > 0
                    ? [{ value: 'archived', label: `Archived (${counts.archived})` }]
                    : []),
                ]}
                value={state.status}
                onChange={(status) => change({ status, type: 'all', archived: 'hide' })}
              />
            </section>

            <section className="flex flex-col gap-gutter-sm">
              {paging.rows.map((row) => (
                <AssetCard key={row.asset.id} row={row} />
              ))}
              {paging.total === 0 && (
                <p className="py-gutter-lg text-center font-body text-body-sm text-on-surface-muted">
                  No assets match your search.
                </p>
              )}
              {paging.pageCount > 1 && (
                <div className="overflow-hidden rounded-md border border-outline-variant">
                  <Pagination paging={paging} noun="assets" variant="phone" />
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  )
}

function FleetCards({ summary: { activeCount, counts, money } }: { summary: FleetSummary }) {
  return (
    <section className={classNames('grid gap-gutter-sm', money && 'grid-cols-2')}>
      <KpiCard
        size="sm"
        label="Active Fleet"
        value={activeCount === 1 ? '1 Asset' : `${activeCount} Assets`}
        note={`${counts.available} Avail · ${counts.on_site} Site`}
      />
      {money && (
        <KpiCard
          size="sm"
          label="Net (YTD)"
          value={withSign(money.netCents, formatEurWhole)}
          note={`Earn ${formatEurCompact(money.earnCents)}`}
          trend={money.netCents < 0 ? 'loss' : 'gain'}
        />
      )}
    </section>
  )
}

function AssetCard({ row }: { row: AssetRow }) {
  const { asset, typeName, status, booking, netCents } = row
  return (
    <Link
      to={`/assets/${asset.id}`}
      className={classNames(
        'flex flex-col gap-gutter-sm rounded-md border bg-surface p-gutter-md',
        booking?.kind === 'conflict' ? 'border-danger' : 'border-outline-variant',
      )}
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="min-w-0">
          <p className="flex items-center gap-gutter-xs">
            <span className="shrink-0 font-label text-label-lg text-primary tabular-nums">
              {asset.number}
            </span>
            <span className="truncate font-body text-body-sm text-on-surface-muted">
              · {typeName} · {ACQUISITION_NAMES[asset.acquisition.type]}
            </span>
          </p>
          <h2 className="mt-0.5 font-title text-title-md text-on-surface">{asset.name}</h2>
        </div>
        <AssetStatusBadge status={status} short />
      </div>
      <BookingLine row={row} />
      {netCents !== null && (
        <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-xs font-body text-body-sm">
          <span className="text-on-surface-muted tabular-nums">
            Daily:{' '}
            <strong className="font-medium text-on-surface">
              {asset.rates.daily === null ? '—' : formatEur(asset.rates.daily)}
            </strong>
          </span>
          <span
            className={classNames(
              'font-label text-label-md tabular-nums',
              netCents < 0 ? 'text-danger' : 'text-success',
            )}
          >
            Net {withSign(netCents)}
          </span>
        </div>
      )}
    </Link>
  )
}

function BookingLine({ row: { status, booking } }: { row: AssetRow }) {
  const { company, findJob } = useWorkspace()
  if (!booking) {
    return (
      <p className="font-body text-body-sm text-on-surface-muted">
        No upcoming reservations
        {status === 'needs_maintenance' && ' · Booking blocked'}
      </p>
    )
  }

  const { kind, reservation, isVisible } = booking
  const days = formatBookingDays(reservation.startAt, reservation.endAt, company.timeZone)
  const name = isVisible ? reservation.number : 'Busy'
  if (kind === 'conflict') {
    return (
      <p className="flex items-center gap-gutter-xs rounded bg-danger-container p-gutter-sm font-body text-body-sm text-on-danger-container">
        <Icon name="error" size={16} className="shrink-0" />
        <span>
          Conflict: {name} ({days}) · Booking blocked
        </span>
      </p>
    )
  }
  const jobName = isVisible && findJob(reservation.jobId)?.name
  return (
    <p className="flex items-center justify-between gap-gutter-sm rounded border border-outline-variant bg-surface-subtle p-gutter-sm text-on-surface-body">
      <span className="truncate font-body text-body-sm">
        {kind === 'next' && 'Next: '}
        {name}
        {jobName && ` · ${jobName}`}
      </span>
      <span className="shrink-0 font-label text-label-sm tabular-nums">{days}</span>
    </p>
  )
}
