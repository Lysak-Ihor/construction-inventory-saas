import { type ReactNode, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { classNames } from '../../components/classNames'
import { Icon } from '../../components/Icon'
import { ReservationBadge } from '../../components/StatusBadge'
import { useWorkspace } from '../../context/useApp'
import { holdsAsset } from '../../domain/availability'
import { formatEur } from '../../domain/money'
import { formatPeriod, timeZoneCity } from '../../domain/time'
import { invoicePath } from '../invoices/invoiceFilters'
import type { ReservationDetailProps } from './ReservationPanel'
import type { ReservationRow } from './reservationRows'

interface ReservationCardProps {
  row: ReservationRow
  onSelect: () => void
}

/** One reservation in the phone list. A tap opens it in place. */
export function ReservationCard({ row, onSelect }: ReservationCardProps) {
  const { can } = useWorkspace()
  const { reservation, asset, invoice, shortPeriod, billedCents } = row
  const isCanceled = reservation.state === 'canceled'
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md text-left"
    >
      <span className="block min-w-0">
        <span className="flex items-center gap-gutter-xs">
          <span
            className={classNames(
              'font-label text-label-md tabular-nums',
              isCanceled ? 'text-on-surface-muted' : 'text-primary',
            )}
          >
            {reservation.number}
          </span>
          <ReservationBadge state={reservation.state} size="xs" />
        </span>
        <span className="mt-0.5 block font-body text-body-sm font-medium text-on-surface">
          {asset.number} · {asset.name}
        </span>
        <span className="block font-body text-[12px] text-on-surface-muted tabular-nums">
          {[shortPeriod, invoice?.number].filter(Boolean).join(' · ')}
        </span>
      </span>
      {can('finance.view') && (
        <span
          className={classNames(
            'shrink-0 font-label text-label-md tabular-nums',
            isCanceled ? 'text-on-surface-muted' : 'text-on-surface',
          )}
        >
          {formatEur(billedCents)}
        </span>
      )}
    </button>
  )
}

/** The open reservation in the phone list. */
export function SelectedReservationCard({ row, onRequest, onCancel }: ReservationDetailProps) {
  const { can, company } = useWorkspace()
  const ref = useRef<HTMLElement>(null)
  const { reservation, asset, job, invoice, billedCents } = row
  const { number, state, startAt, endAt } = reservation
  const canCancel = state === 'reserved' && can('reservations.cancel')

  // Opened by a link or near the edge of the screen, it may be out of sight.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [number])

  return (
    <section
      ref={ref}
      aria-label={`Reservation ${number}`}
      className="flex scroll-my-20 flex-col gap-gutter-sm rounded-md border border-primary bg-surface p-gutter-md not-first:mt-gutter-sm not-last:mb-gutter-sm"
    >
      <div className="flex items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-xs">
        <div>
          <span className="font-label text-label-sm text-on-surface-muted">
            Selected Reservation
          </span>
          <h2 className="font-headline text-headline-sm text-on-surface tabular-nums">{number}</h2>
        </div>
        <ReservationBadge state={state} />
      </div>
      <div className="flex items-center gap-gutter-xs rounded border border-outline-variant bg-surface-subtle p-gutter-xs font-body text-[12px] text-on-surface-body">
        <Icon name="lock" size={15} className="shrink-0" />
        <span>
          Immutable once approved. To extend,{' '}
          <button type="button" onClick={onRequest} className="font-bold">
            Create new request
          </button>
          .
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-gutter-xs text-body-sm">
        <Fact label="Asset">
          <Link to={`/assets/${asset.id}`} className="font-medium">
            {asset.number} · {asset.name}
          </Link>
        </Fact>
        {can('finance.view') && (
          <Fact label="Fixed Total">
            <span className="font-medium tabular-nums">{formatEur(billedCents)}</span>
            {invoice && (
              <Link
                to={invoicePath(invoice)}
                className="block text-primary tabular-nums"
              >
                {invoice.number}
              </Link>
            )}
          </Fact>
        )}
        <Fact label={`Window (${timeZoneCity(company.timeZone)})`} isWide>
          <span className="tabular-nums">
            {formatPeriod(startAt, endAt, company.timeZone)} · {job.name}
          </span>
        </Fact>
      </dl>
      <div className={classNames('grid gap-gutter-sm pt-gutter-xs', canCancel && 'grid-cols-2')}>
        {canCancel && (
          <Button variant="destructive" size="compact" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button size="compact" onClick={onRequest}>
          {holdsAsset(reservation) ? 'Extend (New Req.)' : 'New Request'}
        </Button>
      </div>
    </section>
  )
}

function Fact({
  label,
  isWide = false,
  children,
}: {
  label: string
  isWide?: boolean
  children: ReactNode
}) {
  return (
    <div className={isWide ? 'col-span-2' : undefined}>
      <dt className="font-label text-label-sm text-on-surface-muted">{label}</dt>
      <dd className="text-on-surface">{children}</dd>
    </div>
  )
}
