import { describe, expect, it } from 'vitest'
import { openWorkspace, type Workspace } from '../../context/workspace'
import { createSeed } from '../../data/seed'
import type { AppData } from '../../domain/types'
import {
  calendarRows,
  calendarSlots,
  draftRequest,
  freeText,
  segmentsOf,
  spanText,
} from './calendar'

const NOW = '2026-12-21T09:30:00.000Z'
const BERLIN = 'Europe/Berlin'
const WEEK = calendarSlots('week', '2026-12-21', BERLIN)

function openAs(userId: string, change: (data: AppData) => AppData = (data) => data): Workspace {
  const data = change({ ...createSeed(NOW), currentUserId: userId, currentCompanyId: 'nordbau' })
  return openWorkspace(data)!
}

const rowOf = (workspace: Workspace, assetId: string, slots = WEEK, asForeman = false) =>
  calendarRows(workspace, slots, asForeman).find(({ asset }) => asset.id === assetId)!

const barsOf = (...parameters: Parameters<typeof rowOf>) =>
  rowOf(...parameters).bars.map(({ first, last, lane, text }) => [first, last, lane, text])

describe('calendarSlots', () => {
  it('starts a week on the given date', () => {
    expect(WEEK.map(({ label }) => label).join()).toBe(
      'Mon 21,Tue 22,Wed 23,Thu 24,Fri 25,Sat 26,Sun 27',
    )
    expect(WEEK[0]).toMatchObject({
      startAt: '2026-12-20T23:00:00.000Z',
      endAt: '2026-12-21T23:00:00.000Z',
      shortLabel: 'M 21',
      name: 'Mon 21 Dec',
      requestAt: '2026-12-21T06:00:00.000Z',
    })
  })

  it('has as many hours as the day really has', () => {
    expect(calendarSlots('day', '2026-12-21', BERLIN)).toHaveLength(24)
    expect(calendarSlots('day', '2027-03-28', BERLIN)).toHaveLength(23)
    expect(calendarSlots('day', '2026-10-25', BERLIN)).toHaveLength(25)
  })
})

describe('calendarRows', () => {
  it('shows bookings, requests and free days of the mockup week', () => {
    const workspace = openAs('lukas')
    expect(barsOf(workspace, 'ex-12')).toEqual([
      [0, 3, 0, 'RES-2041 · On Site · A3 Highway Widening (Own)'],
      [5, 6, 0, 'REQ-812 · Pending · Bauer & Söhne Tiefbau'],
    ])
    expect(rowOf(workspace, 'ex-12').freeSlots.map(({ label }) => label)).toEqual(['Fri 25'])
    expect(barsOf(workspace, 'ex-08')).toEqual([
      [1, 3, 0, 'RES-2046 · Reserved · Frankfurt U5 Tunnel'],
    ])
    expect(barsOf(workspace, 'ld-03')).toEqual([])
  })

  it('leaves out archived assets and sorts by number', () => {
    const numbers = calendarRows(openAs('lukas'), WEEK, false).map(({ asset }) => asset.number)
    expect(numbers).toHaveLength(14)
    expect(numbers).not.toContain('EX-03')
    expect(numbers.slice(0, 4)).toEqual(['CP-01', 'CP-02', 'CP-05', 'CR-02'])
  })

  it('blocks an asset that needs maintenance and lists what that affects', () => {
    const { bars, block, freeSlots } = rowOf(openAs('lukas'), 'cr-04')
    expect(bars).toHaveLength(1)
    expect(bars[0]).toMatchObject({
      isBlock: true,
      first: 0,
      last: 6,
      text: 'Needs Maintenance — Booking Blocked (Hydraulic pressure sensor fault)',
    })
    expect(block?.conflicts.map(({ text }) => text)).toEqual([
      'RES-2044 (22–26 Dec)',
      'REQ-815 (23–26 Dec)',
    ])
    expect(freeSlots).toEqual([])
  })

  it('shows Foremen their own bookings in full and others only as busy', () => {
    const workspace = openAs('stefan')
    expect(barsOf(workspace, 'ex-12', WEEK, true)).toEqual([
      [0, 3, 0, 'Busy'],
      [5, 6, 0, 'Busy'],
    ])
    expect(rowOf(workspace, 'ex-12', WEEK, true).bars.map(({ to }) => to)).toEqual([null, null])
    expect(rowOf(workspace, 'cr-04', WEEK, true).block?.conflicts).toMatchObject([
      { text: 'Busy (22–26 Dec)', to: null },
    ])
    const nextWeek = calendarSlots('week', '2026-12-28', BERLIN)
    expect(barsOf(workspace, 'cp-02', nextWeek, true)).toEqual([
      [1, 3, 0, 'REQ-813 · Pending · Nordbau Tiefbau (Your Booking)'],
    ])
  })

  it('places bookings by the hour in the day view', () => {
    const day = calendarSlots('day', '2026-12-24', BERLIN)
    const [bar] = rowOf(openAs('lukas'), 'ex-12', day).bars
    expect([day[bar.first].label, day[bar.last].label]).toEqual(['00', '17'])
    expect(rowOf(openAs('lukas'), 'ex-12', day).freeSlots).toHaveLength(6)
  })

  it('puts requests for the same time below each other', () => {
    const workspace = openAs('lukas', (data) => {
      const request = data.requests.find(({ number }) => number === 'REQ-812')!
      const other = {
        ...request,
        id: 'other',
        number: 'REQ-900',
        startAt: '2026-12-25T06:00:00.000Z',
        endAt: '2026-12-26T06:00:00.000Z',
      }
      return { ...data, requests: [...data.requests, other] }
    })
    expect(barsOf(workspace, 'ex-12').map(([first, last, lane]) => [first, last, lane])).toEqual([
      [0, 3, 0],
      [4, 5, 0],
      [5, 6, 1],
    ])
    expect(
      segmentsOf(rowOf(workspace, 'ex-12').bars, 7).map(({ first, last, bars }) => [
        first,
        last,
        bars.length,
      ]),
    ).toEqual([
      [0, 3, 1],
      [4, 6, 2],
    ])
  })
})

