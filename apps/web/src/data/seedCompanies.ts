import type { CustomerKind, Role } from '../domain/types'

/*
 * The demo content, as plain facts. Dates are written for the day the mockups show, Monday
 * 21 December 2026; seed.ts moves them so that this day is always the day of the first visit.
 * Amounts are in euros. Invoices, income and monthly payments are not listed here: seed.ts
 * lets the app's own rules create them.
 */

export interface SeedAsset {
  number: string
  name: string
  type: string
  makeModel: string
  year: number
  serial: string
  homeYard: string
  notes?: string
  /** Hourly, daily, weekly, 28-day. */
  rates: [number | null, number | null, number | null, number | null]
  acquisition:
    | { type: 'purchase'; price: number; date: string }
    | {
        type: 'financed'
        downPayment: number
        alreadyPaid: number
        monthly: number
        firstPayment: string
        lastPayment: string
      }
    | {
        type: 'lease'
        alreadyPaid: number
        monthly: number
        firstPayment: string
        end: string
        buyout: number
      }
  /** When a financed or leased asset was added to the app. Payments are posted from then on. */
  addedOn?: string
  maintenance?: { since: string; note: string }
  archivedOn?: string
}

export interface SeedCustomer {
  name: string
  kind: CustomerKind
  contact: string
  jobs: { key: string; name: string; active?: false }[]
}

/** An approved request and the reservation it became. Times are local, e.g. "2026-12-18 07:00". */
export interface SeedBooking {
  number: number
  asset: string
  job: string
  by: string
  start: string
  end: string
  canceled?: true
}

export interface SeedRequest {
  number: number
  asset: string
  job: string
  by: string
  start: string
  end: string
  status: 'pending' | 'declined' | 'canceled' | 'failed'
  reason?: string
  createdOn: string
}

/** Date, asset, category, amount in euros, comment. Internal and external are income. */
export type SeedEntry = [
  date: string,
  asset: string,
  category: 'parts' | 'maintenance' | 'labor' | 'other' | CustomerKind,
  euros: number,
  comment: string,
]

export interface SeedCompany {
  id: string
  name: string
  timeZone: string
  firstInvoiceNumber: number
  members: { user: string; role: Role }[]
  invites: { id: string; email: string; role: Role; daysLeft: number }[]
  assetTypes: string[]
  assets: SeedAsset[]
  customers: SeedCustomer[]
  bookings: SeedBooking[]
  requests: SeedRequest[]
  entries: SeedEntry[]
}

/** The first request number of a company's bookings follows from its reservation number. */
export const REQUEST_NUMBER_OFFSET = 1243

export const SEED_USERS = [
  { id: 'lukas', name: 'Lukas Weber', email: 'lukas.weber@nordbau.de', opens: 'nordbau' },
  { id: 'marcus', name: 'Marcus Hoffmann', email: 'm.hoffmann@nordbau.de', opens: 'nordbau' },
  { id: 'anna', name: 'Anna Schulz', email: 'a.schulz@nordbau.de', opens: 'nordbau' },
  { id: 'stefan', name: 'Stefan Krüger', email: 's.krueger@nordbau.de', opens: 'nordbau' },
  { id: 'julia', name: 'Julia Neumann', email: 'j.neumann@rm-hochbau.de', opens: 'rhein-main' },
  { id: 'matthias', name: 'Matthias Gruber', email: 'm.gruber@alpenkran.at', opens: 'alpen-kran' },
]

