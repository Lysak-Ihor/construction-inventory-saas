import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { KIND_NAMES, TIER_NAMES } from '../../components/labels'
import { ReservationBadge } from '../../components/StatusBadge'
import { useWorkspace } from '../../context/useApp'
import { holdsAsset } from '../../domain/availability'
import { formatEur } from '../../domain/money'
import { formatPeriod, timeZoneCity } from '../../domain/time'
import { invoicePath } from '../invoices/invoiceFilters'
import type { ReservationRow } from './reservationRows'

export interface ReservationDetailProps {
  row: ReservationRow
  /** Opens a request that continues or repeats this reservation. */
  onRequest: () => void
  onCancel: () => void
}

/** The selected reservation beside the table. Nothing in it can be edited. */
export function ReservationPanel({ row, onRequest, onCancel }: ReservationDetailProps) {
  const { can, company } = useWorkspace()
  const { reservation, asset, customer, job } = row
  const { number, state, startAt, endAt } = reservation
  return (
    <aside
      aria-label={`Reservation ${number}`}
      className="flex flex-col gap-gutter-md self-start rounded-md border border-outline-variant bg-surface p-gutter-lg lg:col-span-5"
    >
      <div className="flex items-start justify-between border-b border-outline-variant pb-gutter-sm">
        <div>
          <span className="font-label text-label-sm text-on-surface-muted">Reservation Detail</span>
          <h2 className="font-headline text-headline-md text-on-surface tabular-nums">{number}</h2>
        </div>
        <ReservationBadge state={state} size="md" />
      </div>

      <div className="flex items-start gap-gutter-sm rounded border border-outline-variant bg-surface-subtle p-gutter-sm">
        <Icon name="lock" className="mt-0.5 shrink-0 text-on-surface-body" />
        <p className="font-body text-body-sm text-on-surface-body">
          Reservations are immutable once approved. To extend or change dates,{' '}
          <button type="button" onClick={onRequest} className="font-bold hover:underline">
            Create new request
          </button>
          .
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-gutter-sm text-body-sm">
        <Fact label="Asset">
          <Link to={`/assets/${asset.id}`} className="font-medium hover:underline">
            {asset.number} · {asset.name}
          </Link>
        </Fact>
        <Fact label={`Customer (${KIND_NAMES[customer.kind]})`}>{customer.name}</Fact>
        <Fact label="Job Site">{job.name}</Fact>
        <Fact label={`Window (${timeZoneCity(company.timeZone)})`}>
          <span className="tabular-nums">{formatPeriod(startAt, endAt, company.timeZone)}</span>
        </Fact>
      </dl>

      {can('finance.view') && <FixedPrice row={row} />}

      <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
        <Button fullWidth onClick={onRequest}>
          {holdsAsset(reservation) ? 'Create New Request for Extension' : 'Create New Request'}
        </Button>
        {state === 'reserved' && can('reservations.cancel') && (
          <Button variant="destructive" fullWidth onClick={onCancel}>
            Cancel Reservation
          </Button>
        )}
      </div>
    </aside>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-label text-label-md text-on-surface-muted">{label}</dt>
      <dd className="mt-0.5 text-on-surface">{children}</dd>
    </div>
  )
}

function FixedPrice({ row: { reservation, invoice, billedCents } }: { row: ReservationRow }) {
  return (
    <div className="rounded border border-outline-variant bg-surface-base p-gutter-sm">
      <p className="mb-1 font-label text-label-md text-on-surface">Fixed Price Breakdown (EUR)</p>
      {reservation.state === 'canceled' ? (
        <p className="font-body text-body-sm text-on-surface-body">
          Canceled before the start, so nothing is billed.
        </p>
      ) : (
        reservation.price.lines.map(({ unit, quantity, rateCents, totalCents }) => (
          <div
            key={unit}
            className="flex justify-between font-body text-body-sm text-on-surface-body tabular-nums"
          >
            <span>
              {quantity} × {TIER_NAMES[unit].replace(')', ` @ ${formatEur(rateCents)})`)}
            </span>
            <span>{formatEur(totalCents)}</span>
          </div>
        ))
      )}
      <div className="mt-2 flex justify-between border-t border-outline-variant pt-2 font-label text-label-lg text-on-surface tabular-nums">
        <span>
          Fixed Total
          {invoice && (
            <>
              {' · '}
              <Link
                to={invoicePath(invoice)}
                className="text-primary hover:underline"
              >
                {invoice.number}
              </Link>
            </>
          )}
        </span>
        <span>{formatEur(billedCents)}</span>
      </div>
    </div>
  )
}
