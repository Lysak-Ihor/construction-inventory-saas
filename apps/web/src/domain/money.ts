import type { Cents } from './types'

const twoDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
})

const noDecimals = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

const threeDigits = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumSignificantDigits: 3,
})

/** €18,420.00 */
export function formatEur(cents: Cents): string {
  return twoDecimals.format(cents / 100)
}

/** €24,380, rounded to whole euros, for summaries. */
export function formatEurWhole(cents: Cents): string {
  return noDecimals.format(cents / 100)
}

/** €580 or €82.50: a rate, without empty cents. */
export function formatEurRate(cents: Cents): string {
  const whole = cents % 100 === 0
  return whole ? noDecimals.format(cents / 100) : twoDecimals.format(cents / 100)
}

/** €72.9k or €185k, for the smallest summaries. */
export function formatEurCompact(cents: Cents): string {
  const euros = cents / 100
  const size = Math.abs(euros)
  if (size >= 1_000_000) return `${threeDigits.format(euros / 1_000_000)}M`
  if (size >= 1_000) return `${threeDigits.format(euros / 1_000)}k`
  return noDecimals.format(euros)
}

/** Adds a plus sign to gains: +€18,420.00, -€4,120.00, €0.00. */
export function withSign(cents: Cents, format: (cents: Cents) => string = formatEur): string {
  return cents > 0 ? `+${format(cents)}` : format(cents)
}

/** 2,450.00, for filling an input. */
export function toMoneyInput(cents: Cents | null): string {
  if (cents === null) return ''
  return (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/**
 * Reads what people type: "2,450.00", "2.450,00", "2450", "-250.5", "€ 85".
 * Returns null when it is not an amount.
 */
export function parseMoney(text: string): Cents | null {
  const compact = text.replace(/[€\s]/g, '')
  if (!/^[+-]?[\d.,]*\d$/.test(compact)) return null

  const negative = compact.startsWith('-')
  const digits = compact.replace(/^[+-]/, '')
  // One or two digits after the last separator are cents; three are a thousands group.
  const cents = /[.,](\d{1,2})$/.exec(digits)
  const whole = cents ? digits.slice(0, cents.index) : digits
  if (whole !== '' && !/^\d+$|^\d{1,3}([.,]\d{3})+$/.test(whole)) return null

  const euros = Number(whole.replace(/[.,]/g, '') || '0')
  const total = euros * 100 + Number((cents?.[1] ?? '0').padEnd(2, '0'))
  if (!Number.isSafeInteger(total)) return null
  return negative && total !== 0 ? -total : total
}