/** End date, days, asset, job, requested by. All run from 07:00 to 07:00. */
const NORDBAU_PAST: [string, number, string, string, string][] = [
  ['2026-09-03', 12, 'EX-12', 'wiesbaden-depot', 'lukas'],
  ['2026-09-05', 4, 'EX-08', 'hanau', 'marcus'],
  ['2026-09-08', 5, 'CP-01', 'a661', 'stefan'],
  ['2026-09-10', 7, 'LD-07', 'darmstadt', 'marcus'],
  ['2026-09-12', 10, 'CR-02', 'mainz-port', 'anna'],
  ['2026-09-16', 12, 'EX-14', 'wiesbaden-depot', 'lukas'],
  ['2026-09-18', 6, 'LD-05', 'a3', 'stefan'],
  ['2026-09-22', 3, 'CP-02', 'offenbach', 'anna'],
  ['2026-09-24', 9, 'EX-12', 'hanau', 'marcus'],
  ['2026-09-25', 8, 'EX-08', 'darmstadt', 'marcus'],
  ['2026-09-26', 5, 'LD-09', 'a661', 'lukas'],
  ['2026-09-28', 6, 'CR-04', 'u5', 'anna'],
  ['2026-09-30', 4, 'CP-05', 'wiesbaden-ring', 'marcus'],
  ['2026-10-02', 14, 'LD-07', 'a3', 'stefan'],
  ['2026-10-05', 7, 'EX-10', 'mainz-port', 'marcus'],
  ['2026-10-07', 5, 'CR-07', 'hanau', 'anna'],
  ['2026-10-08', 10, 'EX-14', 'a3', 'lukas'],
  ['2026-10-10', 6, 'LD-03', 'offenbach', 'stefan'],
  ['2026-10-12', 9, 'CP-01', 'darmstadt', 'marcus'],
  ['2026-10-14', 11, 'EX-08', 'u5', 'lukas'],
  ['2026-10-16', 12, 'CR-02', 'mainz-bridge', 'anna'],
  ['2026-10-18', 21, 'EX-12', 'a661', 'lukas'],
  ['2026-10-20', 8, 'LD-09', 'mainz-port', 'marcus'],
  ['2026-10-22', 5, 'EX-10', 'wiesbaden-depot', 'stefan'],
  ['2026-10-24', 9, 'CR-04', 'u5', 'anna'],
  ['2026-10-26', 10, 'LD-05', 'hanau', 'marcus'],
  ['2026-10-28', 6, 'CP-02', 'a3', 'stefan'],
  ['2026-10-30', 14, 'EX-14', 'darmstadt', 'marcus'],
  ['2026-11-02', 12, 'LD-07', 'a661', 'lukas'],
  ['2026-11-04', 6, 'CR-07', 'mainz-bridge', 'anna'],
  ['2026-11-05', 7, 'EX-12', 'offenbach', 'lukas'],
  ['2026-11-06', 9, 'EX-08', 'wiesbaden-ring', 'marcus'],
  ['2026-11-08', 4, 'CP-01', 'offenbach', 'stefan'],
  ['2026-11-10', 7, 'CR-02', 'mainz-port', 'anna'],
  ['2026-11-12', 8, 'LD-03', 'a3', 'lukas'],
  ['2026-11-14', 10, 'EX-10', 'darmstadt', 'marcus'],
  ['2026-11-16', 5, 'LD-09', 'u5', 'stefan'],
  ['2026-11-18', 7, 'CR-04', 'hanau', 'anna'],
  ['2026-11-19', 10, 'EX-12', 'mainz-port', 'marcus'],
  ['2026-11-20', 6, 'CP-05', 'a661', 'stefan'],
  ['2026-11-22', 9, 'EX-14', 'a3', 'lukas'],
  ['2026-11-24', 8, 'LD-07', 'darmstadt', 'marcus'],
  ['2026-11-26', 4, 'CR-07', 'mainz-bridge', 'anna'],
  ['2026-11-28', 12, 'EX-08', 'u5', 'lukas'],
  ['2026-11-30', 14, 'LD-05', 'wiesbaden-depot', 'stefan'],
  ['2026-12-02', 8, 'CR-02', 'mainz-port', 'marcus'],
  ['2026-12-03', 5, 'CP-02', 'hanau', 'anna'],
  ['2026-12-04', 14, 'EX-12', 'u5', 'lukas'],
  ['2026-12-06', 7, 'EX-10', 'wiesbaden-ring', 'marcus'],
  ['2026-12-07', 10, 'LD-09', 'a3', 'stefan'],
  ['2026-12-09', 6, 'EX-14', 'mainz-bridge', 'lukas'],
  ['2026-12-10', 8, 'CP-01', 'darmstadt', 'marcus'],
  ['2026-12-11', 5, 'CR-04', 'u5', 'anna'],
  ['2026-12-12', 5, 'LD-03', 'a3', 'stefan'],
  ['2026-12-16', 8, 'EX-12', 'darmstadt', 'marcus'],
]

