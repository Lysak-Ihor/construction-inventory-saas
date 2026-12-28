import { describe, expect, it } from 'vitest'
import { localTime } from '../domain/time'
import { TIME_ZONES } from './timeZones'

const names = TIME_ZONES.map(({ value }) => value)

describe('time zones', () => {
  it('offers each zone once, under its current name', () => {
    expect(names).toContain('Europe/Kyiv')
    expect(names).not.toContain('Europe/Kiev')
    expect(new Set(names).size).toBe(names.length)
  })

  it('offers only zones the app can calculate with', () => {
    for (const name of names) {
      expect(localTime('2026-12-18T06:00:00.000Z', name)).toMatch(/^\d{2}:00$/)
    }
  })
})
