import { addEntry } from '../domain/assets'
import { advance } from '../domain/clock'
import { nextDueDate, openingEntries } from '../domain/ledger'
import { priceBooking } from '../domain/pricing'
import { addDays, addHours, daysBetween, hoursBetween, localDate, toInstant } from '../domain/time'
import type { Acquisition, AppData, Cents, Instant, LocalDate, Rates } from '../domain/types'
import {
  REQUEST_NUMBER_OFFSET,
  SEED_COMPANIES,
  SEED_USERS,
  type SeedAsset,
  type SeedCompany,
} from './seedCompanies'

/** Change this when the shape of the stored data changes. */
const DATA_VERSION = 1

/** The day the mockups show. */
const MOCKUP_TODAY = '2026-12-21'

export const DEMO_EMAIL = SEED_USERS[0].email
/** Every demo account has this password. */
export const DEMO_PASSWORD = 'Nordbau-2026'
const DEMO_PASSWORD_DIGEST = '46c74b1689d137b15d0e547386ae2206b1e6101307edf556bed14d6fa8be4b9c'

export function isCurrentData(stored: unknown): stored is AppData {
  return typeof stored === 'object' && (stored as AppData | null)?.version === DATA_VERSION
}

/**
 * The data a first visit starts with. All dates move by whole days so that the mockups' "today"
 * is the day of the visit: requests stay open, and the machines on site stay on site.
 */
export function createSeed(now: Instant): AppData {
  const empty: AppData = {
    version: DATA_VERSION,
    currentUserId: null,
    currentCompanyId: null,
    nextId: 1001,
    users: SEED_USERS.map(({ opens, ...user }) => ({
      ...user,
      passwordDigest: DEMO_PASSWORD_DIGEST,
      lastCompanyId: opens,
    })),
    companies: [],
    memberships: [],
    invites: [],
    assetTypes: [],
    assets: [],
    ledger: [],
    customers: [],
    jobs: [],
    requests: [],
    reservations: [],
    invoices: [],
  }
  const data = SEED_COMPANIES.reduce((all, company) => addCompany(all, company, now), empty)
  // Starts, ends, invoices, income and payments up to now all come from the app's own rules.
  return advance(data, now)
}

