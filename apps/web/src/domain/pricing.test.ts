import { describe, expect, it } from 'vitest'
import { greedyStep, priceBooking, type UnitStep } from './pricing'
import { hoursBetween, toInstant } from './time'
import type { Rates } from './types'

const DAY = 24
const RATES: Rates = { hourly: 50_00, daily: 300_00, weekly: 1500_00, block28: 4800_00 }

describe('priceBooking', () => {
  it.each([
    ['5 hours', 5, 250],
    ['8 hours, capped at one day', 8, 300],
    ['6 days, capped at one week', 6 * DAY, 1500],
    ['10 days 3 hours', 10 * DAY + 3, 2550],
    ['26 days, capped at one 28-day block', 26 * DAY, 4800],
  ])('matches the SRS example: %s', (_name, hours, euros) => {
    expect(priceBooking(hours, RATES).totalCents).toBe(euros * 100)
  })

  it('rounds up to the smallest rate that is set', () => {
    const dailyOnly: Rates = { hourly: null, daily: 300_00, weekly: null, block28: null }
    expect(priceBooking(30, dailyOnly).lines).toEqual([
      { unit: 'daily', quantity: 2, rateCents: 300_00, totalCents: 600_00 },
    ])
  })

  it('records the lines it charged', () => {
    const rates: Rates = { hourly: 85_00, daily: 580_00, weekly: 2950_00, block28: 9600_00 }
    const { lines, totalCents } = priceBooking(196, rates)
    expect(lines.map(({ unit, quantity }) => [unit, quantity])).toEqual([
      ['weekly', 1],
      ['daily', 1],
      ['hourly', 4],
    ])
    expect(totalCents).toBe(3870_00)
  })

  it.each([
    [1, 50],
    [DAY, 300],
    [7 * DAY, 1500],
    [28 * DAY, 4800],
  ])('charges exactly one unit at a boundary of %i hours', (hours, euros) => {
    const { lines, totalCents } = priceBooking(hours, RATES)
    expect(lines).toHaveLength(1)
    expect(totalCents).toBe(euros * 100)
  })

  it('skips rates that are not set', () => {
    const rates: Rates = { hourly: 50_00, daily: null, weekly: 1500_00, block28: null }
    expect(priceBooking(8 * DAY, rates).totalCents).toBe(1500_00 + 24 * 50_00)
  })

  it('never costs more for a shorter booking', () => {
    let previous = 0
    for (let hours = 1; hours <= 60 * DAY; hours++) {
      const { totalCents } = priceBooking(hours, RATES)
      expect(totalCents).toBeGreaterThanOrEqual(previous)
      previous = totalCents
    }
  })

  it('does not change with daylight saving', () => {
    // Clocks go forward in Berlin on 29 March 2026, so this local day has 23 hours.
    const startAt = toInstant('2026-03-28', 12, 'Europe/Berlin')
    const endAt = toInstant('2026-03-29', 12, 'Europe/Berlin')
    expect(hoursBetween(startAt, endAt)).toBe(23)
    expect(priceBooking(23, RATES).totalCents).toBe(300_00)
  })

  it('lets the largest unit be priced another way', () => {
    const halfPrice: UnitStep = (...args) => {
      const quote = greedyStep(...args)
      return { ...quote, totalCents: quote.totalCents / 2 }
    }
    expect(priceBooking(28 * DAY, RATES, halfPrice).totalCents).toBe(2400_00)
  })
})