const NORDBAU_CURRENT: SeedBooking[] = [
  {
    number: 2031,
    asset: 'LD-03',
    job: 'offenbach',
    by: 'anna',
    start: '2026-12-01 07:00',
    end: '2026-12-03 17:00',
    canceled: true,
  },
  {
    number: 2039,
    asset: 'EX-14',
    job: 'hanau',
    by: 'marcus',
    start: '2026-12-17 07:00',
    end: '2026-12-29 17:00',
  },
  {
    number: 2040,
    asset: 'LD-07',
    job: 'a661',
    by: 'stefan',
    start: '2026-12-15 07:00',
    end: '2026-12-23 16:00',
  },
  {
    number: 2041,
    asset: 'EX-12',
    job: 'a3',
    by: 'lukas',
    start: '2026-12-18 07:00',
    end: '2026-12-24 18:00',
  },
  {
    number: 2042,
    asset: 'CR-02',
    job: 'mainz-port',
    by: 'marcus',
    start: '2027-01-04 07:00',
    end: '2027-01-22 17:00',
  },
  {
    number: 2043,
    asset: 'LD-09',
    job: 'hanau',
    by: 'anna',
    start: '2026-12-28 07:00',
    end: '2026-12-30 17:00',
  },
  {
    number: 2044,
    asset: 'CR-04',
    job: 'a661',
    by: 'anna',
    start: '2026-12-22 07:00',
    end: '2026-12-26 17:00',
  },
  {
    number: 2045,
    asset: 'LD-05',
    job: 'hanau',
    by: 'marcus',
    start: '2026-12-14 07:00',
    end: '2026-12-17 17:00',
    canceled: true,
  },
  {
    number: 2046,
    asset: 'EX-08',
    job: 'u5',
    by: 'marcus',
    start: '2026-12-22 07:00',
    end: '2026-12-24 18:00',
  },
  {
    number: 2047,
    asset: 'CP-05',
    job: 'a661',
    by: 'stefan',
    start: '2027-01-11 07:00',
    end: '2027-01-15 17:00',
  },
  {
    number: 2048,
    asset: 'EX-08',
    job: 'darmstadt',
    by: 'marcus',
    start: '2027-01-04 07:00',
    end: '2027-01-09 17:00',
  },
  {
    number: 2049,
    asset: 'EX-10',
    job: 'mainz-port',
    by: 'marcus',
    start: '2026-12-29 07:00',
    end: '2026-12-31 17:00',
    canceled: true,
  },
  {
    number: 2050,
    asset: 'CP-01',
    job: 'hanau',
    by: 'anna',
    start: '2027-01-07 07:00',
    end: '2027-01-20 17:00',
  },
  {
    number: 2051,
    asset: 'CR-07',
    job: 'mainz-port',
    by: 'marcus',
    start: '2027-01-12 07:00',
    end: '2027-01-16 17:00',
  },
  {
    number: 2052,
    asset: 'EX-12',
    job: 'wiesbaden-ring',
    by: 'lukas',
    start: '2027-01-06 08:00',
    end: '2027-01-13 17:00',
  },
]

/** The last past booking is RES-2038; earlier ones count down from there. */
function numberPastBookings(): SeedBooking[] {
  const taken = new Set(NORDBAU_CURRENT.map(({ number }) => number))
  let number = 2039
  return NORDBAU_PAST.toReversed().map(([end, days, asset, job, by]) => {
    do number--
    while (taken.has(number))
    const start = new Date(Date.parse(end) - days * 86_400_000).toISOString().slice(0, 10)
    return { number, asset, job, by, start: `${start} 07:00`, end: `${end} 07:00` }
  })
}

