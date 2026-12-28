import type { PriceLine, PriceQuote, Rates, RateUnit } from './types'

const UNIT_HOURS: Record<RateUnit, number> = {
  hourly: 1,
  daily: 24,
  weekly: 168,
  block28: 672,
}

/** Smallest first. */
export const RATE_UNITS: RateUnit[] = ['hourly', 'daily', 'weekly', 'block28']

interface Tier {
  unit: RateUnit
  hours: number
  rateCents: number
}

/**
 * Prices the hours that reach one unit. `priceRest` prices what is left over with the
 * smaller units, and is null for the smallest unit.
 */
export type UnitStep = (
  hours: number,
  tier: Tier,
  priceRest: ((hours: number) => PriceQuote) | null,
) => PriceQuote

/**
 * Whole units first, then the rest by smaller units, unless one more whole unit is cheaper.
 * The smallest unit always rounds up.
 */
export const greedyStep: UnitStep = (hours, tier, priceRest) => {
  const roundedUp = quote(hours, [line(tier, Math.ceil(hours / tier.hours))])
  if (!priceRest || hours % tier.hours === 0) return roundedUp

  const whole = Math.floor(hours / tier.hours)
  const split = quote(hours, [
    ...(whole > 0 ? [line(tier, whole)] : []),
    ...priceRest(hours % tier.hours).lines,
  ])
  return roundedUp.totalCents < split.totalCents ? roundedUp : split
}

/**
 * The price of a booking (SRS appendix A). The step for the largest unit is a parameter so a
 * monthly rate can replace 28-day blocks later without touching the rest.
 */
export function priceBooking(
  hours: number,
  rates: Rates,
  largestUnitStep: UnitStep = greedyStep,
): PriceQuote {
  const tiers = RATE_UNITS.flatMap((unit): Tier[] => {
    const rateCents = rates[unit]
    return rateCents === null ? [] : [{ unit, hours: UNIT_HOURS[unit], rateCents }]
  })
  if (tiers.length === 0) throw new Error('A booking cannot be priced without a rate')

  const priceAt = (level: number, rest: number): PriceQuote => {
    if (rest === 0) return quote(0, [])
    const step = level === tiers.length - 1 ? largestUnitStep : greedyStep
    return step(rest, tiers[level], level === 0 ? null : (left) => priceAt(level - 1, left))
  }
  return priceAt(tiers.length - 1, hours)
}

function line(tier: Tier, quantity: number): PriceLine {
  return {
    unit: tier.unit,
    quantity,
    rateCents: tier.rateCents,
    totalCents: tier.rateCents * quantity,
  }
}

function quote(hours: number, lines: PriceLine[]): PriceQuote {
  return { hours, lines, totalCents: lines.reduce((sum, { totalCents }) => sum + totalCents, 0) }
}
