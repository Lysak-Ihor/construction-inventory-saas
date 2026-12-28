import { describe, expect, it } from 'vitest'
import { formatEur, formatEurCompact, formatEurRate, parseMoney, withSign } from './money'

describe('parseMoney', () => {
  it.each([
    ['2,450.00', 2450_00],
    ['2.450,00', 2450_00],
    ['2450', 2450_00],
    ['2,450', 2450_00],
    ['85.5', 85_50],
    ['0,05', 5],
    ['-250.00', -250_00],
    ['€ 1,234,567.89', 1_234_567_89],
  ])('reads %s', (text, cents) => {
    expect(parseMoney(text)).toBe(cents)
  })

  it.each(['', 'abc', '12,34,56.00', '1.2.3', '--5', '5-', '1,2345'])('refuses "%s"', (text) => {
    expect(parseMoney(text)).toBeNull()
  })
})

describe('formats', () => {
  it('writes amounts in the style of the mockups', () => {
    expect(formatEur(18_420_00)).toBe('€18,420.00')
    expect(withSign(18_420_00)).toBe('+€18,420.00')
    expect(withSign(-4_120_00)).toBe('-€4,120.00')
    expect(withSign(0)).toBe('€0.00')
    expect(formatEurCompact(112_000_00)).toBe('€112k')
    expect(formatEurCompact(72_900_00)).toBe('€72.9k')
    expect(formatEurCompact(184_920_00)).toBe('€185k')
    expect(formatEurCompact(-1_250_000_00)).toBe('-€1.25M')
    expect(formatEurCompact(640_00)).toBe('€640')
    expect(formatEurRate(580_00)).toBe('€580')
    expect(formatEurRate(82_50)).toBe('€82.50')
  })
})