const NORDBAU: SeedCompany = {
  id: 'nordbau',
  name: 'Nordbau Tiefbau GmbH',
  timeZone: 'Europe/Berlin',
  firstInvoiceNumber: 94,
  members: [
    { user: 'lukas', role: 'admin' },
    { user: 'marcus', role: 'pm' },
    { user: 'anna', role: 'equipment_manager' },
    { user: 'stefan', role: 'foreman' },
  ],
  invites: [
    { id: 'k-bauer', email: 'k.bauer@nordbau.de', role: 'equipment_manager', daysLeft: 5 },
  ],
  assetTypes: ['Excavator', 'Crane', 'Loader', 'Compactor'],
  assets: [
    {
      number: 'EX-12',
      name: 'CAT 320 Hydraulic Excavator',
      type: 'Excavator',
      makeModel: 'Caterpillar 320',
      year: 2024,
      serial: 'CAT0320X88412',
      homeYard: 'Frankfurt South',
      notes:
        'Equipped with 1.2m trenching bucket and quick-coupler. Requires 500-hour hydraulic filter inspection in Jan 2027.',
      rates: [85, 580, 2950, 9600],
      acquisition: { type: 'purchase', price: 148_000, date: '2024-03-14' },
    },
    {
      number: 'EX-08',
      name: 'Volvo EC140E Crawler',
      type: 'Excavator',
      makeModel: 'Volvo EC140E',
      year: 2023,
      serial: 'VCE140E00491',
      homeYard: 'Frankfurt South',
      notes: 'Rubber track pads fitted for work on paved surfaces.',
      rates: [68, 460, 2300, 7500],
      acquisition: {
        type: 'financed',
        downPayment: 12_000,
        alreadyPaid: 14_160,
        monthly: 1_180,
        firstPayment: '2024-10-12',
        lastPayment: '2028-09-12',
      },
      addedOn: '2025-10-01',
    },
    {
      number: 'CR-04',
      name: 'Liebherr LTM 1050 Mobile Crane',
      type: 'Crane',
      makeModel: 'Liebherr LTM 1050',
      year: 2021,
      serial: 'LTM1050-99210',
      homeYard: 'Offenbach Harbor',
      notes: 'Road permit needed above 48 t. Operator certificate on file with the yard office.',
      rates: [165, 1150, 5800, 19_500],
      acquisition: {
        type: 'lease',
        alreadyPaid: 37_800,
        monthly: 2_100,
        firstPayment: '2024-04-15',
        end: '2027-03-15',
        buyout: 38_000,
      },
      addedOn: '2025-10-01',
      maintenance: { since: '2026-12-19 10:00', note: 'Hydraulic pressure sensor fault' },
    },
    {
      number: 'LD-03',
      name: 'Wacker Neuson WL32 Loader',
      type: 'Loader',
      makeModel: 'Wacker Neuson WL32',
      year: 2023,
      serial: 'WNWL32-7731',
      homeYard: 'Frankfurt South',
      rates: [45, 290, 1500, 4900],
      acquisition: { type: 'purchase', price: 41_500, date: '2023-05-22' },
    },
    {
      number: 'EX-14',
      name: 'Komatsu PC210LC Excavator',
      type: 'Excavator',
      makeModel: 'Komatsu PC210LC-11',
      year: 2022,
      serial: 'KMT210LC-50387',
      homeYard: 'Darmstadt Nord',
      rates: [80, 550, 2800, 9100],
      acquisition: { type: 'purchase', price: 139_000, date: '2022-08-09' },
    },
    {
      number: 'EX-10',
      name: 'Takeuchi TB290 Compact Excavator',
      type: 'Excavator',
      makeModel: 'Takeuchi TB290',
      year: 2022,
      serial: 'TB290-187204',
      homeYard: 'Darmstadt Nord',
      rates: [48, 320, 1600, 5200],
      acquisition: { type: 'purchase', price: 82_500, date: '2022-04-19' },
    },
    {
      number: 'EX-03',
      name: 'CAT 308 Mini Excavator',
      type: 'Excavator',
      makeModel: 'Caterpillar 308',
      year: 2015,
      serial: 'CAT0308E11907',
      homeYard: 'Frankfurt South',
      notes: 'Retired after the boom cylinder failure in October.',
      rates: [40, 270, 1300, null],
      acquisition: { type: 'purchase', price: 54_000, date: '2015-06-02' },
      archivedOn: '2026-10-21',
    },
    {
      number: 'CR-02',
      name: 'Potain Igo 50 Self-Erecting Crane',
      type: 'Crane',
      makeModel: 'Potain Igo 50',
      year: 2023,
      serial: 'IGO50-618422',
      homeYard: 'Offenbach Harbor',
      rates: [95, 640, 3200, 10_400],
      acquisition: {
        type: 'financed',
        downPayment: 18_000,
        alreadyPaid: 20_250,
        monthly: 1_350,
        firstPayment: '2024-07-08',
        lastPayment: '2029-06-08',
      },
      addedOn: '2025-10-01',
    },
    {
      number: 'CR-07',
      name: 'Grove GMK3060 Mobile Crane',
      type: 'Crane',
      makeModel: 'Grove GMK3060',
      year: 2022,
      serial: 'GMK3060-40175',
      homeYard: 'Offenbach Harbor',
      rates: [150, 980, 4900, 16_200],
      acquisition: {
        type: 'lease',
        alreadyPaid: 14_850,
        monthly: 1_650,
        firstPayment: '2025-01-18',
        end: '2027-12-18',
        buyout: 61_000,
      },
      addedOn: '2025-10-01',
    },
    {
      number: 'LD-05',
      name: 'CAT 926M Wheel Loader',
      type: 'Loader',
      makeModel: 'Caterpillar 926M',
      year: 2021,
      serial: 'CAT0926M33051',
      homeYard: 'Darmstadt Nord',
      rates: [60, 410, 2050, 6700],
      acquisition: {
        type: 'lease',
        alreadyPaid: 15_120,
        monthly: 720,
        firstPayment: '2024-01-05',
        end: '2027-01-05',
        buyout: 29_500,
      },
      addedOn: '2025-10-01',
    },
    {
      number: 'LD-07',
      name: 'JCB 437 Wheel Loader',
      type: 'Loader',
      makeModel: 'JCB 437',
      year: 2023,
      serial: 'JCB437-2291684',
      homeYard: 'Frankfurt South',
      rates: [58, 395, 1980, 6400],
      acquisition: {
        type: 'financed',
        downPayment: 9_500,
        alreadyPaid: 6_230,
        monthly: 890,
        firstPayment: '2025-03-10',
        lastPayment: '2028-02-10',
      },
      addedOn: '2025-10-01',
    },
    {
      number: 'LD-09',
      name: 'Volvo L90H Wheel Loader',
      type: 'Loader',
      makeModel: 'Volvo L90H',
      year: 2020,
      serial: 'VCEL90H75530',
      homeYard: 'Darmstadt Nord',
      rates: [64, 430, 2150, 7000],
      acquisition: { type: 'purchase', price: 118_000, date: '2020-11-17' },
    },
    {
      number: 'CP-01',
      name: 'Bomag BW 213 Single-Drum Roller',
      type: 'Compactor',
      makeModel: 'Bomag BW 213',
      year: 2021,
      serial: 'BW213-901582',
      homeYard: 'Frankfurt South',
      rates: [42, 280, 1400, 4600],
      acquisition: { type: 'purchase', price: 76_000, date: '2021-03-30' },
    },
    {
      number: 'CP-02',
      name: 'Hamm HD 12 Tandem Roller',
      type: 'Compactor',
      makeModel: 'Hamm HD 12',
      year: 2022,
      serial: 'HD12-H2030417',
      homeYard: 'Frankfurt South',
      rates: [28, 190, 950, 3100],
      acquisition: { type: 'purchase', price: 32_800, date: '2022-06-14' },
    },
    {
      number: 'CP-05',
      name: 'Ammann ASC 110 Soil Compactor',
      type: 'Compactor',
      makeModel: 'Ammann ASC 110',
      year: 2019,
      serial: 'ASC110-55208',
      homeYard: 'Darmstadt Nord',
      notes: 'Rented by the day only.',
      rates: [null, 260, null, null],
      acquisition: { type: 'purchase', price: 58_500, date: '2019-09-26' },
    },
  ],
  customers: [
    {
      name: 'Nordbau Civil Division',
      kind: 'internal',
      contact: 'Site office, ext. 214',
      jobs: [
        { key: 'a3', name: 'A3 Highway Widening' },
        { key: 'u5', name: 'Frankfurt U5 Tunnel' },
        { key: 'mainz-bridge', name: 'Mainz Bridge Pier 4' },
        { key: 'offenbach', name: 'Offenbach Stormwater Basin', active: false },
        { key: 'wiesbaden-depot', name: 'Wiesbaden Depot Expansion', active: false },
      ],
    },
    {
      name: 'Bauer & Söhne Tiefbau',
      kind: 'external',
      contact: 'dispo@bauer-soehne.example',
      jobs: [
        { key: 'darmstadt', name: 'Darmstadt Logistics Park' },
        { key: 'wiesbaden-ring', name: 'Wiesbaden Ring Road' },
      ],
    },
    {
      name: 'RheinMain Bau AG',
      kind: 'external',
      contact: 'einkauf@rheinmain-bau.example',
      jobs: [{ key: 'mainz-port', name: 'Mainz Port Quay Wall' }],
    },
    {
      name: 'Hessen Tiefbau GmbH',
      kind: 'external',
      contact: 'info@hessen-tiefbau.example',
      jobs: [{ key: 'hanau', name: 'Hanau Rail Underpass' }],
    },
    {
      name: 'Nordbau Tiefbau',
      kind: 'internal',
      contact: '',
      jobs: [{ key: 'a661', name: 'A661 Interchange Earthworks' }],
    },
  ],
  bookings: [...numberPastBookings(), ...NORDBAU_CURRENT],
  requests: [
    {
      number: 810,
      asset: 'CP-01',
      job: 'a661',
      by: 'stefan',
      start: '2026-12-16 07:00',
      end: '2026-12-18 17:00',
      status: 'canceled',
      createdOn: '2026-12-11',
    },
    {
      number: 811,
      asset: 'LD-05',
      job: 'a661',
      by: 'stefan',
      start: '2026-12-21 07:00',
      end: '2026-12-23 17:00',
      status: 'declined',
      reason: 'LD-07 is already on this site until the 23rd.',
      createdOn: '2026-12-15',
    },
    {
      number: 812,
      asset: 'EX-12',
      job: 'wiesbaden-ring',
      by: 'marcus',
      start: '2026-12-26 07:00',
      end: '2026-12-28 07:00',
      status: 'pending',
      createdOn: '2026-12-17',
    },
    {
      number: 813,
      asset: 'CP-02',
      job: 'a661',
      by: 'stefan',
      start: '2026-12-29 07:00',
      end: '2026-12-31 17:00',
      status: 'pending',
      createdOn: '2026-12-18',
    },
    {
      number: 814,
      asset: 'EX-08',
      job: 'darmstadt',
      by: 'marcus',
      start: '2026-12-23 07:00',
      end: '2026-12-24 17:00',
      status: 'failed',
      reason: 'EX-08 is already booked for this time',
      createdOn: '2026-12-18',
    },
    {
      number: 815,
      asset: 'CR-04',
      job: 'mainz-bridge',
      by: 'anna',
      start: '2026-12-23 07:00',
      end: '2026-12-26 07:00',
      status: 'pending',
      createdOn: '2026-12-18',
    },
    {
      number: 816,
      asset: 'LD-03',
      job: 'darmstadt',
      by: 'marcus',
      start: '2027-01-11 07:00',
      end: '2027-01-15 17:00',
      status: 'pending',
      createdOn: '2026-12-19',
    },
  ],
  entries: [
    ['2026-08-19', 'EX-12', 'parts', 310, 'Cab wiper motor & LED worklight assembly'],
    ['2026-09-11', 'EX-12', 'maintenance', 910, 'Hydraulic oil flush & primary filter replacement'],
    ['2026-10-02', 'EX-12', 'labor', 440, 'Field technician travel & quick-coupler calibration'],
    ['2026-10-29', 'EX-12', 'parts', 520, 'Bucket tooth set (5x CAT J350) & locking pins'],
    ['2026-11-12', 'EX-12', 'other', -180, 'Reversal of duplicate fuel surcharge entry #409'],
    [
      '2026-11-28',
      'EX-12',
      'maintenance',
      1_280,
      '250-hour scheduled undercarriage & pin inspection',
    ],
    ['2026-12-10', 'EX-12', 'parts', 640, 'Hydraulic hose replacement kit & seals'],
    ['2026-09-29', 'EX-08', 'maintenance', 780, '500-hour service with oil and filters'],
    ['2026-12-03', 'EX-08', 'parts', 365, 'Track roller, left side'],
    ['2026-09-30', 'CR-04', 'maintenance', 1_950, 'Yearly crane safety inspection'],
    ['2026-12-19', 'CR-04', 'labor', 320, 'Diagnosis of the hydraulic pressure sensor'],
    ['2026-10-14', 'LD-03', 'maintenance', 420, '250-hour service'],
    ['2026-11-24', 'EX-14', 'parts', 1_140, 'Bucket cylinder seal kit and pins'],
    ['2026-10-08', 'EX-10', 'maintenance', 560, 'Yearly service'],
    ['2026-10-12', 'EX-03', 'maintenance', 1_870, 'Boom cylinder failure, repair estimate'],
    ['2026-11-12', 'CR-02', 'maintenance', 1_250, 'Yearly crane safety inspection'],
    ['2026-10-09', 'CR-07', 'maintenance', 1_480, 'Yearly crane safety inspection'],
    ['2026-10-28', 'LD-05', 'parts', 690, 'Bucket cutting edge'],
    ['2026-11-26', 'LD-07', 'maintenance', 610, '500-hour service'],
    ['2026-12-09', 'LD-09', 'parts', 2_340, 'Two front tires'],
    ['2026-09-14', 'CP-01', 'maintenance', 480, 'Drum bearing inspection'],
    ['2026-11-02', 'CP-02', 'parts', 215, 'Water spray nozzles'],
    ['2026-12-01', 'CP-05', 'maintenance', 390, 'Yearly service'],
    // What older machines had earned when the company started using the app.
    ['2025-10-01', 'EX-08', 'external', 39_685, 'Income before October 2025, carried over'],
    ['2025-10-01', 'EX-14', 'internal', 96_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'EX-10', 'external', 70_900, 'Income before October 2025, carried over'],
    ['2025-10-01', 'EX-03', 'internal', 88_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'CR-04', 'external', 42_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'LD-03', 'internal', 44_070, 'Income before October 2025, carried over'],
    ['2025-10-01', 'LD-05', 'external', 21_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'LD-09', 'external', 131_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'CP-01', 'internal', 81_500, 'Income before October 2025, carried over'],
    ['2025-10-01', 'CP-02', 'internal', 35_000, 'Income before October 2025, carried over'],
    ['2025-10-01', 'CP-05', 'external', 62_000, 'Income before October 2025, carried over'],
  ],
}

