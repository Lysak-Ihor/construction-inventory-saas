import { RESERVATION_STATE_NAMES } from '../../components/labels'
import type { Workspace } from '../../context/workspace'
import { holdsAsset, openMaintenance, overlaps, type Period } from '../../domain/availability'
import {
  addDays,
  addHours,
  formatBookingDays,
  formatDayMonth,
  formatPeriod,
  localTime,
  nextWholeHour,
  toInstant,
  weekdayName,
} from '../../domain/time'
import type { Asset, Instant, LocalDate, Reservation, ReservationState } from '../../domain/types'
import { type RequestFormValues, toMomentInput } from '../requests/requestValues'

export type CalendarView = 'week' | 'day'

/** One column of the calendar: a day of the week, or an hour of the day. */
export interface Slot extends Period {
  /** "Mon 21" or "07" */
  label: string
  /** "M 21" or "07", for phones. */
  shortLabel: string
  /** "Mon 21 Dec" or "21 Dec 07:00" */
  name: string
  /** When a request made from this slot starts. */
  requestAt: Instant
}

/** Requests made from a day of the week start at this hour. */
const WORKDAY_START = 7

/** Seven days from a date on, or the hours of that date. */
export function calendarSlots(view: CalendarView, from: LocalDate, timeZone: string): Slot[] {
  if (view === 'week') {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(from, index)
      const weekday = weekdayName(date)
      const day = date.slice(8)
      return {
        startAt: toInstant(date, 0, timeZone),
        endAt: toInstant(addDays(date, 1), 0, timeZone),
        label: `${weekday} ${day}`,
        shortLabel: `${weekday[0]} ${day}`,
        name: `${weekday} ${formatDayMonth(date)}`,
        requestAt: toInstant(date, WORKDAY_START, timeZone),
      }
    })
  }
  const slots: Slot[] = []
  const midnight = toInstant(addDays(from, 1), 0, timeZone)
  let startAt = toInstant(from, 0, timeZone)
  // Counts real hours: a day has 23 or 25 of them when the clocks change.
  while (startAt < midnight) {
    const endAt = addHours(startAt, 1)
    const time = localTime(startAt, timeZone)
    const label = time.slice(0, 2)
    const name = `${formatDayMonth(from)} ${time}`
    slots.push({ startAt, endAt, label, shortLabel: label, name, requestAt: startAt })
    startAt = endAt
  }
  return slots
}

export type BarTone = 'info' | 'warning' | 'danger' | 'neutral'

/** A booking, a pending request or a maintenance period on the slots it touches. */
export interface CalendarBar {
  key: string
  tone: BarTone
  text: string
  /** The text with the exact times. */
  title: string
  /** Where the details are, or null when the user may not see them. */
  to: string | null
  /** The maintenance that blocks the asset right now. */
  isBlock: boolean
  /** Positions of the first and last slot. */
  first: number
  last: number
  /** Bars that share a slot are drawn below each other. */
  lane: number
}

/** A booking or pending request that cannot go ahead because the asset needs maintenance. */
export interface Conflict {
  key: string
  /** "RES-2044 (22–26 Dec)" */
  text: string
  to: string | null
}

export interface CalendarRow {
  asset: Asset
  /** In the order they start. */
  bars: CalendarBar[]
  /** Set while the asset needs maintenance. */
  block: { note: string; conflicts: Conflict[] } | null
  freeSlots: Slot[]
}

/** Every asset that can be booked, by number. */
export function calendarRows(
  workspace: Workspace,
  slots: Slot[],
  asForeman: boolean,
): CalendarRow[] {
  return workspace.assets
    .filter(({ archivedAt }) => !archivedAt)
    .sort((a, b) => a.number.localeCompare(b.number, 'en', { numeric: true }))
    .map((asset) => calendarRow(workspace, asset, slots, asForeman))
}

