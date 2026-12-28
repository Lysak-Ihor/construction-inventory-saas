import { describe, expect, it } from 'vitest'
import type { Invoice } from '../../domain/types'
import { invoicesToCsv } from './invoiceCsv'

const INVOICE: Invoice = {
  id: 'invoice-1',
  companyId: 'nordbau',
  number: 'INV-2026-0148',
  reservationId: 'reservation-1',
  reservationNumber: 'RES-2038',
  issuedAt: '2026-12-16T06:00:00.000Z',
  kind: 'external',
  companyName: 'Nordbau Tiefbau GmbH',
  timeZone: 'Europe/Berlin',
  customerId: 'bauer',
  customerName: 'Bauer & Söhne Tiefbau',
  jobId: 'darmstadt',
  jobName: 'Darmstadt Logistics Park',
  assetId: 'ex-12',
  assetNumber: 'EX-12',
  assetName: 'CAT 320 Hydraulic Excavator',
  assetType: 'Excavator',
  startAt: '2026-12-08T06:00:00.000Z',
  endAt: '2026-12-16T06:00:00.000Z',
  hours: 192,
  lines: [
    { unit: 'weekly', quantity: 1, rateCents: 295_000, totalCents: 295_000 },
    { unit: 'daily', quantity: 1, rateCents: 58_050, totalCents: 58_050 },
  ],
  totalCents: 353_050,
}

const rowsOf = (invoice: Partial<Invoice>) =>
  invoicesToCsv([{ ...INVOICE, ...invoice }]).split('\r\n')

describe('invoicesToCsv', () => {
  it('writes one row for each line and repeats the invoice on it', () => {
    const shared =
      'INV-2026-0148,2026-12-16,External,Nordbau Tiefbau GmbH,Bauer & Söhne Tiefbau,' +
      'Darmstadt Logistics Park,EX-12,CAT 320 Hydraulic Excavator,Excavator,RES-2038,' +
      '2026-12-08T07:00:00+01:00,2026-12-16T07:00:00+01:00'
    expect(rowsOf({})).toEqual([
      'Invoice Number,Issue Date,Type,Company,Customer,Job,Asset Number,Asset Name,Asset Type,' +
        'Reservation,Start,End,Rate Tier,Quantity,Unit Rate (EUR),Line Total (EUR),' +
        'Invoice Total (EUR),Note',
      `${shared},Weekly (168h),1,2950.00,2950.00,3530.50,Not a tax document`,
      `${shared},Daily (24h),1,580.50,580.50,3530.50,Not a tax document`,
      '',
    ])
  })

  it('leaves the note empty for internal invoices', () => {
    expect(rowsOf({ kind: 'internal' })[1]).toMatch(/,Internal,.*,3530\.50,$/)
  })

  it('keeps separators, quotes and line breaks inside a cell', () => {
    expect(rowsOf({ customerName: 'Bauer, Söhne' })[1]).toContain(',"Bauer, Söhne",')
    expect(rowsOf({ jobName: 'Site "North"' })[1]).toContain(',"Site ""North""",')
    expect(invoicesToCsv([{ ...INVOICE, jobName: 'One\nTwo' }])).toContain(',"One\nTwo",')
  })

  it('never lets a name run as a formula', () => {
    expect(rowsOf({ jobName: '=1+1' })[1]).toContain(",'=1+1,")
    expect(rowsOf({ jobName: '@SUM(A1,A2)' })[1]).toContain(`,"'@SUM(A1,A2)",`)
  })
})
