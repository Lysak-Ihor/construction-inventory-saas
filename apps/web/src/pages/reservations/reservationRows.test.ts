import { describe, expect, it } from 'vitest'
import { openWorkspace } from '../../context/workspace'
import { createSeed } from '../../data/seed'
import { followUpRequest, reservationRows } from './reservationRows'

const BERLIN = 'Europe/Berlin'

function openAs(userId: string) {
  return openWorkspace({
    ...createSeed('2026-12-21T09:30:00.000Z'),
    currentUserId: userId,
    currentCompanyId: 'nordbau',
  })!
}

const rowOf = (number: string, workspace = openAs('lukas')) =>
  reservationRows(workspace, 'all').find(({ reservation }) => reservation.number === number)!

describe('reservationRows', () => {
  it('shows exact times while a reservation is open, and only days once it is over', () => {
    expect(rowOf('RES-2041')).toMatchObject({
      period: '18 Dec 07:00 – 24 Dec 18:00',
      invoice: undefined,
    })
    expect(rowOf('RES-2038')).toMatchObject({
      period: '08 Dec – 16 Dec',
      shortPeriod: '08–16 Dec',
      invoice: { number: 'INV-2026-0148' },
    })
  })

  it('bills nothing for a canceled reservation', () => {
    const canceled = reservationRows(openAs('lukas'), 'canceled')
    expect(canceled.length).toBeGreaterThan(0)
    expect(canceled.every(({ billedCents }) => billedCents === 0)).toBe(true)
  })

  it('has no invoices for a Foreman', () => {
    const rows = reservationRows(openAs('stefan'), 'returned')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every(({ invoice }) => invoice === undefined)).toBe(true)
  })
})

describe('followUpRequest', () => {
  it('continues an open reservation where it stops', () => {
    expect(followUpRequest(rowOf('RES-2041'), BERLIN)).toEqual({
      assetId: 'ex-12',
      customerId: 'nordbau-customer-nordbau-civil-division',
      jobId: 'nordbau-job-a3',
      start: '2026-12-24T18:00',
      end: '2026-12-25T18:00',
    })
  })

  it('takes over only the asset and the job of one that is over', () => {
    expect(followUpRequest(rowOf('RES-2038'), BERLIN)).toEqual({
      assetId: 'ex-12',
      customerId: 'nordbau-customer-bauer-s-hne-tiefbau',
      jobId: 'nordbau-job-darmstadt',
    })
  })

  it('leaves out what can no longer be booked', () => {
    const row = rowOf('RES-2038')
    const asset = { ...row.asset, archivedAt: '2026-12-20T00:00:00.000Z' }
    const job = { ...row.job, active: false }
    expect(followUpRequest({ ...row, asset, job }, BERLIN)).toEqual({ assetId: '' })
  })
})
