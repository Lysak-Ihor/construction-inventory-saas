import type { Instant, LocalDate } from './types'

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** The wall clock in a time zone at an instant, encoded as if it were UTC. */
function wallClock(ms: number, timeZone: string): number {
  const part: Record<string, number> = {}
  for (const { type, value } of formatterFor(timeZone).formatToParts(ms)) {
    part[type] = Number(value)
  }
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second)
}

function offset(ms: number, timeZone: string): number {
  const wholeSeconds = Math.floor(ms / 1000) * 1000
  return wallClock(wholeSeconds, timeZone) - wholeSeconds
}

/** The instant of a local date and hour. An hour skipped by daylight saving moves forward. */
export function toInstant(date: LocalDate, hour: number, timeZone: string): Instant {
  const wall = Date.parse(`${date}T00:00:00Z`) + hour * HOUR_MS
  const firstGuess = wall - offset(wall, timeZone)
  return new Date(wall - offset(firstGuess, timeZone)).toISOString()
}

export function localDate(instant: Instant, timeZone: string): LocalDate {
  return new Date(wallClock(Date.parse(instant), timeZone)).toISOString().slice(0, 10)
}

/** 07:00 */
export function localTime(instant: Instant, timeZone: string): string {
  return new Date(wallClock(Date.parse(instant), timeZone)).toISOString().slice(11, 16)
}

/** 2026-12-16T07:00:00+01:00, which is ISO 8601 with the local time. */
export function toIsoLocal(instant: Instant, timeZone: string): string {
  const ms = Date.parse(instant)
  const minutes = offset(ms, timeZone) / 60_000
  const twoDigits = (value: number) => String(Math.trunc(Math.abs(value))).padStart(2, '0')
  const wall = new Date(ms + minutes * 60_000).toISOString().slice(0, 19)
  return `${wall}${minutes < 0 ? '-' : '+'}${twoDigits(minutes / 60)}:${twoDigits(minutes % 60)}`
}

/** Whole hours between two instants, measured in UTC so daylight saving never changes a price. */
export function hoursBetween(startAt: Instant, endAt: Instant): number {
  return (Date.parse(endAt) - Date.parse(startAt)) / HOUR_MS
}

export function addHours(instant: Instant, hours: number): Instant {
  return new Date(Date.parse(instant) + hours * HOUR_MS).toISOString()
}

/** The next whole hour, or the same instant when it is already on the hour. */
export function nextWholeHour(instant: Instant): Instant {
  return new Date(Math.ceil(Date.parse(instant) / HOUR_MS) * HOUR_MS).toISOString()
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
}

/** Keeps the day of the month where it can: 31 Jan + 1 month is 28 Feb. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const [year, month, day] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10)
}

export function startOfMonth(date: LocalDate): LocalDate {
  return `${date.slice(0, 7)}-01`
}

export function endOfMonth(date: LocalDate): LocalDate {
  return addDays(addMonths(startOfMonth(date), 1), -1)
}

/** Mon */
export function weekdayName(date: LocalDate): string {
  return WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
}

/** "Berlin" for "Europe/Berlin", to say briefly whose clock is shown. */
export function timeZoneCity(timeZone: string): string {
  return timeZone.slice(timeZone.lastIndexOf('/') + 1).replaceAll('_', ' ')
}

export function isLocalDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const parsed = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(text)
}

/** 18 Dec */
export function formatDayMonth(date: LocalDate): string {
  return `${date.slice(8)} ${MONTHS[Number(date.slice(5, 7)) - 1]}`
}

/** 16 Dec 2026 */
export function formatDate(date: LocalDate): string {
  return `${formatDayMonth(date)} ${date.slice(0, 4)}`
}

/** Mar 2027 */
export function formatMonth(date: LocalDate): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`
}

/** 18 Dec 07:00 */
export function formatMoment(instant: Instant, timeZone: string): string {
  return `${formatDayMonth(localDate(instant, timeZone))} ${localTime(instant, timeZone)}`
}

/** 18 Dec 07:00 – 24 Dec 18:00 */
export function formatPeriod(startAt: Instant, endAt: Instant, timeZone: string): string {
  return `${formatMoment(startAt, timeZone)} – ${formatMoment(endAt, timeZone)}`
}

/** 18–24 Dec, 28 Dec – 03 Jan, or 18 Dec for a single day. */
export function formatDayRange(from: LocalDate, to: LocalDate): string {
  if (from === to) return formatDayMonth(from)
  if (from.slice(0, 7) === to.slice(0, 7)) return `${from.slice(8)}–${formatDayMonth(to)}`
  return `${formatDayMonth(from)} – ${formatDayMonth(to)}`
}

/** The days a booking touches. A booking that ends at midnight does not touch the next day. */
export function formatBookingDays(startAt: Instant, endAt: Instant, timeZone: string): string {
  const lastMoment = new Date(Date.parse(endAt) - 1).toISOString()
  return formatDayRange(localDate(startAt, timeZone), localDate(lastMoment, timeZone))
}

/** 155h as "6d 11h", 48h as "2 days", 5h as "5 hours". */
export function formatDuration(hours: number): string {
  const days = Math.floor(hours / 24)
  const rest = hours % 24
  if (days === 0) return hours === 1 ? '1 hour' : `${hours} hours`
  if (rest === 0) return days === 1 ? '1 day' : `${days} days`
  return `${days}d ${rest}h`
}
