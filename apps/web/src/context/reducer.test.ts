import { beforeEach, describe, expect, it } from 'vitest'
import { createSeed } from '../data/seed'
import type { AssetInput } from '../domain/assets'
import { newAssetId } from '../domain/assets'
import { summarizeLedger } from '../domain/ledger'
import { addHours, toInstant } from '../domain/time'
import type { AppData, Instant } from '../domain/types'
import { type Action, type AppState, reducer } from './reducer'
import { openWorkspace } from './workspace'

const MONDAY = '2026-12-21T09:30:00.000Z'
const at = (date: string, hour: number) => toInstant(date, hour, 'Europe/Berlin')

let state: AppState

beforeEach(() => {
  state = { data: createSeed(MONDAY), now: MONDAY, notice: null }
})

function act(action: Action, now: Instant = MONDAY) {
  state = reducer(state, { ...action, now })
}

function signInAs(userId: string) {
  act({ type: 'session/start', userId })
}

function request(number: string) {
  return state.data.requests.find((other) => other.number === number)!
}

function reservation(number: string) {
  return state.data.reservations.find((other) => other.number === number)!
}

function asset(id: string) {
  return state.data.assets.find((other) => other.id === id)!
}

/** An asset as the edit form would send it. */
function inputOf(id: string): AssetInput {
  const { number, name, typeId, makeModel, year, serial, notes, acquisition, rates } = asset(id)
  return { number, name, typeId, makeModel, year, serial, notes, acquisition, rates }
}

const FREE_LOADER = {
  assetId: 'ld-03',
  customerId: 'nordbau-customer-bauer-s-hne-tiefbau',
  jobId: 'nordbau-job-darmstadt',
  startAt: at('2027-02-01', 7),
  endAt: at('2027-02-03', 7),
}

describe('the booking loop', () => {
  it('goes from request to invoice and income', () => {
    signInAs('marcus')
    act({ type: 'request/submit', input: FREE_LOADER })
    expect(state.notice).toMatchObject({ tone: 'success', text: 'REQ-817 submitted for approval.' })

    act({ type: 'request/approve', requestId: request('REQ-817').id })
    expect(state.notice?.text).toBe('REQ-817 approved as RES-2053.')
    expect(reservation('RES-2053')).toMatchObject({
      state: 'reserved',
      price: { hours: 48, totalCents: 580_00 },
    })

    act({ type: 'clock/tick' }, addHours(FREE_LOADER.startAt, 1))
    expect(reservation('RES-2053').state).toBe('on_site')

    act({ type: 'clock/tick' }, addHours(FREE_LOADER.endAt, 1))
    expect(reservation('RES-2053').state).toBe('returned')
    const invoice = state.data.invoices.find(
      ({ reservationId }) => reservationId === reservation('RES-2053').id,
    )!
    expect(invoice).toMatchObject({
      kind: 'external',
      customerName: 'Bauer & Söhne Tiefbau',
      totalCents: 580_00,
      issuedAt: FREE_LOADER.endAt,
    })
    expect(state.data.ledger.filter(({ invoiceId }) => invoiceId === invoice.id)).toMatchObject([
      { kind: 'income', category: 'external', amountCents: 580_00, date: '2027-02-03' },
    ])
  })

  it('issues each invoice once, however often the clock runs', () => {
    act({ type: 'clock/tick' }, at('2027-03-01', 12))
    const { data } = state
    act({ type: 'clock/tick' }, at('2027-03-01', 13))
    expect(state.data).toBe(data)
    const reservationIds = data.invoices.map(({ reservationId }) => reservationId)
    expect(new Set(reservationIds).size).toBe(reservationIds.length)
  })

  it('keeps the price when the rate changes later', () => {
    signInAs('lukas')
    const before = reservation('RES-2048').price
    const input = inputOf('ex-08')
    act({
      type: 'asset/update',
      assetId: 'ex-08',
      input: { ...input, rates: { ...input.rates, weekly: 9999_00, daily: 999_00 } },
    })
    expect(asset('ex-08').rates.daily).toBe(999_00)
    expect(reservation('RES-2048').price).toEqual(before)
  })

  it('fails a request that nobody decided in time', () => {
    act({ type: 'clock/tick' }, at('2026-12-26', 7))
    expect(request('REQ-812')).toMatchObject({ status: 'failed', decidedBy: null })
  })
})

