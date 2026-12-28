import { Link, useLocation } from 'react-router'
import { Badge, LockBadge } from '../../components/Badge'
import { Button, ButtonLink } from '../../components/Button'
import { KpiCard } from '../../components/Card'
import { ACQUISITION_NAMES } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { SignedAmount } from '../../components/SignedAmount'
import { AssetStatusBadge, ReservationBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import type { LedgerSummary } from '../../domain/ledger'
import { formatEurRate, formatEurWhole, withSign } from '../../domain/money'
import { formatBookingDays, formatDate } from '../../domain/time'
import type { Cents } from '../../domain/types'
import type { Paging } from '../../hooks/useListView'
import { invoicePath } from '../invoices/invoiceFilters'
import { AssetBanners } from './AssetBanners'
import type { AssetDetailProps } from './AssetDetail'
import type { AssetBooking, AssetDetails, AssetMoney } from './assetDetails'
import type { LedgerRow } from './ledgerRows'

export function AssetDetailPhone({ details, paging, openDialog }: AssetDetailProps) {
  const { asset, bookings, maintenance, money, status } = details
  const { can } = useWorkspace()
  const { dispatch } = useApp()
  return (
    <>
      <MobileHeader
        title={asset.name}
        tabTitle={`${asset.number} · ${asset.name}`}
        subtitle={
          <span className="flex items-center gap-gutter-xs">
            {asset.number}
            <AssetStatusBadge status={status} short size="xs" />
          </span>
        }
        back={{ to: '/assets', label: 'Back to Asset Catalog' }}
        action={
          !asset.archivedAt &&
          can('maintenance.set') && (
            <Button
              variant="secondary"
              size="compact"
              icon={maintenance ? 'check' : 'build'}
              iconClassName={maintenance ? 'text-success' : 'text-warning'}
              onClick={() =>
                maintenance
                  ? dispatch({ type: 'asset/clearMaintenance', assetId: asset.id })
                  : openDialog('maintenance')
              }
            >
              {maintenance ? 'Clear Maint.' : 'Maint.'}
            </Button>
          )
        }
      />
      <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
        <AssetBanners details={details} openDialog={openDialog} />
        <Actions details={details} openDialog={openDialog} />
        <Specs details={details} />
        {money && (
          <Profitability
            summary={money.summary}
            paging={paging}
            onAddEntry={() => openDialog('entry')}
          />
        )}
        <Reservations bookings={bookings} />
      </main>
    </>
  )
}

function Actions({ details, openDialog }: Pick<AssetDetailProps, 'details' | 'openDialog'>) {
  const { asset, hasHistory } = details
  const { can } = useWorkspace()
  const { search } = useLocation()
  const isActive = !asset.archivedAt
  const canManage = can('assets.manage')
  if (!isActive && !canManage) return null
  return (
    <div className="flex items-center gap-gutter-sm *:flex-1">
      {isActive && (
        <Button size="sm" icon="add" onClick={() => openDialog('request')}>
          Request
        </Button>
      )}
      {canManage && (
        <ButtonLink
          variant="secondary"
          size="sm"
          icon="edit"
          to={{ pathname: 'edit', search }}
          preventScrollReset
        >
          Edit
        </ButtonLink>
      )}
      {isActive && canManage && (
        <Button
          variant="secondary"
          size="sm"
          icon={hasHistory ? 'archive' : 'delete'}
          onClick={() => openDialog('retire')}
        >
          {hasHistory ? 'Archive' : 'Delete'}
        </Button>
      )}
    </div>
  )
}

function Specs({ details: { asset, money } }: { details: AssetDetails }) {
  const facts: AssetMoney['acquisition'] = [
    { label: 'Serial Number', value: asset.serial || '—' },
    { label: 'Home Yard', value: asset.homeYard || '—' },
    ...(money?.acquisition ?? []),
    { label: 'Year', value: asset.year ? String(asset.year) : '—' },
  ]
  const { hourly, daily, weekly, block28 } = asset.rates
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md">
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-xs">
        <h2 className="font-title text-title-md text-on-surface">
          {money ? 'Specs & Rates (EUR)' : 'Specs'}
        </h2>
        <Badge tone="neutral" size="slim" square>
          {ACQUISITION_NAMES[asset.acquisition.type]}
        </Badge>
      </div>
      <dl className="grid grid-cols-2 gap-gutter-sm text-body-sm">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="font-label text-label-sm text-on-surface-muted">{label}</dt>
            <dd className="text-on-surface tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {money && (
        <div className="grid grid-cols-2 gap-gutter-xs border-t border-outline-variant pt-gutter-xs">
          <RatePair label="Hourly / Daily" rates={[hourly, daily]} />
          <RatePair label="Weekly / 28-Day" rates={[weekly, block28]} />
        </div>
      )}
    </section>
  )
}

