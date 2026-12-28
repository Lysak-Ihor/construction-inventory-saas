import { addHours, formatBookingDays, formatDate, localDate, localTime } from '../../domain/time'
import type { Instant, Invoice, LocalDate } from '../../domain/types'

/*
 * An invoice keeps the names and the time zone from the day it was issued. It is always read with
 * those, so it says the same on screen, in the PDF and in the CSV file, however old it is.
 */

export function issueDate({ issuedAt, timeZone }: Invoice): LocalDate {
  return localDate(issuedAt, timeZone)
}

/** 08 Dec 2026 07:00 – 16 Dec 2026 07:00 (Europe/Berlin) */
export function bookedPeriod({ startAt, endAt, timeZone }: Invoice): string {
  const moment = (instant: Instant) =>
    `${formatDate(localDate(instant, timeZone))} ${localTime(instant, timeZone)}`
  return `${moment(startAt)} – ${moment(endAt)} (${timeZone})`
}

/** 08–16 Dec 2026 */
export function bookedDays({ startAt, endAt, timeZone }: Invoice): string {
  const lastDay = localDate(addHours(endAt, -1), timeZone)
  return `${formatBookingDays(startAt, endAt, timeZone)} ${lastDay.slice(0, 4)}`
}