const RHEIN_MAIN: SeedCompany = {
  id: 'rhein-main',
  name: 'Rhein-Main Hochbau AG',
  timeZone: 'Europe/Berlin',
  firstInvoiceNumber: 31,
  members: [
    { user: 'julia', role: 'admin' },
    { user: 'lukas', role: 'pm' },
  ],
  // Opens the "invitation expired" page: /login?invite=t-lang
  invites: [{ id: 't-lang', email: 't.lang@rm-hochbau.de', role: 'pm', daysLeft: -2 }],
  assetTypes: ['Tower Crane', 'Telehandler', 'Concrete Pump'],
  assets: [
    {
      number: 'TC-01',
      name: 'Liebherr 172 EC-B Tower Crane',
      type: 'Tower Crane',
      makeModel: 'Liebherr 172 EC-B',
      year: 2021,
      serial: 'EC172B-00817',
      homeYard: 'Hanau',
      rates: [null, 890, 4450, 14_800],
      acquisition: { type: 'purchase', price: 265_000, date: '2021-02-11' },
    },
    {
      number: 'TH-02',
      name: 'Merlo TF35.7 Telehandler',
      type: 'Telehandler',
      makeModel: 'Merlo TF35.7',
      year: 2022,
      serial: 'TF357-C4410',
      homeYard: 'Hanau',
      rates: [55, 340, 1700, 5500],
      acquisition: { type: 'purchase', price: 69_000, date: '2022-10-05' },
    },
    {
      number: 'PU-01',
      name: 'Putzmeister BSF 36 Concrete Pump',
      type: 'Concrete Pump',
      makeModel: 'Putzmeister BSF 36-4',
      year: 2020,
      serial: 'BSF36-219904',
      homeYard: 'Hanau',
      rates: [190, 1240, 6200, null],
      acquisition: {
        type: 'financed',
        downPayment: 24_000,
        alreadyPaid: 31_200,
        monthly: 2_600,
        firstPayment: '2025-01-20',
        lastPayment: '2028-12-20',
      },
      addedOn: '2026-01-05',
    },
  ],
  customers: [
    {
      name: 'Hochbau Projects',
      kind: 'internal',
      contact: '',
      jobs: [
        { key: 'westend', name: 'Westend Office Tower' },
        { key: 'riedberg', name: 'Riedberg School Annex' },
      ],
    },
    {
      name: 'Main Wohnbau GmbH',
      kind: 'external',
      contact: 'bau@main-wohnbau.example',
      jobs: [{ key: 'nordend', name: 'Nordend Apartments' }],
    },
  ],
  bookings: [
    {
      number: 1401,
      asset: 'TH-02',
      job: 'nordend',
      by: 'julia',
      start: '2026-11-16 07:00',
      end: '2026-11-23 07:00',
    },
    {
      number: 1402,
      asset: 'PU-01',
      job: 'westend',
      by: 'lukas',
      start: '2026-12-02 06:00',
      end: '2026-12-04 18:00',
    },
    {
      number: 1403,
      asset: 'TC-01',
      job: 'westend',
      by: 'julia',
      start: '2026-12-07 07:00',
      end: '2027-01-29 17:00',
    },
    {
      number: 1404,
      asset: 'TH-02',
      job: 'riedberg',
      by: 'lukas',
      start: '2026-12-28 07:00',
      end: '2027-01-08 17:00',
    },
  ],
  requests: [
    {
      number: 162,
      asset: 'PU-01',
      job: 'nordend',
      by: 'julia',
      start: '2026-12-29 06:00',
      end: '2026-12-29 18:00',
      status: 'pending',
      createdOn: '2026-12-18',
    },
  ],
  entries: [
    ['2026-11-25', 'TH-02', 'maintenance', 460, '500-hour service'],
    ['2026-12-05', 'PU-01', 'parts', 1_320, 'Delivery line elbows'],
    ['2025-10-01', 'TC-01', 'internal', 291_500, 'Income before October 2025, carried over'],
    ['2025-10-01', 'TH-02', 'external', 58_200, 'Income before October 2025, carried over'],
  ],
}