function RatePair({ label, rates }: { label: string; rates: (Cents | null)[] }) {
  return (
    <div className="rounded border border-outline-variant bg-surface-base p-gutter-xs">
      <span className="font-label text-label-sm text-on-surface-muted">{label}</span>
      <p className="font-label text-label-md text-on-surface tabular-nums">
        {rates.map((rate) => (rate === null ? '—' : formatEurRate(rate))).join(' / ')}
      </p>
    </div>
  )
}

interface ProfitabilityProps {
  summary: LedgerSummary
  paging: Paging<LedgerRow>
  onAddEntry: () => void
}

function Profitability({ summary, paging, onAddEntry }: ProfitabilityProps) {
  const { can } = useWorkspace()
  const { spendCents, earnCents, netCents } = summary
  return (
    <section className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface">Profitability & Ledger</h2>
          <LockBadge compact>Append-Only</LockBadge>
        </div>
        {can('assets.manage') && (
          <Button size="compact" icon="add" iconSize={15} onClick={onAddEntry}>
            Entry
          </Button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-gutter-xs">
        <KpiCard size="xs" label="Spend" value={formatEurWhole(spendCents)} />
        <KpiCard size="xs" label="Earn" value={formatEurWhole(earnCents)} />
        <KpiCard
          size="xs"
          label="Net"
          value={withSign(netCents, formatEurWhole)}
          trend={netCents < 0 ? 'loss' : 'gain'}
        />
      </div>

      <div className="overflow-hidden rounded-md border border-outline-variant bg-surface">
        <ul className="divide-y divide-outline-variant">
          {paging.rows.map((row) => (
            <LedgerCard key={row.id} row={row} />
          ))}
          {paging.total === 0 && (
            <li className="p-gutter-md text-center font-body text-body-sm text-on-surface-muted">
              Nothing has been recorded yet.
            </li>
          )}
        </ul>
        <Pagination paging={paging} noun="entries" variant="phone" />
      </div>
    </section>
  )
}

function LedgerCard({ row }: { row: LedgerRow }) {
  return (
    <li className="flex items-start justify-between gap-gutter-sm p-gutter-sm">
      <div className="min-w-0">
        <div className="flex items-center gap-gutter-xs">
          <Badge tone={row.tone} size="xs">
            {row.shortLabel}
          </Badge>
          {row.invoice ? (
            <Link
              to={invoicePath(row.invoice)}
              className="font-label text-label-sm text-primary tabular-nums"
            >
              {row.invoice.number}
            </Link>
          ) : (
            <span className="font-label text-label-sm text-on-surface-muted">
              {row.shortSource}
            </span>
          )}
        </div>
        <p className="mt-0.5 font-body text-body-sm text-on-surface-body">{row.description}</p>
        <p className="font-body text-[12px] text-on-surface-muted tabular-nums">
          {formatDate(row.date)}
        </p>
      </div>
      <span className="shrink-0 font-label text-label-md tabular-nums">
        <SignedAmount cents={row.cents} />
      </span>
    </li>
  )
}

function Reservations({ bookings }: { bookings: AssetBooking[] }) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-md text-on-surface">Reservations</h2>
        <LockBadge compact>Non-Editable</LockBadge>
      </div>
      {bookings.map((booking) => (
        <ReservationCard key={booking.reservation.id} booking={booking} />
      ))}
      {bookings.length === 0 && (
        <p className="font-body text-body-sm text-on-surface-muted">No upcoming reservations.</p>
      )}
    </section>
  )
}

function ReservationCard({ booking: { reservation, isVisible } }: { booking: AssetBooking }) {
  const { company, findJob } = useWorkspace()
  const { number, startAt, endAt } = reservation
  const days = formatBookingDays(startAt, endAt, company.timeZone)
  return (
    <div className="flex items-center justify-between gap-gutter-sm rounded border border-outline-variant bg-surface-base p-gutter-sm">
      <div className="min-w-0">
        <p className="font-label text-label-md tabular-nums">
          {isVisible ? (
            <Link to={`/reservations?selected=${number}`} className="text-primary">
              {number}
            </Link>
          ) : (
            <span className="text-on-surface-muted">Busy</span>
          )}
        </p>
        <p className="truncate font-body text-body-sm text-on-surface-body tabular-nums">
          {isVisible && `${findJob(reservation.jobId)?.name} · `}
          {days}
        </p>
      </div>
      <ReservationBadge state={reservation.state} size="slim" />
    </div>
  )
}
