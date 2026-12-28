import { describe, expect, it } from 'vitest'
import { openWorkspace } from '../../context/workspace'
import { createSeed } from '../../data/seed'
import {
  filterInvoices,
  filterOptions,
  type InvoiceFilters,
  invoicePath,
  NO_FILTERS,
  rangeLabel,
  readRange,
} from './invoiceFilters'

const workspace = openWorkspace({
  ...createSeed('2026-12-21T09:30:00.000Z'),
  currentUserId: 'lukas',
  currentCompanyId: 'nordbau',
})!
const BAUER = 'nordbau-customer-bauer-s-hne-tiefbau'
const DECEMBER = { from: '2026-12-01', to: '2026-12-31' }

const numbersWith = (filters: Partial<InvoiceFilters>) =>
  filterInvoices(workspace.invoices, { ...NO_FILTERS, ...filters }).map(({ number }) =>
    number.slice(-4),
  )

describe('filterInvoices', () => {
  it('lists every invoice, the newest first', () => {
    const numbers = numbersWith({})
    expect(numbers).toHaveLength(workspace.invoices.length)
    expect(numbers.slice(0, 3)).toEqual(['0148', '0147', '0146'])
  })

  it('combines customer, job, type, asset and dates', () => {
    expect(numbersWith({ ...DECEMBER, customer: BAUER })).toEqual(['0148', '0145', '0142'])
    expect(
      numbersWith({ ...DECEMBER, customer: BAUER, job: 'nordbau-job-darmstadt' }),
    ).toEqual(['0148', '0145'])
    expect(numbersWith({ ...DECEMBER, asset: 'ex-12' })).toEqual(['0148', '0141'])
    expect(numbersWith({ ...DECEMBER, asset: 'ex-12', kind: 'internal' })).toEqual(['0141'])
  })

  it('includes both days of the range', () => {
    expect(numbersWith({ from: '2026-12-12', to: '2026-12-16' })).toEqual(['0148', '0147'])
    expect(numbersWith({ from: '2026-12-17' })).toEqual([])
  })
})

describe('filterOptions', () => {
  it('offers the jobs of the chosen customer only', () => {
    expect(filterOptions(workspace, 'all').jobs).toEqual([])
    expect(filterOptions(workspace, BAUER).jobs.map(({ label }) => label)).toEqual([
      'Darmstadt Logistics Park',
      'Wiesbaden Ring Road',
    ])
  })
})

describe('date ranges', () => {
  it('ignores dates that are not dates', () => {
    expect(readRange({ from: 'soon', to: '2026-12-31' })).toEqual({ from: '', to: '2026-12-31' })
  })

  it('names whole months, days and open ranges', () => {
    expect(rangeLabel(DECEMBER)).toBe('Dec 2026')
    expect(rangeLabel({ from: '2026-12-01', to: '2026-12-15' })).toBe('01 Dec 2026 – 15 Dec 2026')
    expect(rangeLabel({ from: '2026-12-01', to: '' })).toBe('From 01 Dec 2026')
    expect(rangeLabel({ from: '', to: '2026-12-15' })).toBe('Until 15 Dec 2026')
  })

  it('links to the month of an invoice', () => {
    expect(invoicePath(workspace.invoices.at(-1)!)).toBe(
      '/invoices?from=2026-12-01&to=2026-12-31&selected=INV-2026-0148',
    )
  })
})