describe('availability', () => {
  beforeEach(() => signInAs('lukas'))

  it('refuses a request that overlaps a reservation, and says when', () => {
    const count = state.data.requests.length
    act({
      type: 'request/submit',
      input: {
        ...FREE_LOADER,
        assetId: 'ex-08',
        startAt: at('2027-01-09', 16),
        endAt: at('2027-01-10', 7),
      },
    })
    expect(state.notice).toMatchObject({
      tone: 'error',
      text: 'EX-08 is already booked 04–09 Jan',
    })
    expect(state.data.requests).toHaveLength(count)
  })

  it('lets a booking start the hour another one ends', () => {
    const input = {
      ...FREE_LOADER,
      assetId: 'ex-08',
      startAt: at('2027-01-09', 17),
      endAt: at('2027-01-10', 7),
    }
    act({ type: 'request/submit', input })
    act({ type: 'request/approve', requestId: request('REQ-817').id })
    expect(request('REQ-817').status).toBe('approved')
  })

  it('approves only one of two requests for the same time', () => {
    act({ type: 'request/submit', input: FREE_LOADER })
    act({ type: 'request/submit', input: FREE_LOADER })
    act({ type: 'request/approve', requestId: request('REQ-817').id })
    act({ type: 'request/approve', requestId: request('REQ-818').id })
    expect(request('REQ-818')).toMatchObject({
      status: 'failed',
      reason: 'LD-03 is already booked 01–03 Feb',
    })
    expect(state.notice?.tone).toBe('error')
  })

  it('blocks an asset that needs maintenance until it is cleared', () => {
    const input = { ...FREE_LOADER, assetId: 'cr-04' }
    act({ type: 'request/submit', input })
    expect(state.notice?.text).toBe('CR-04 needs maintenance')
    act({ type: 'asset/clearMaintenance', assetId: 'cr-04' })
    act({ type: 'request/submit', input })
    expect(state.notice?.tone).toBe('success')
    expect(reservation('RES-2044').state).toBe('reserved')
  })

  it.each([
    ['in the past', at('2026-12-20', 7), at('2027-01-02', 7), 'The start cannot be in the past.'],
    [
      'without a full hour',
      FREE_LOADER.startAt,
      FREE_LOADER.startAt,
      'The end must be at least 1 hour after the start.',
    ],
    [
      'off the hour',
      '2027-02-01T07:30:00.000Z',
      '2027-02-02T07:00:00.000Z',
      'Start and end must be on whole hours.',
    ],
  ])('refuses a period %s', (_name, startAt, endAt, message) => {
    act({ type: 'request/submit', input: { ...FREE_LOADER, startAt, endAt } })
    expect(state.notice?.text).toBe(message)
  })

  it('cancels a reservation only before it starts, and never bills it', () => {
    act({ type: 'reservation/cancel', reservationId: reservation('RES-2041').id })
    expect(state.notice?.tone).toBe('error')
    expect(reservation('RES-2041').state).toBe('on_site')

    act({ type: 'reservation/cancel', reservationId: reservation('RES-2048').id })
    expect(reservation('RES-2048').state).toBe('canceled')
    act({ type: 'clock/tick' }, at('2027-02-01', 7))
    const billed = state.data.invoices.map(({ reservationNumber }) => reservationNumber)
    expect(billed).toContain('RES-2041')
    expect(billed).not.toContain('RES-2048')
  })
})

