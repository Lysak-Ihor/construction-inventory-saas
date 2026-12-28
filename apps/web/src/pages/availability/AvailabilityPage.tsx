import { useState } from 'react'
import { Button, ButtonLink, IconButton } from '../../components/Button'
import { classNames } from '../../components/classNames'
import { EmptyState } from '../../components/EmptyState'
import { CheckboxChip } from '../../components/Field'
import { SegmentedControl } from '../../components/SegmentedControl'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { shortCompanyName } from '../../components/shell/navigation'
import { PageHeader, SignOutButton, TimeZoneNote } from '../../components/shell/PageHeader'
import { useApp, useWorkspace } from '../../context/useApp'
import {
  addDays,
  formatDayMonth,
  formatDayRange,
  isLocalDate,
  localDate,
} from '../../domain/time'
import { useListView } from '../../hooks/useListView'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { RequestModal } from '../requests/RequestModal'
import type { RequestFormValues } from '../requests/requestValues'
import { calendarRows, calendarSlots, type CalendarView, draftRequest } from './calendar'
import { CalendarCards } from './CalendarCards'
import { type CalendarProps, CalendarTable } from './CalendarTable'

/** Who has which machine when, for a week that starts today or any other day. */
export function AvailabilityPage() {
  const { now } = useApp()
  const workspace = useWorkspace()
  const { can, company, allReservations } = workspace
  const { timeZone } = company
  const isDesktop = useIsDesktop()
  const { state, change } = useListView({ view: 'week', from: '', preview: '' })
  const [request, setRequest] = useState<Partial<RequestFormValues> | null>(null)

  const view: CalendarView = state.view === 'day' ? 'day' : 'week'
  const today = localDate(now, timeZone)
  const from = isLocalDate(state.from) ? state.from : today
  const goTo = (date: string) => change({ from: date === today ? '' : date })
  const seesEverything = can('bookings.viewAll')
  const asForeman = !seesEverything || state.preview === 'foreman'

  const slots = calendarSlots(view, from, timeZone)
  const calendar: CalendarProps = {
    view,
    slots,
    rows: calendarRows(workspace, slots, asForeman),
    draftFor: (asset, slot = slots.find(({ startAt }) => startAt >= now) ?? slots.at(-1)!) =>
      draftRequest(asset, slot, { reservations: allReservations, timeZone, now }),
    onRequest: setRequest,
  }

  const size = isDesktop ? 'sm' : 'row'
  const step = view === 'week' ? 7 : 1
  const range = view === 'week' ? formatDayRange(from, addDays(from, 6)) : formatDayMonth(from)
  const labels = { week: 'Week', day: 'Day' }
  labels[view] = isDesktop ? `${labels[view]} (${range})` : range

  const controls = (
    <>
      <SegmentedControl
        label="View"
        compact={!isDesktop}
        options={[
          { value: 'day', label: labels.day },
          { value: 'week', label: labels.week },
        ]}
        value={view}
        onChange={(value) => change({ view: value })}
      />
      <div className="flex items-center gap-gutter-xs">
        <IconButton
          icon="chevron_left"
          label={`Previous ${view}`}
          bordered
          onClick={() => goTo(addDays(from, -step))}
        />
        <Button variant="secondary" size={size} onClick={() => goTo(today)}>
          Today
        </Button>
        <IconButton
          icon="chevron_right"
          label={`Next ${view}`}
          bordered
          onClick={() => goTo(addDays(from, step))}
        />
      </div>
    </>
  )
  const preview = seesEverything && (
    <CheckboxChip
      label={`Preview Foreman View (Masks ${isDesktop ? 'other bookings' : 'others'} as "Busy")`}
      checked={asForeman}
      onChange={(checked) => change({ preview: checked ? 'foreman' : '' })}
      fullWidth={!isDesktop}
    />
  )
  const modal = request && <RequestModal initial={request} onClose={() => setRequest(null)} />
  const empty = calendar.rows.length === 0 && (
    <EmptyState
      icon="precision_manufacturing"
      title="No assets to book"
      text="Every machine that is not archived gets a row here."
      action={can('assets.manage') && <ButtonLink to="/assets/create">Add Asset</ButtonLink>}
    />
  )

  if (!isDesktop) {
    return (
      <>
        <MobileHeader
          title="Availability"
          tabTitle="Availability Calendar"
          subtitle={`${shortCompanyName(company.name)} · ${timeZone}`}
          action={
            <Button size="sm" icon="add" onClick={() => setRequest({})}>
              Request
            </Button>
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
          <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">{controls}</div>
            {preview}
            <Legend />
          </section>
          {empty || <CalendarCards {...calendar} />}
        </main>
        {modal}
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Fleet Availability Timeline"
        crumb="Availability"
        tabTitle="Availability Calendar"
        actions={
          <>
            <TimeZoneNote />
            <SignOutButton />
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-gutter-md p-gutter-lg">
        <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {controls}
            {preview}
          </div>
          <Legend />
        </section>
        {empty || <CalendarTable {...calendar} />}
      </main>
      {modal}
    </>
  )
}

function Legend() {
  const isDesktop = useIsDesktop()
  const items = [
    ['On Site', 'bg-info', 'text-on-info-container'],
    ['Reserved / Pending', 'bg-warning', 'text-on-warning-container'],
    [isDesktop ? 'Needs Maintenance' : 'Maint.', 'bg-danger', 'text-on-danger-container'],
  ]
  return (
    <div className="flex flex-wrap items-center gap-gutter-md font-label text-label-sm max-md:pt-1">
      {items.map(([name, dot, text]) => (
        <span
          key={name}
          className={classNames('inline-flex items-center', isDesktop ? 'gap-1.5' : 'gap-1', text)}
        >
          <span
            className={classNames('rounded-sm', isDesktop ? 'h-2.5 w-2.5' : 'h-2 w-2', dot)}
            aria-hidden="true"
          />
          {name}
        </span>
      ))}
    </div>
  )
}