function calendarRow(
  workspace: Workspace,
  asset: Asset,
  slots: Slot[],
  asForeman: boolean,
): CalendarRow {
  const { timeZone } = workspace.company
  const range = { startAt: slots[0].startAt, endAt: slots.at(-1)!.endAt }
  const open = openMaintenance(asset)
  const isBlocked = open !== null && open.startAt < range.endAt

  const bookings = bookingsOf(workspace, asset, asForeman).filter((booking) =>
    overlaps(booking, range),
  )
  const isConflict = (booking: Booking) => isBlocked && booking.isUpcoming
  const conflicts = mergeBusy(bookings.filter(isConflict), slots)
  const others = mergeBusy(
    bookings.filter((booking) => !isConflict(booking)),
    slots,
  )

  const maintenance = asset.maintenance.flatMap(({ startAt, endAt, note }) => {
    const period = { startAt, endAt: endAt ?? range.endAt }
    if (!overlaps(period, range)) return []
    const text = `Needs Maintenance${endAt ? '' : ' — Booking Blocked'}${note && ` (${note})`}`
    return {
      key: `maintenance-${startAt}`,
      tone: 'danger' as const,
      text,
      title: endAt ? `${text} · ${formatPeriod(startAt, endAt, timeZone)}` : text,
      to: `/assets/${asset.id}`,
      isBlock: endAt === null,
      ...place(period, slots),
    }
  })
  const bars = stack([
    ...maintenance,
    ...others.map(({ key, tone, text, to, startAt, endAt }) => ({
      key,
      tone,
      text,
      title: `${text} · ${formatPeriod(startAt, endAt, timeZone)}`,
      to,
      isBlock: false,
      ...place({ startAt, endAt }, slots),
    })),
  ])

  return {
    asset,
    bars,
    block: isBlocked
      ? {
          note: open.note,
          conflicts: conflicts.map(({ key, name, startAt, endAt, to }) => ({
            key,
            text: `${name} (${formatBookingDays(startAt, endAt, timeZone)})`,
            to,
          })),
        }
      : null,
    freeSlots: slots.filter((_, index) =>
      bars.every(({ first, last }) => index < first || index > last),
    ),
  }
}

interface Booking extends Period {
  key: string
  tone: BarTone
  /** "RES-2046" */
  name: string
  text: string
  to: string | null
  /** Has not started, so maintenance can still get in the way. */
  isUpcoming: boolean
}

const STATE_TONES: Record<ReservationState, BarTone> = {
  reserved: 'warning',
  on_site: 'info',
  returned: 'neutral',
  canceled: 'neutral',
}

/** What Foremen see of other people's bookings and requests. */
const BUSY = { tone: 'neutral', name: 'Busy', text: 'Busy', to: null } as const

function bookingsOf(
  { allRequests, allReservations, findCustomer, findJob, user }: Workspace,
  asset: Asset,
  asForeman: boolean,
): Booking[] {
  const mask = <T extends { requestedBy: string }>(record: T, booking: Booking): Booking => {
    if (record.requestedBy === user.id) {
      return { ...booking, text: `${booking.text} ${asForeman ? '(Your Booking)' : '(Own)'}` }
    }
    return asForeman ? { ...booking, ...BUSY } : booking
  }
  const reservations = allReservations
    .filter(({ assetId, state }) => assetId === asset.id && state !== 'canceled')
    .map((reservation) => {
      const { id, number, state, jobId, startAt, endAt } = reservation
      return mask(reservation, {
        key: id,
        tone: STATE_TONES[state],
        name: number,
        text: `${number} · ${RESERVATION_STATE_NAMES[state]} · ${findJob(jobId)?.name}`,
        to: `/reservations?selected=${number}`,
        isUpcoming: state === 'reserved',
        startAt,
        endAt,
      })
    })
  const requests = allRequests
    .filter(({ assetId, status }) => assetId === asset.id && status === 'pending')
    .map((request) => {
      const { id, number, customerId, startAt, endAt } = request
      return mask(request, {
        key: id,
        tone: 'warning',
        name: number,
        text: `${number} · Pending · ${findCustomer(customerId)?.name}`,
        to: '/requests',
        isUpcoming: true,
        startAt,
        endAt,
      })
    })
  return [...reservations, ...requests].sort((a, b) => a.startAt.localeCompare(b.startAt))
}

