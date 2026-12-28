import { bookingProblem, type Period } from '../../domain/availability'
import { periodProblem, type RequestInput } from '../../domain/bookings'
import {
  addDays,
  addHours,
  hoursBetween,
  isLocalDate,
  localDate,
  localTime,
  toInstant,
} from '../../domain/time'
import type { Asset, Instant, Reservation } from '../../domain/types'

/** The form as text. Start and end are in the company's time zone, as "2026-12-26T07:00". */
export interface RequestFormValues {
  assetId: string
  customerId: string
  jobId: string
  start: string
  end: string
}

/** Tomorrow at 07:00, for one day. */
export function emptyRequestForm(now: Instant, timeZone: string): RequestFormValues {
  const tomorrow = addDays(localDate(now, timeZone), 1)
  return {
    assetId: '',
    customerId: '',
    jobId: '',
    start: `${tomorrow}T07:00`,
    end: `${addDays(tomorrow, 1)}T07:00`,
  }
}

export function toMomentInput(instant: Instant, timeZone: string): string {
  return `${localDate(instant, timeZone)}T${localTime(instant, timeZone)}`
}

/** Null while the date or the time is not complete. */
export function readMoment(text: string, timeZone: string): Instant | null {
  const [, date, hour, minute] = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(text) ?? []
  if (!date || !isLocalDate(date)) return null
  return toInstant(date, Number(hour) + Number(minute) / 60, timeZone)
}

/** A start after the end moves the end along, so the booking keeps its length. */
export function moveStart(
  values: RequestFormValues,
  start: string,
  timeZone: string,
): RequestFormValues {
  const [before, after, end] = [values.start, start, values.end].map((text) =>
    readMoment(text, timeZone),
  )
  if (!before || !after || !end || end <= before || after < end) return { ...values, start }
  return {
    ...values,
    start,
    end: toMomentInput(addHours(after, hoursBetween(before, end)), timeZone),
  }
}

export interface RequestCheck {
  /** Null until start and end are complete. */
  period: Period | null
  /** Why this asset cannot be booked for this period, or null. */
  problem: string | null
  /** Null until everything is filled in and free. */
  input: RequestInput | null
}

export function checkRequest(
  values: RequestFormValues,
  asset: Asset | undefined,
  context: { reservations: Reservation[]; timeZone: string; now: Instant },
): RequestCheck {
  const { reservations, timeZone, now } = context
  const startAt = readMoment(values.start, timeZone)
  const endAt = readMoment(values.end, timeZone)
  if (!startAt || !endAt) return { period: null, problem: null, input: null }

  const period = { startAt, endAt }
  const problem =
    periodProblem(period, now) ??
    (asset ? bookingProblem(asset, period, reservations, timeZone) : null)
  const { assetId, customerId, jobId } = values
  const isComplete = Boolean(asset && customerId && jobId)
  return {
    period,
    problem,
    input: isComplete && !problem ? { assetId, customerId, jobId, ...period } : null,
  }
}
