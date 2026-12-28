import { describe, expect, it } from 'vitest'
import {
  addMonths,
  formatBookingDays,
  formatDuration,
  formatPeriod,
  isLocalDate,
  localDate,
  localTime,
  toInstant,
  toIsoLocal,
} from './time'

const BERLIN = 'Europe/Berlin'

describe('time zones', () => {
  it('converts local time to UTC in winter and summer', () => {
    expect(toInstant('2026-12-18', 7, BERLIN)).toBe('2026-12-18T06:00:00.000Z')
    expect(toInstant('2026-07-18', 7, BERLIN)).toBe('2026-07-18T05:00:00.000Z')
    expect(toInstant('2026-12-18', 7, 'UTC')).toBe('2026-12-18T07:00:00.000Z')
  })

  it('reads every hour back as it was written, also around clock changes', () => {
    for (const date of ['2026-03-28', '2026-03-30', '2026-10-24', '2026-10-25', '2026-10-26']) {
      for (let hour = 0; hour < 24; hour++) {
        const instant = toInstant(date, hour, BERLIN)
        expect(localDate(instant, BERLIN)).toBe(date)
        expect(localTime(instant, BERLIN)).toBe(`${String(hour).padStart(2, '0')}:00`)
      }
    }
  })

  it('moves an hour that does not exist forward', () => {
    expect(localTime(toInstant('2026-03-29', 2, BERLIN), BERLIN)).toBe('03:00')
  })

  it('writes local times with their distance from UTC', () => {
    expect(toIsoLocal('2026-12-16T06:00:00.000Z', BERLIN)).toBe('2026-12-16T07:00:00+01:00')
    expect(toIsoLocal('2026-07-16T05:00:00.000Z', BERLIN)).toBe('2026-07-16T07:00:00+02:00')
    expect(toIsoLocal('2026-12-16T06:00:00.000Z', 'UTC')).toBe('2026-12-16T06:00:00+00:00')
    expect(toIsoLocal('2026-07-16T06:00:00.000Z', 'America/St_Johns')).toBe(
      '2026-07-16T03:30:00-02:30',
    )
  })
})

describe('dates', () => {
  it('keeps the day of the month where it can', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-01-31', 2)).toBe('2026-03-31')
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
  })

  it('accepts only real dates', () => {
    expect(isLocalDate('2026-02-28')).toBe(true)
    expect(isLocalDate('2026-02-30')).toBe(false)
    expect(isLocalDate('28.02.2026')).toBe(false)
  })
})

describe('formats', () => {
  const at = (date: string, hour: number) => toInstant(date, hour, BERLIN)

  it('writes periods the way the mockups do', () => {
    expect(formatPeriod(at('2026-12-18', 7), at('2026-12-24', 18), BERLIN)).toBe(
      '18 Dec 07:00 – 24 Dec 18:00',
    )
    expect(formatBookingDays(at('2027-01-04', 7), at('2027-01-09', 17), BERLIN)).toBe('04–09 Jan')
    expect(formatBookingDays(at('2026-12-28', 7), at('2027-01-03', 11), BERLIN)).toBe(
      '28 Dec – 03 Jan',
    )
  })

  it('does not count a day that a booking only reaches at midnight', () => {
    expect(formatBookingDays(at('2026-12-18', 0), at('2026-12-19', 0), BERLIN)).toBe('18 Dec')
  })

  it('writes durations', () => {
    expect([1, 5, 24, 48, 155].map(formatDuration)).toEqual([
      '1 hour',
      '5 hours',
      '1 day',
      '2 days',
      '6d 11h',
    ])
  })
})