/** One "Busy" for bookings that share a slot, which also hides how many there are. */
function mergeBusy(bookings: Booking[], slots: Slot[]): Booking[] {
  const merged: Booking[] = []
  for (const booking of bookings) {
    const index = merged.findLastIndex(({ name }) => name === BUSY.name)
    const previous = merged[index]
    const sharesSlot =
      booking.name === BUSY.name &&
      previous &&
      place(previous, slots).last >= place(booking, slots).first
    if (sharesSlot) {
      const endAt = previous.endAt > booking.endAt ? previous.endAt : booking.endAt
      merged[index] = { ...previous, endAt }
    } else {
      merged.push(booking)
    }
  }
  return merged
}

function place(period: Period, slots: Slot[]): { first: number; last: number } {
  return {
    first: slots.findIndex((slot) => overlaps(slot, period)),
    last: slots.findLastIndex((slot) => overlaps(slot, period)),
  }
}

function stack(bars: Omit<CalendarBar, 'lane'>[]): CalendarBar[] {
  const laneEnds: number[] = []
  return bars
    .toSorted((a, b) => a.first - b.first || b.last - a.last)
    .map((bar) => {
      const open = laneEnds.findIndex((end) => end < bar.first)
      const lane = open === -1 ? laneEnds.length : open
      laneEnds[lane] = bar.last
      return { ...bar, lane }
    })
}

/** "Mon–Thu" in a week, "07:00–18:00" in a day. */
export function spanText(
  view: CalendarView,
  { first, last }: Pick<CalendarBar, 'first' | 'last'>,
  slots: Slot[],
): string {
  if (view === 'day') {
    if (first === 0 && last === slots.length - 1) return 'All day'
    return `${slots[first].label}:00–${slots[last + 1]?.label ?? '24'}:00`
  }
  const [from, to] = [first, last].map((index) => weekdayOf(slots[index]))
  return first === last ? from : `${from}–${to}`
}

/** "1 day free (Fri)", "4 days free" or "Fully booked". */
export function freeText(view: CalendarView, freeSlots: Slot[]): string {
  const unit = view === 'week' ? 'day' : 'hour'
  if (freeSlots.length === 0) return 'Fully booked'
  if (freeSlots.length > 1) return `${freeSlots.length} ${unit}s free`
  const [slot] = freeSlots
  return `1 ${unit} free (${view === 'week' ? weekdayOf(slot) : `${slot.label}:00`})`
}

function weekdayOf({ label }: Slot): string {
  return label.slice(0, 3)
}

/** A table cell: one free slot without bars, or the slots of bars that touch each other. */
export interface Segment {
  first: number
  last: number
  bars: CalendarBar[]
}

export function segmentsOf(bars: CalendarBar[], slotCount: number): Segment[] {
  const segments: Segment[] = []
  const nextSlot = () => (segments.at(-1)?.last ?? -1) + 1
  const addFreeUntil = (end: number) => {
    for (let slot = nextSlot(); slot < end; slot++) {
      segments.push({ first: slot, last: slot, bars: [] })
    }
  }
  for (const bar of bars) {
    const group = segments.at(-1)
    if (group && bar.first <= group.last) {
      group.bars.push(bar)
      group.last = Math.max(group.last, bar.last)
    } else {
      addFreeUntil(bar.first)
      segments.push({ first: bar.first, last: bar.last, bars: [bar] })
    }
  }
  addFreeUntil(slotCount)
  return segments
}

export type RequestDraft = Pick<RequestFormValues, 'assetId' | 'start' | 'end'>

/**
 * The request form for a free slot, for one day or until the asset is needed again. Null when the
 * slot is over.
 */
export function draftRequest(
  asset: Asset,
  slot: Slot,
  context: { reservations: Reservation[]; timeZone: string; now: Instant },
): RequestDraft | null {
  const { reservations, timeZone, now } = context
  const earliest = nextWholeHour(now)
  const startAt = slot.requestAt > earliest ? slot.requestAt : earliest
  if (startAt >= slot.endAt) return null
  const [endAt] = reservations
    .filter((other) => other.assetId === asset.id && holdsAsset(other) && other.startAt > startAt)
    .map((other) => other.startAt)
    .concat(addHours(startAt, 24))
    .sort()
  return {
    assetId: asset.id,
    start: toMomentInput(startAt, timeZone),
    end: toMomentInput(endAt, timeZone),
  }
}