describe('the texts on phones', () => {
  const day = calendarSlots('day', '2026-12-21', BERLIN)

  it('names the days or hours of a bar', () => {
    expect(spanText('week', { first: 0, last: 3 }, WEEK)).toBe('Mon–Thu')
    expect(spanText('week', { first: 4, last: 4 }, WEEK)).toBe('Fri')
    expect(spanText('day', { first: 7, last: 17 }, day)).toBe('07:00–18:00')
    expect(spanText('day', { first: 20, last: 23 }, day)).toBe('20:00–24:00')
    expect(spanText('day', { first: 0, last: 23 }, day)).toBe('All day')
  })

  it('says how much is free', () => {
    expect(freeText('week', [WEEK[4]])).toBe('1 day free (Fri)')
    expect(freeText('week', WEEK.slice(3))).toBe('4 days free')
    expect(freeText('day', [day[18]])).toBe('1 hour free (18:00)')
    expect(freeText('week', [])).toBe('Fully booked')
  })
})

describe('segmentsOf', () => {
  it('keeps every free slot apart', () => {
    const segments = segmentsOf(rowOf(openAs('lukas'), 'ex-08').bars, 7)
    expect(segments.map(({ first, last }) => [first, last])).toEqual([
      [0, 0],
      [1, 3],
      [4, 4],
      [5, 5],
      [6, 6],
    ])
  })
})

describe('draftRequest', () => {
  const { allReservations, assets } = openAs('lukas')
  const context = { reservations: allReservations, timeZone: BERLIN, now: NOW }
  const draft = (assetId: string, slot: number) =>
    draftRequest(assets.find(({ id }) => id === assetId)!, WEEK[slot], context)

  it('asks for one day from 07:00', () => {
    expect(draft('ex-12', 4)).toEqual({
      assetId: 'ex-12',
      start: '2026-12-25T07:00',
      end: '2026-12-26T07:00',
    })
  })

  it('starts today with the next whole hour and stops at the next booking', () => {
    expect(draft('ex-08', 0)).toEqual({
      assetId: 'ex-08',
      start: '2026-12-21T11:00',
      end: '2026-12-22T07:00',
    })
  })

  it('offers nothing for a time that has passed', () => {
    const [yesterday] = calendarSlots('week', '2026-12-20', BERLIN)
    expect(draftRequest(assets[0], yesterday, context)).toBeNull()
  })
})