const ALPEN_KRAN: SeedCompany = {
  id: 'alpen-kran',
  name: 'Alpen Kran & Logistik',
  timeZone: 'Europe/Vienna',
  firstInvoiceNumber: 12,
  members: [
    { user: 'matthias', role: 'admin' },
    { user: 'lukas', role: 'foreman' },
  ],
  invites: [],
  assetTypes: ['Mobile Crane', 'Loader Crane'],
  assets: [
    {
      number: 'AK-01',
      name: 'Tadano ATF 70G Mobile Crane',
      type: 'Mobile Crane',
      makeModel: 'Tadano ATF 70G-4',
      year: 2022,
      serial: 'ATF70-3381',
      homeYard: 'Salzburg',
      rates: [210, 1450, 7300, 24_000],
      acquisition: { type: 'purchase', price: 420_000, date: '2022-05-03' },
    },
    {
      number: 'AK-02',
      name: 'Liebherr LTM 1030 Mobile Crane',
      type: 'Mobile Crane',
      makeModel: 'Liebherr LTM 1030-2.1',
      year: 2019,
      serial: 'LTM1030-60418',
      homeYard: 'Salzburg',
      rates: [130, 870, 4400, 14_500],
      acquisition: { type: 'purchase', price: 215_000, date: '2019-08-20' },
    },
    {
      number: 'AK-03',
      name: 'Palfinger PK 65002 Loader Crane',
      type: 'Loader Crane',
      makeModel: 'Palfinger PK 65002 SH',
      year: 2023,
      serial: 'PK65002-1187',
      homeYard: 'Innsbruck',
      rates: [95, 620, null, null],
      acquisition: { type: 'purchase', price: 188_000, date: '2023-07-12' },
    },
  ],
  customers: [
    {
      name: 'Alpen Kran Projects',
      kind: 'internal',
      contact: '',
      jobs: [
        { key: 'brenner', name: 'Brenner Rail Portal' },
        { key: 'depot', name: 'Salzburg Depot Roof', active: false },
      ],
    },
    {
      name: 'Tirol Holzbau GmbH',
      kind: 'external',
      contact: 'office@tirol-holzbau.example',
      jobs: [{ key: 'hall', name: 'Hall Timber Bridge' }],
    },
  ],
  bookings: [
    {
      number: 1311,
      asset: 'AK-02',
      job: 'depot',
      by: 'matthias',
      start: '2026-12-01 07:00',
      end: '2026-12-05 07:00',
    },
    {
      number: 1312,
      asset: 'AK-01',
      job: 'brenner',
      by: 'lukas',
      start: '2026-12-17 07:00',
      end: '2026-12-23 17:00',
    },
    {
      number: 1313,
      asset: 'AK-02',
      job: 'hall',
      by: 'matthias',
      start: '2026-12-22 07:00',
      end: '2026-12-24 17:00',
    },
  ],
  requests: [
    {
      number: 71,
      asset: 'AK-03',
      job: 'brenner',
      by: 'lukas',
      start: '2026-12-28 07:00',
      end: '2026-12-30 17:00',
      status: 'pending',
      createdOn: '2026-12-18',
    },
    {
      number: 72,
      asset: 'AK-03',
      job: 'hall',
      by: 'matthias',
      start: '2027-01-04 07:00',
      end: '2027-01-05 17:00',
      status: 'pending',
      createdOn: '2026-12-19',
    },
  ],
  entries: [['2026-11-18', 'AK-01', 'maintenance', 1_760, 'Yearly crane safety inspection']],
}

export const SEED_COMPANIES: SeedCompany[] = [NORDBAU, RHEIN_MAIN, ALPEN_KRAN]