function addCompany(data: AppData, company: SeedCompany, now: Instant): AppData {
  const { id: companyId, timeZone } = company
  const shift = daysBetween(MOCKUP_TODAY, localDate(now, timeZone))
  const day = (date: LocalDate) => addDays(date, shift)
  /** "2026-12-18 07:00" in the company's time zone. */
  const at = (text: string) =>
    toInstant(day(text.slice(0, 10)), Number(text.slice(11, 13) || 9), timeZone)

  const typeId = (name: string) => `${companyId}-type-${slug(name)}`
  const jobId = (key: string) => `${companyId}-job-${key}`
  const customerOf = (key: string) =>
    `${companyId}-customer-${slug(
      company.customers.find(({ jobs }) => jobs.some((job) => job.key === key))!.name,
    )}`

  const assets = company.assets.map((asset) => {
    const acquisition = shiftAcquisition(asset, day)
    return {
      id: slug(asset.number),
      companyId,
      number: asset.number,
      name: asset.name,
      typeId: typeId(asset.type),
      makeModel: asset.makeModel,
      year: asset.year,
      serial: asset.serial,
      homeYard: asset.homeYard,
      notes: asset.notes ?? '',
      acquisition,
      nextPaymentDate: asset.addedOn ? nextDueDate(acquisition, day(asset.addedOn)) : null,
      rates: toRates(asset.rates),
      maintenance: asset.maintenance
        ? [{ startAt: at(asset.maintenance.since), endAt: null, note: asset.maintenance.note }]
        : [],
      archivedAt: asset.archivedOn ? at(asset.archivedOn) : null,
    }
  })

  const bookings = company.bookings.map((booking) => {
    const startAt = at(booking.start)
    const endAt = at(booking.end)
    // Decided four days before the start, or the day before yesterday for later starts.
    const decidedAt = [addHours(startAt, -4 * 24), at('2026-12-19 15:00')].sort()[0]
    const shared = {
      companyId,
      assetId: slug(booking.asset),
      customerId: customerOf(booking.job),
      jobId: jobId(booking.job),
      requestedBy: booking.by,
      startAt,
      endAt,
    }
    const requestNumber = booking.number - REQUEST_NUMBER_OFFSET
    const requestId = `${companyId}-request-${requestNumber}`
    const { rates } = assets.find(({ id }) => id === shared.assetId)!
    return {
      request: {
        ...shared,
        id: requestId,
        number: `REQ-${requestNumber}`,
        status: 'approved' as const,
        reason: '',
        createdAt: addHours(decidedAt, -26),
        decidedBy: company.members[0].user,
        decidedAt,
      },
      reservation: {
        ...shared,
        id: `${companyId}-reservation-${booking.number}`,
        number: `RES-${booking.number}`,
        requestId,
        state: booking.canceled ? ('canceled' as const) : ('reserved' as const),
        price: priceBooking(hoursBetween(startAt, endAt), rates),
      },
    }
  })

  const requests = company.requests.map((request) => {
    const createdAt = at(request.createdOn)
    const decided = request.status !== 'pending'
    return {
      id: `${companyId}-request-${request.number}`,
      companyId,
      number: `REQ-${request.number}`,
      assetId: slug(request.asset),
      customerId: customerOf(request.job),
      jobId: jobId(request.job),
      requestedBy: request.by,
      startAt: at(request.start),
      endAt: at(request.end),
      status: request.status,
      reason: request.reason ?? '',
      createdAt,
      decidedBy: !decided
        ? null
        : request.status === 'canceled'
          ? request.by
          : company.members[0].user,
      decidedAt: decided ? addHours(createdAt, 5) : null,
    }
  })

  const lastNumber = (numbers: number[]) => Math.max(0, ...numbers)
  let next: AppData = {
    ...data,
    companies: [
      ...data.companies,
      {
        id: companyId,
        name: company.name,
        timeZone,
        nextRequestNumber: lastNumber(company.requests.map(({ number }) => number)) + 1,
        nextReservationNumber: lastNumber(company.bookings.map(({ number }) => number)) + 1,
        nextInvoiceNumber: company.firstInvoiceNumber,
      },
    ],
    memberships: [
      ...data.memberships,
      ...company.members.map(({ user, role }) => ({
        id: `${companyId}-member-${user}`,
        companyId,
        userId: user,
        role,
      })),
    ],
    invites: [
      ...data.invites,
      ...company.invites.map(({ daysLeft, ...invite }) => ({
        ...invite,
        companyId,
        expiresAt: addHours(now, daysLeft * 24),
      })),
    ],
    assetTypes: [
      ...data.assetTypes,
      ...company.assetTypes.map((name) => ({ id: typeId(name), companyId, name, active: true })),
    ],
    assets: [...data.assets, ...assets],
    customers: [
      ...data.customers,
      ...company.customers.map(({ name, kind, contact }) => ({
        id: `${companyId}-customer-${slug(name)}`,
        companyId,
        name,
        kind,
        contact,
        active: true,
      })),
    ],
    jobs: [
      ...data.jobs,
      ...company.customers.flatMap(({ jobs }) =>
        jobs.map(({ key, name, active = true }) => ({
          id: jobId(key),
          companyId,
          customerId: customerOf(key),
          name,
          active,
        })),
      ),
    ],
    requests: [...data.requests, ...bookings.map(({ request }) => request), ...requests],
    reservations: [...data.reservations, ...bookings.map(({ reservation }) => reservation)],
  }

  const { user: firstAdmin } = company.members[0]
  for (const [index, asset] of assets.entries()) {
    const addedOn = company.assets[index].addedOn ?? MOCKUP_TODAY
    for (const entry of openingEntries(asset.acquisition, day(addedOn))) {
      next = addEntry(next, {
        ...entry,
        companyId,
        assetId: asset.id,
        source: 'acquisition',
        invoiceId: null,
        createdBy: firstAdmin,
      })
    }
  }
  for (const [date, asset, category, euros, comment] of company.entries) {
    const isIncome = category === 'internal' || category === 'external'
    next = addEntry(next, {
      ...(isIncome ? { kind: 'income', category } : { kind: 'expense', category }),
      companyId,
      assetId: slug(asset),
      date: day(date),
      amountCents: cents(euros),
      comment,
      source: 'manual',
      invoiceId: null,
      createdBy: firstAdmin,
    })
  }
  return next
}

function shiftAcquisition(
  { acquisition }: SeedAsset,
  day: (date: LocalDate) => LocalDate,
): Acquisition {
  switch (acquisition.type) {
    case 'purchase':
      return {
        type: 'purchase',
        priceCents: cents(acquisition.price),
        date: day(acquisition.date),
      }
    case 'financed':
      return {
        type: 'financed',
        downPaymentCents: cents(acquisition.downPayment),
        alreadyPaidCents: cents(acquisition.alreadyPaid),
        monthlyPaymentCents: cents(acquisition.monthly),
        firstPaymentDate: day(acquisition.firstPayment),
        lastPaymentDate: day(acquisition.lastPayment),
      }
    case 'lease':
      return {
        type: 'lease',
        alreadyPaidCents: cents(acquisition.alreadyPaid),
        monthlyPaymentCents: cents(acquisition.monthly),
        firstPaymentDate: day(acquisition.firstPayment),
        endDate: day(acquisition.end),
        buyoutCents: cents(acquisition.buyout),
      }
  }
}

function toRates([hourly, daily, weekly, block28]: SeedAsset['rates']): Rates {
  const rate = (euros: number | null) => (euros === null ? null : cents(euros))
  return { hourly: rate(hourly), daily: rate(daily), weekly: rate(weekly), block28: rate(block28) }
}

function cents(euros: number): Cents {
  return Math.round(euros * 100)
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
