import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { Badge, LockBadge } from '../../components/Badge'
import { Button, ButtonLink } from '../../components/Button'
import { KpiCard } from '../../components/Card'
import { classNames } from '../../components/classNames'
import { type Column, DataTable } from '../../components/DataTable'
import { ACQUISITION_NAMES, RATE_NAMES } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { PageHeader } from '../../components/shell/PageHeader'
import { SignedAmount } from '../../components/SignedAmount'
import { AssetStatusBadge, ReservationBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import { CATEGORY_NAMES, type LedgerSummary } from '../../domain/ledger'
import { formatEur, formatEurWhole, withSign } from '../../domain/money'
import { RATE_UNITS } from '../../domain/pricing'
import { formatDate, formatPeriod, timeZoneCity } from '../../domain/time'
import type { Rates } from '../../domain/types'
import type { Paging } from '../../hooks/useListView'
import { invoicePath } from '../invoices/invoiceFilters'
import { AssetBanners } from './AssetBanners'
import type { AssetBooking, AssetDetails, AssetMoney } from './assetDetails'
import type { LedgerRow } from './ledgerRows'

export type AssetDialog = 'request' | 'maintenance' | 'entry' | 'buyout' | 'retire'

export interface AssetDetailProps {
  details: AssetDetails
  /** The page of the ledger that is shown. */
  paging: Paging<LedgerRow>
  openDialog: (dialog: AssetDialog) => void
}

export function AssetDetail({ details, paging, openDialog }: AssetDetailProps) {
  const { asset, status, bookings, money } = details
  const onSite = bookings.find(({ reservation }) => reservation.state === 'on_site')
  return (
    <>
      <PageHeader
        title={`${asset.number} · ${asset.name}`}
        parent="Assets"
        crumb={asset.number}
        before={
          <ButtonLink variant="secondary" size="sm" icon="arrow_back" to="/assets">
            Assets
          </ButtonLink>
        }
        badge={
          <AssetStatusBadge
            status={status}
            size="md"
            derived
            title={
              onSite?.isVisible
                ? `Derived from active On Site reservation ${onSite.reservation.number}`
                : undefined
            }
          />
        }
        actions={<Actions details={details} openDialog={openDialog} />}
        tight
      />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-gutter-lg p-gutter-lg">
        <AssetBanners details={details} openDialog={openDialog} />
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <Overview details={details} />
          {money && <RatesCard rates={asset.rates} />}
        </div>
        {money && (
          <Profitability
            summary={money.summary}
            paging={paging}
            onAddEntry={() => openDialog('entry')}
          />
        )}
        <Reservations
          bookings={bookings}
          onRequest={asset.archivedAt ? undefined : () => openDialog('request')}
        />
      </main>
    </>
  )
}

function Actions({ details, openDialog }: Pick<AssetDetailProps, 'details' | 'openDialog'>) {
  const { asset, maintenance, archiveProblem, hasHistory } = details
  const { can } = useWorkspace()
  const { dispatch } = useApp()
  const { search } = useLocation()
  const isActive = !asset.archivedAt
  const canManage = can('assets.manage')
  return (
    <>
      {isActive && can('maintenance.set') && (
        <Button
          variant="secondary"
          size="toolbar"
          icon={maintenance ? 'check' : 'build'}
          iconClassName={maintenance ? 'text-success' : 'text-warning'}
          onClick={() =>
            maintenance
              ? dispatch({ type: 'asset/clearMaintenance', assetId: asset.id })
              : openDialog('maintenance')
          }
        >
          {maintenance ? 'Clear Maintenance' : 'Flag Maintenance'}
        </Button>
      )}
      {canManage && (
        <ButtonLink
          variant="secondary"
          size="toolbar"
          icon="edit"
          to={{ pathname: 'edit', search }}
          preventScrollReset
        >
          Edit Asset
        </ButtonLink>
      )}
      {isActive && canManage && (
        <Button
          variant="secondary"
          size="toolbar"
          icon={hasHistory ? 'archive' : 'delete'}
          disabled={archiveProblem !== null}
          title={archiveProblem ?? undefined}
          onClick={() => openDialog('retire')}
        >
          {hasHistory ? 'Archive' : 'Delete'}
        </Button>
      )}
    </>
  )
}

interface CardProps {
  title: string
  note?: ReactNode
  className: string
  children: ReactNode
}

function Card({ title, note, className, children }: CardProps) {
  return (
    <section
      className={classNames(
        'flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-lg',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
        <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
        {note}
      </div>
      {children}
    </section>
  )
}

function Overview({ details: { asset, typeName, money } }: { details: AssetDetails }) {
  const facts: AssetMoney['acquisition'] = [
    { label: 'Asset Type', value: typeName },
    { label: 'Make / Model', value: asset.makeModel || '—' },
    { label: 'Year', value: asset.year ? String(asset.year) : '—' },
    { label: 'Serial Number', value: asset.serial || '—' },
    ...(money?.acquisition ?? []),
    { label: 'Home Yard', value: asset.homeYard || '—' },
  ]
  return (
    <Card
      title="Overview & Specifications"
      note={
        <Badge tone="neutral" size="md" square>
          {ACQUISITION_NAMES[asset.acquisition.type]}
        </Badge>
      }
      className={money ? 'lg:col-span-7' : 'lg:col-span-12'}
    >
      <dl className="grid grid-cols-2 gap-gutter-md sm:grid-cols-3">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="font-label text-label-md text-on-surface-muted">{label}</dt>
            <dd className="mt-0.5 font-body text-body-md text-on-surface tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {asset.notes && (
        <div className="border-t border-outline-variant pt-gutter-sm">
          <p className="mb-1 font-label text-label-md text-on-surface-muted">Operational Notes</p>
          <p className="font-body text-body-sm whitespace-pre-line text-on-surface-body">
            {asset.notes}
          </p>
        </div>
      )}
    </Card>
  )
}

function RatesCard({ rates }: { rates: Rates }) {
  return (
    <Card title="Configured Rates (EUR)" className="lg:col-span-5">
      <div className="grid grid-cols-2 gap-gutter-sm">
        {RATE_UNITS.map((unit) => {
          const rate = rates[unit]
          return (
            <div
              key={unit}
              className="rounded border border-outline-variant bg-surface-base p-gutter-sm"
            >
              <span className="font-label text-label-md text-on-surface-muted">
                {RATE_NAMES[unit]}
              </span>
              <p className="mt-0.5 font-headline text-headline-sm text-on-surface tabular-nums">
                {rate === null ? '—' : formatEur(rate)}
              </p>
            </div>
          )
        })}
      </div>
      <p className="rounded border border-outline-variant bg-surface-subtle p-gutter-sm font-body text-body-sm text-on-surface-body">
        Rate Engine automatically selects the lowest-cost combination of 28-day, weekly, daily, and
        hourly tiers for whole-hour durations.
      </p>
    </Card>
  )
}

interface ProfitabilityProps {
  summary: LedgerSummary
  paging: Paging<LedgerRow>
  onAddEntry: () => void
}

function Profitability({ summary, paging, onAddEntry }: ProfitabilityProps) {
  const { can, company } = useWorkspace()
  const { spendCents, earnCents, internalCents, externalCents, netCents } = summary
  // Non-breaking spaces keep each name with its amount.
  const categories = summary.spendByCategory.map(({ category, cents }) =>
    `${CATEGORY_NAMES[category]} ${formatEurWhole(cents)}`.replaceAll(' ', '\u00a0'),
  )
  return (
    <section className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">
              Per-Asset Profitability & Ledger
            </h2>
            <LockBadge title="Entries cannot be edited or deleted. Use 'Add Expense / Correcting Entry' with a negative amount and comment to reverse an error.">
              Append-Only
            </LockBadge>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted">
            Hidden from Foremen. Use negative correcting entries to reverse errors.
          </p>
        </div>
        {can('assets.manage') && (
          <Button icon="add" onClick={onAddEntry}>
            Add Expense / Correcting Entry
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
        <KpiCard
          size="lg"
          label="Total Spend"
          value={formatEur(spendCents)}
          note={categories.join(' · ') || 'No expenses yet'}
        />
        <KpiCard
          size="lg"
          label="Total Earn (Returned Invoices)"
          value={formatEur(earnCents)}
          note={`Internal: ${formatEur(internalCents)} · External: ${formatEur(externalCents)}`}
        />
        <KpiCard
          size="lg"
          label="Net Profitability (Earn − Spend)"
          value={withSign(netCents)}
          note={marginNote(summary)}
          trend={netCents < 0 ? 'loss' : 'gain'}
          trendNote
        />
      </div>

      <DataTable
        label="Ledger entries"
        columns={ledgerColumns(timeZoneCity(company.timeZone))}
        rows={paging.rows}
        rowKey={({ id }) => id}
        empty="Nothing has been recorded yet."
        footer={<Pagination paging={paging} noun="entries" variant="numbered" />}
      />
    </section>
  )
}

function marginNote({ earnCents, netCents }: LedgerSummary): string {
  if (earnCents <= 0) return 'No income yet'
  const percent = (netCents / earnCents) * 100
  const sign = percent > 0 ? '+' : ''
  return `${percent < 0 ? 'Negative' : 'Positive'} margin (${sign}${percent.toFixed(1)}% of Earn)`
}

function ledgerColumns(city: string): Column<LedgerRow>[] {
  return [
    {
      id: 'date',
      header: `Date (${city})`,
      className: 'font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap',
      render: ({ date }) => formatDate(date),
    },
    {
      id: 'kind',
      header: 'Type / Category',
      render: ({ tone, label }) => <Badge tone={tone}>{label}</Badge>,
    },
    {
      id: 'source',
      header: 'Source / Reference',
      className: 'font-label text-label-md whitespace-nowrap',
      render: ({ invoice, source }) =>
        invoice ? (
          <Link to={invoicePath(invoice)} className="text-primary tabular-nums hover:underline">
            {invoice.number}
          </Link>
        ) : (
          <span className="text-on-surface-muted">{source}</span>
        ),
    },
    {
      id: 'description',
      header: 'Description / Comment',
      className: 'font-body text-body-sm text-on-surface-body',
      render: ({ description }) => description,
    },
    {
      id: 'amount',
      header: 'Amount (EUR)',
      alignEnd: true,
      className: 'font-label text-label-lg',
      render: ({ cents }) => <SignedAmount cents={cents} />,
    },
  ]
}

interface ReservationsProps {
  bookings: AssetBooking[]
  /** Not set for assets that nobody can book any more. */
  onRequest?: () => void
}

function Reservations({ bookings, onRequest }: ReservationsProps) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Upcoming & Active Reservations
          </h2>
          <LockBadge>Non-Editable</LockBadge>
        </div>
        {onRequest && (
          <Button size="sm" icon="add" onClick={onRequest}>
            Request This Asset
          </Button>
        )}
      </div>
      {bookings.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-muted">No upcoming reservations.</p>
      ) : (
        <ul className="divide-y divide-outline-variant rounded border border-outline-variant">
          {bookings.map((booking) => (
            <ReservationRow key={booking.reservation.id} booking={booking} />
          ))}
        </ul>
      )}
    </section>
  )
}

function ReservationRow({ booking: { reservation, isVisible } }: { booking: AssetBooking }) {
  const { company, findCustomer, findJob } = useWorkspace()
  const { number, startAt, endAt } = reservation
  return (
    <li className="flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-sm">
      {isVisible ? (
        <div>
          <Link
            to={`/reservations?selected=${number}`}
            className="font-label text-label-lg text-primary tabular-nums hover:underline"
          >
            {number}
          </Link>{' '}
          <span className="ml-gutter-sm font-body text-body-sm text-on-surface-body">
            {findCustomer(reservation.customerId)?.name} · {findJob(reservation.jobId)?.name}
          </span>
        </div>
      ) : (
        <span className="font-label text-label-lg text-on-surface-muted">Busy</span>
      )}
      <div className="flex items-center gap-gutter-md">
        <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
          {formatPeriod(startAt, endAt, company.timeZone)}
        </span>
        <ReservationBadge state={reservation.state} />
      </div>
    </li>
  )
}
