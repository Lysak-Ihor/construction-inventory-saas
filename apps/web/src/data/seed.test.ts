import { describe, expect, it } from 'vitest'
import { assetStatus, holdsAsset, overlaps } from '../domain/availability'
import { summarizeLedger } from '../domain/ledger'
import { formatEur, withSign } from '../domain/money'
import type { AppData } from '../domain/types'
import { digestPassword, passwordProblem } from './password'
import { createSeed, DEMO_PASSWORD, isCurrentData } from './seed'

/** The mockups' "today", and visits on other days, across a new year and a clock change. */
const VISITS = [
  '2026-12-21T09:30:00.000Z',
  '2026-12-27T22:59:00.000Z',
  '2027-01-01T00:10:00.000Z',
  '2027-03-28T01:00:00.000Z',
  '2027-10-31T12:00:00.000Z',
]

const nordbau = <T extends { companyId: string }>(list: T[]) =>
  list.filter(({ companyId }) => companyId === 'nordbau')

describe.each(VISITS)('a first visit at %s', (now) => {
  const data = createSeed(now)

  it('shows the fleet of the mockups', () => {
    const statuses = nordbau(data.assets).map((asset) => assetStatus(asset, data.reservations))
    const count = (status: string) => statuses.filter((other) => other === status).length
    expect([
      count('available'),
      count('on_site'),
      count('needs_maintenance'),
      count('archived'),
    ]).toEqual([10, 3, 1, 1])
    expect(nordbau(data.requests).filter(({ status }) => status === 'pending')).toHaveLength(4)
  })

  it('never books an asset twice', () => {
    const live = data.reservations.filter(({ state }) => state !== 'canceled')
    for (const a of live) {
      for (const b of live) {
        if (a !== b && a.assetId === b.assetId) {
          expect(overlaps(a, b), `${a.number} and ${b.number}`).toBe(false)
        }
      }
    }
  })

  it('has one invoice per returned reservation, numbered without gaps', () => {
    for (const company of data.companies) {
      const invoices = data.invoices.filter(({ companyId }) => companyId === company.id)
      const returned = data.reservations.filter(
        ({ companyId, state }) => companyId === company.id && state === 'returned',
      )
      expect(invoices.map(({ reservationId }) => reservationId).sort()).toEqual(
        returned.map(({ id }) => id).sort(),
      )
      const numbers = invoices.map(({ number }) => Number(number.slice(-4)))
      expect(numbers).toEqual(numbers.map((_, index) => numbers[0] + index))
      expect(company.nextInvoiceNumber).toBe(numbers.at(-1)! + 1)
    }
  })

  it('links every record to one that exists', () => {
    expect(brokenLinks(data)).toEqual([])
  })
})

describe('on the day the mockups show', () => {
  const data = createSeed(VISITS[0])
  const invoice = (number: string) => {
    const found = data.invoices.find((other) => other.number === number)!
    return [
      found.reservationNumber,
      found.assetNumber,
      found.customerName,
      found.jobName,
      found.issuedAt.slice(0, 10),
      formatEur(found.totalCents),
    ]
  }

  it('gives invoices the numbers and facts of the mockups', () => {
    expect(invoice('INV-2026-0148')).toEqual([
      'RES-2038',
      'EX-12',
      'Bauer & Söhne Tiefbau',
      'Darmstadt Logistics Park',
      '2026-12-16',
      '€3,530.00',
    ])
    expect(invoice('INV-2026-0147').slice(1)).toEqual([
      'LD-03',
      'Nordbau Civil Division',
      'A3 Highway Widening',
      '2026-12-12',
      '€1,450.00',
    ])
    const ex12 = data.invoices.filter(({ assetId }) => assetId === 'ex-12')
    expect(ex12.map(({ number }) => number.slice(-4))).toEqual([
      '0094',
      '0102',
      '0115',
      '0124',
      '0132',
      '0141',
      '0148',
    ])
  })

  it('prices open bookings by the rate rules', () => {
    const price = (number: string) =>
      formatEur(data.reservations.find((other) => other.number === number)!.price.totalCents)
    expect(price('RES-2048')).toBe('€2,300.00')
    expect(price('RES-2041')).toBe('€2,950.00')
  })

  it('counts only what each asset really cost and earned', () => {
    const { spendCents, earnCents, netCents } = summarizeLedger(
      data.ledger.filter(({ assetId }) => assetId === 'ex-12'),
    )
    expect(formatEur(spendCents)).toBe('€151,920.00')
    expect(formatEur(earnCents)).toBe('€35,880.00')
    expect(netCents).toBe(earnCents - spendCents)
  })

  it.each([
    ['ex-08', '+€11,240.00'],
    ['cr-04', '-€4,120.00'],
    ['ld-03', '+€6,890.00'],
  ])('gives %s the Net of the mockups', (id, net) => {
    const { netCents } = summarizeLedger(data.ledger.filter(({ assetId }) => assetId === id))
    expect(withSign(netCents)).toBe(net)
  })
})

describe('the demo password', () => {
  it('signs in every demo user and follows the sign-up rules', async () => {
    const digest = await digestPassword(DEMO_PASSWORD)
    const { users } = createSeed(VISITS[0])
    expect(new Set(users.map(({ passwordDigest }) => passwordDigest))).toEqual(new Set([digest]))
    expect(passwordProblem(DEMO_PASSWORD)).toBeNull()
    expect(passwordProblem('nordbau-2026')).not.toBeNull()
  })
})

describe('isCurrentData', () => {
  it('accepts saved data and refuses anything else', () => {
    const saved: unknown = JSON.parse(JSON.stringify(createSeed(VISITS[0])))
    expect(isCurrentData(saved)).toBe(true)
    for (const other of [null, undefined, 'text', {}, { version: 0 }]) {
      expect(isCurrentData(other)).toBe(false)
    }
  })
})

function brokenLinks(data: AppData): string[] {
  const ids = (list: { id: string }[]) => new Set(list.map(({ id }) => id))
  const known = {
    assetId: ids(data.assets),
    customerId: ids(data.customers),
    jobId: ids(data.jobs),
    requestId: ids(data.requests),
    reservationId: ids(data.reservations),
    invoiceId: ids(data.invoices),
    typeId: ids(data.assetTypes),
    userId: ids(data.users),
    requestedBy: ids(data.users),
    companyId: ids(data.companies),
  }
  const records = [
    ...data.memberships,
    ...data.assetTypes,
    ...data.assets,
    ...data.ledger,
    ...data.customers,
    ...data.jobs,
    ...data.requests,
    ...data.reservations,
    ...data.invoices,
  ]
  const broken = records.flatMap((record) =>
    Object.entries(known).flatMap(([key, set]) => {
      const value = (record as unknown as Record<string, unknown>)[key]
      return value === undefined || value === null || set.has(value as string)
        ? []
        : [`${record.id}.${key} = ${String(value)}`]
    }),
  )
  const duplicated = records.length - ids(records).size
  if (duplicated > 0) broken.push(`${duplicated} repeated ids`)
  const lateHolds = data.reservations.filter(
    (reservation) => holdsAsset(reservation) && reservation.price.totalCents <= 0,
  )
  return [...broken, ...lateHolds.map(({ number }) => `${number} has no price`)]
}