describe('the ledger', () => {
  const lease: AssetInput = {
    number: 'EX-15',
    name: 'Liebherr R 926 Compact Excavator',
    typeId: 'nordbau-type-excavator',
    makeModel: '',
    year: 2025,
    serial: '',
    notes: '',
    acquisition: {
      type: 'lease',
      alreadyPaidCents: 5000_00,
      monthlyPaymentCents: 2450_00,
      firstPaymentDate: '2026-12-31',
      endDate: '2027-03-31',
      buyoutCents: 38_000_00,
    },
    rates: { hourly: null, daily: 580_00, weekly: null, block28: null },
  }

  beforeEach(() => signInAs('anna'))

  it('posts monthly payments on their due dates until the lease ends', () => {
    act({ type: 'asset/create', assetId: 'ex-15', input: lease })
    const posted = () =>
      state.data.ledger
        .filter(({ assetId }) => assetId === 'ex-15')
        .map(({ date, category }) => [date, category])
    expect(posted()).toEqual([['2026-12-21', 'already_paid']])

    act({ type: 'clock/tick' }, at('2026-12-30', 23))
    expect(posted()).toHaveLength(1)

    // A gap of months is caught up, with each payment on its own date.
    act({ type: 'clock/tick' }, at('2027-06-01', 8))
    expect(posted().slice(1)).toEqual([
      ['2026-12-31', 'monthly_payment'],
      ['2027-01-31', 'monthly_payment'],
      ['2027-02-28', 'monthly_payment'],
      ['2027-03-31', 'monthly_payment'],
    ])
    expect(asset('ex-15').nextPaymentDate).toBeNull()
  })

  it('turns a bought-out lease into a purchase and stops its payments', () => {
    act({ type: 'asset/buyOut', assetId: 'ld-05', priceCents: 29_500_00 })
    expect(asset('ld-05').acquisition).toMatchObject({ type: 'purchase', priceCents: 29_500_00 })
    const count = state.data.ledger.filter(({ assetId }) => assetId === 'ld-05').length
    act({ type: 'clock/tick' }, at('2027-01-20', 8))
    expect(state.data.ledger.filter(({ assetId }) => assetId === 'ld-05')).toHaveLength(count)
  })

  it('corrects a mistake with a negative entry and never touches what is there', () => {
    const before = state.data.ledger
    const spend = () =>
      summarizeLedger(state.data.ledger.filter(({ assetId }) => assetId === 'ld-03')).spendCents
    const spendBefore = spend()
    act({
      type: 'ledger/addManual',
      assetId: 'ld-03',
      input: { kind: 'expense', category: 'other', amountCents: -20_00, comment: 'Wrong entry' },
    })
    expect(spend()).toBe(spendBefore - 20_00)
    expect(state.data.ledger.slice(0, before.length)).toEqual(before)
  })

  it('does not let an edit change costs that are already posted', () => {
    act({ type: 'asset/create', assetId: 'ex-15', input: lease })
    act({
      type: 'asset/update',
      assetId: 'ex-15',
      input: { ...lease, acquisition: { ...lease.acquisition, alreadyPaidCents: 1 } as never },
    })
    expect(state.notice?.tone).toBe('error')
    expect(asset('ex-15').acquisition).toMatchObject({ alreadyPaidCents: 5000_00 })
  })
})

describe('assets', () => {
  beforeEach(() => signInAs('lukas'))

  it('archives an asset with history, but not while it is booked', () => {
    act({ type: 'asset/retire', assetId: 'ex-12' })
    expect(state.notice?.text).toBe(
      'Cannot delete or archive while reservation RES-2041 is On Site.',
    )
    act({ type: 'asset/retire', assetId: 'ex-10' })
    expect(asset('ex-10').archivedAt).toBe(MONDAY)
    act({ type: 'request/submit', input: { ...FREE_LOADER, assetId: 'ex-10' } })
    expect(state.notice?.text).toBe('EX-10 is archived')
  })

  it('gives every new asset its own address, and never the address of the form', () => {
    expect(newAssetId(state.data, 'EX-12')).toBe('ex-12-2')
    expect(newAssetId(state.data, ' EX 15/b ')).toBe('ex-15-b')
    expect(newAssetId(state.data, 'Create')).toBe('create-2')
    expect(newAssetId(state.data, '№')).toBe('asset')
  })

  it('refuses a second asset with the same number', () => {
    const input = { ...inputOf('ex-10'), number: 'ex-10 ' }
    act({ type: 'asset/create', assetId: 'copy', input })
    expect(state.notice?.text).toBe('ex-10 is already in use.')
  })
})

