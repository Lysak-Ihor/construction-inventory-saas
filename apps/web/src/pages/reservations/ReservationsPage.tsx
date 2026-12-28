import { useState } from 'react'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { type Column, DataTable } from '../../components/DataTable'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { RESERVATION_STATE_NAMES } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { PageHeader, TimeZoneNote } from '../../components/shell/PageHeader'
import { ReservationBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import { formatEur } from '../../domain/money'
import { formatBookingDays } from '../../domain/time'
import type { ReservationState } from '../../domain/types'
import { pagingOf, sortingOf, sortRows, type SortValues, useListView } from '../../hooks/useListView'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { RequestModal } from '../requests/RequestModal'
import type { RequestFormValues } from '../requests/requestValues'
import { ReservationCard, SelectedReservationCard } from './ReservationCards'
import { ReservationPanel } from './ReservationPanel'
import { followUpRequest, type ReservationRow, reservationRows } from './reservationRows'

const STATES: ReservationState[] = ['reserved', 'on_site', 'returned', 'canceled']

/** How far each state is from being over. */
const STATE_ORDER: Record<ReservationState, number> = {
  reserved: 0,
  on_site: 1,
  returned: 2,
  canceled: 3,
}

const SORT_VALUES: SortValues<ReservationRow> = {
  number: ({ reservation }) => reservation.number,
  asset: ({ asset }) => asset.number,
  state: ({ reservation }) => STATE_ORDER[reservation.state],
  total: ({ billedCents }) => billedCents,
}

type Dialog =
  | { type: 'request'; initial: Partial<RequestFormValues> }
  | { type: 'cancel'; row: ReservationRow }

/** Approved bookings, from reserved through on site to returned. They can be canceled, not edited. */
export function ReservationsPage() {
  const { dispatch } = useApp()
  const workspace = useWorkspace()
  const { can, company, reservations } = workspace
  const isDesktop = useIsDesktop()
  const view = useListView({ state: 'all', sort: '', page: '', selected: '' })
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const state = STATES.find((other) => other === view.state.state) ?? 'all'
  const sorting = sortingOf(view)
  const rows = sortRows(reservationRows(workspace, state), sorting, SORT_VALUES)
  const selectedIndex = Math.max(
    0,
    rows.findIndex(({ reservation }) => reservation.number === view.state.selected),
  )
  const selected: ReservationRow | undefined = rows[selectedIndex]
  const paging = pagingOf(view, rows, selectedIndex)
  const select = ({ reservation }: ReservationRow) => view.change({ selected: reservation.number })

  const chips = (
    <FilterChips
      label="Status"
      round={!isDesktop}
      chips={[
        { value: 'all' as const, label: `All (${reservations.length})` },
        ...STATES.map((value) => ({ value, label: RESERVATION_STATE_NAMES[value] })),
      ]}
      value={state}
      onChange={(value) => view.change({ state: value, selected: '' })}
    />
  )
  const empty = (
    <EmptyState
      icon="event_available"
      title="No reservations here"
      text={
        state === 'all'
          ? 'A reservation appears as soon as a request is approved.'
          : `No reservation is ${RESERVATION_STATE_NAMES[state].toLowerCase()} right now.`
      }
      bare={isDesktop}
    />
  )
  const details = selected && {
    row: selected,
    onRequest: () =>
      setDialog({ type: 'request', initial: followUpRequest(selected, company.timeZone) }),
    onCancel: () => setDialog({ type: 'cancel', row: selected }),
  }
  const newRequest = () => setDialog({ type: 'request', initial: {} })
  const closeDialog = () => setDialog(null)

  const openDialog = (
    <>
      {dialog?.type === 'request' && (
        <RequestModal initial={dialog.initial} onClose={closeDialog} />
      )}
      {dialog?.type === 'cancel' && (
        <CancelModal
          row={dialog.row}
          onConfirm={() =>
            dispatch({ type: 'reservation/cancel', reservationId: dialog.row.reservation.id })
          }
          onClose={closeDialog}
        />
      )}
    </>
  )

  if (!isDesktop) {
    return (
      <>
        <MobileHeader
          title="Reservations"
          action={
            <Button size="compact" icon="add" onClick={newRequest}>
              Request
            </Button>
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
          {chips}
          {rows.length === 0 && empty}
          <section className="flex flex-col gap-gutter-sm">
            {paging.rows.map((row) =>
              row === selected && details ? (
                <SelectedReservationCard key={row.reservation.id} {...details} />
              ) : (
                <ReservationCard
                  key={row.reservation.id}
                  row={row}
                  onSelect={() => select(row)}
                />
              ),
            )}
          </section>
          {paging.pageCount > 1 && (
            <div className="overflow-hidden rounded-md border border-outline-variant">
              <Pagination paging={paging} noun="reservations" variant="phone" />
            </div>
          )}
        </main>
        {openDialog}
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Reservations"
        crumb="Reservations"
        actions={
          <>
            <TimeZoneNote />
            <Button size="sm" icon="add" onClick={newRequest}>
              Create New Request
            </Button>
          </>
        }
      />
      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-gutter-lg p-gutter-lg lg:grid-cols-12">
        <section className="flex min-w-0 flex-col gap-gutter-md lg:col-span-7">
          <div className="rounded-md border border-outline-variant bg-surface p-gutter-sm">
            {chips}
          </div>
          <DataTable
            label="Reservations"
            columns={COLUMNS.filter(({ id }) => id !== 'total' || can('finance.view'))}
            rows={paging.rows}
            rowKey={({ reservation }) => reservation.id}
            sorting={sorting}
            onRowClick={select}
            isSelected={(row) => row === selected}
            empty={empty}
            footer={paging.pageCount > 1 && <Pagination paging={paging} noun="reservations" />}
          />
        </section>
        {details && <ReservationPanel {...details} />}
      </main>
      {openDialog}
    </>
  )
}

const COLUMNS: Column<ReservationRow>[] = [
  {
    id: 'number',
    header: 'Res #',
    sortable: true,
    opensRow: true,
    className: 'font-label text-label-lg tabular-nums whitespace-nowrap',
    render: ({ reservation }) => (
      <span
        className={reservation.state === 'canceled' ? 'text-on-surface-muted' : 'text-primary'}
      >
        {reservation.number}
      </span>
    ),
  },
  {
    id: 'asset',
    header: 'Asset & Job',
    sortable: true,
    render: ({ reservation, asset, invoice, period }) => (
      <>
        <p
          className={
            reservation.state === 'canceled'
              ? 'font-body text-body-md text-on-surface-body'
              : 'font-body text-body-md font-medium text-on-surface'
          }
        >
          {asset.number} · {asset.name}
        </p>
        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
          {[period, invoice?.number].filter(Boolean).join(' · ')}
        </p>
      </>
    ),
  },
  {
    id: 'state',
    header: 'Status',
    sortable: true,
    render: ({ reservation }) => <ReservationBadge state={reservation.state} />,
  },
  {
    id: 'total',
    header: 'Total (EUR)',
    sortable: true,
    alignEnd: true,
    render: ({ reservation, billedCents }) => (
      <span
        className={
          reservation.state === 'canceled'
            ? 'font-body text-body-md text-on-surface-muted'
            : 'font-label text-label-lg text-on-surface'
        }
      >
        {formatEur(billedCents)}
      </span>
    ),
  },
]

interface CancelModalProps {
  row: ReservationRow
  onConfirm: () => void
  onClose: () => void
}

function CancelModal({ row: { reservation, asset, job }, onConfirm, onClose }: CancelModalProps) {
  const { company } = useWorkspace()
  const { number, startAt, endAt } = reservation
  return (
    <ConfirmModal
      title={`Cancel ${number}?`}
      confirmLabel="Cancel Reservation"
      cancelLabel="Keep Reservation"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p>
        {asset.number} will not go to {job.name} and becomes free for{' '}
        {formatBookingDays(startAt, endAt, company.timeZone)}. No invoice is issued.
      </p>
      <p>This cannot be undone.</p>
    </ConfirmModal>
  )
}