describe('roles', () => {
  const actionsForOffice: Action[] = [
    { type: 'asset/flagMaintenance', assetId: 'ex-10', note: '' },
    { type: 'customer/create', input: { name: 'New', kind: 'external', contact: '' } },
    { type: 'reservation/cancel', reservationId: 'nordbau-reservation-2048' },
    { type: 'request/approve', requestId: 'nordbau-request-812' },
    { type: 'request/decline', requestId: 'nordbau-request-812', reason: '' },
  ]
  const actionsForAssets: Action[] = [
    { type: 'asset/retire', assetId: 'ex-10' },
    { type: 'assetType/add', name: 'Dumper' },
    {
      type: 'ledger/addManual',
      assetId: 'ex-10',
      input: { kind: 'expense', category: 'parts', amountCents: 1, comment: 'x' },
    },
  ]
  const actionsForAdmin: Action[] = [
    { type: 'member/invite', email: 'new@nordbau.de', role: 'pm' },
    { type: 'member/changeRole', membershipId: 'nordbau-member-stefan', role: 'pm' },
    { type: 'member/remove', membershipId: 'nordbau-member-stefan' },
    { type: 'company/update', input: { name: 'Other', timeZone: 'UTC' } },
  ]

  function allowed(userId: string, action: Action): boolean {
    const start: AppState = { data: createSeed(MONDAY), now: MONDAY, notice: null }
    const session = reducer(start, { type: 'session/start', userId, now: MONDAY })
    const result = reducer(session, { ...action, now: MONDAY })
    const refused = result.notice?.text === 'Your role does not allow this.'
    if (refused) expect(result.data).toEqual(session.data)
    return !refused
  }

  it.each([
    ['lukas', true, true, true],
    ['marcus', true, false, false],
    ['anna', true, true, false],
    ['stefan', false, false, false],
  ])('%s: office %s, assets %s, admin %s', (userId, office, assets, admin) => {
    for (const action of actionsForOffice) expect(allowed(userId, action)).toBe(office)
    for (const action of actionsForAssets) expect(allowed(userId, action)).toBe(assets)
    for (const action of actionsForAdmin) expect(allowed(userId, action)).toBe(admin)
  })

  it('lets a Foreman cancel only their own requests', () => {
    signInAs('stefan')
    act({ type: 'request/cancel', requestId: request('REQ-812').id })
    expect(request('REQ-812').status).toBe('pending')
    act({ type: 'request/cancel', requestId: request('REQ-813').id })
    expect(request('REQ-813').status).toBe('canceled')
  })

  it('shows a Foreman only their own bookings and no money', () => {
    signInAs('stefan')
    const workspace = openWorkspace(state.data)!
    expect(workspace.invoices).toEqual([])
    expect(workspace.ledger).toEqual([])
    for (const record of [...workspace.requests, ...workspace.reservations]) {
      expect(record.requestedBy).toBe('stefan')
    }
    expect(workspace.reservations.length).toBeGreaterThan(0)
    expect(workspace.jobs.every(({ active }) => active)).toBe(true)
  })
})

describe('companies', () => {
  it('keeps each company to its own data', () => {
    signInAs('lukas')
    act({ type: 'company/switch', companyId: 'rhein-main' })
    const workspace = openWorkspace(state.data)!
    expect(workspace.role).toBe('pm')
    expect(workspace.assets.map(({ number }) => number)).toEqual(['TC-01', 'TH-02', 'PU-01'])

    act({ type: 'request/approve', requestId: 'nordbau-request-812' })
    expect(state.notice?.text).toBe('This record no longer exists.')
    expect(request('REQ-812').status).toBe('pending')
  })

  it('reopens the last company at the next sign-in', () => {
    signInAs('lukas')
    act({ type: 'company/switch', companyId: 'alpen-kran' })
    act({ type: 'session/end' })
    expect(openWorkspace(state.data)).toBeNull()
    signInAs('lukas')
    expect(openWorkspace(state.data)?.company.id).toBe('alpen-kran')
  })

  it('always keeps an Admin', () => {
    signInAs('lukas')
    act({ type: 'member/remove', membershipId: 'nordbau-member-lukas' })
    expect(state.notice?.text).toBe('A company needs at least one Admin.')
    act({ type: 'member/changeRole', membershipId: 'nordbau-member-lukas', role: 'pm' })
    expect(state.notice?.text).toBe('A company needs at least one Admin.')

    act({ type: 'member/changeRole', membershipId: 'nordbau-member-anna', role: 'admin' })
    act({ type: 'member/remove', membershipId: 'nordbau-member-lukas' })
    expect(openWorkspace(state.data)?.company.id).toBe('rhein-main')
  })

  const signUp = (email: string): Action => ({
    type: 'session/signUp',
    input: { name: 'Kim Bauer', email, passwordDigest: 'x', timeZone: 'Europe/Vienna' },
  })

  it('gives a new account its own company', () => {
    act(signUp('kim@example.com'))
    const workspace = openWorkspace(state.data)!
    expect(workspace).toMatchObject({
      role: 'admin',
      company: { name: "Kim Bauer's Company", timeZone: 'Europe/Vienna' },
      assets: [],
    })
    expect(workspace.assetTypes).toHaveLength(4)
  })

  it('brings an invited person into the company that invited them', () => {
    act(signUp('K.Bauer@nordbau.de'))
    expect(openWorkspace(state.data)).toMatchObject({
      role: 'equipment_manager',
      company: { id: 'nordbau' },
    })
    expect(state.data.invites.some(({ email }) => email === 'k.bauer@nordbau.de')).toBe(false)
  })

  it('ignores an invitation that has expired', () => {
    act(signUp('t.lang@rm-hochbau.de'))
    expect(openWorkspace(state.data)?.company.name).toBe("Kim Bauer's Company")
  })
})

it('survives a round trip through storage', () => {
  signInAs('lukas')
  const restored = JSON.parse(JSON.stringify(state.data)) as AppData
  expect(restored).toEqual(state.data)
})
