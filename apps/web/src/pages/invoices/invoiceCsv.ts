import { KIND_NAMES, TIER_NAMES } from '../../components/labels'
import { toIsoLocal } from '../../domain/time'
import type { Cents, Invoice, PriceLine } from '../../domain/types'
import { issueDate } from './invoiceText'

const COLUMNS: [header: string, value: (invoice: Invoice, line: PriceLine) => string][] = [
  ['Invoice Number', ({ number }) => number],
  ['Issue Date', issueDate],
  ['Type', ({ kind }) => KIND_NAMES[kind]],
  ['Company', ({ companyName }) => companyName],
  ['Customer', ({ customerName }) => customerName],
  ['Job', ({ jobName }) => jobName],
  ['Asset Number', ({ assetNumber }) => assetNumber],
  ['Asset Name', ({ assetName }) => assetName],
  ['Asset Type', ({ assetType }) => assetType],
  ['Reservation', ({ reservationNumber }) => reservationNumber],
  ['Start', ({ startAt, timeZone }) => toIsoLocal(startAt, timeZone)],
  ['End', ({ endAt, timeZone }) => toIsoLocal(endAt, timeZone)],
  ['Rate Tier', (_, { unit }) => TIER_NAMES[unit]],
  ['Quantity', (_, { quantity }) => String(quantity)],
  ['Unit Rate (EUR)', (_, { rateCents }) => euros(rateCents)],
  ['Line Total (EUR)', (_, { totalCents }) => euros(totalCents)],
  ['Invoice Total (EUR)', ({ totalCents }) => euros(totalCents)],
  ['Note', ({ kind }) => (kind === 'external' ? 'Not a tax document' : '')],
]

/** One row for each price line, with the facts of the invoice repeated on every row. */
export function invoicesToCsv(invoices: Invoice[]): string {
  const rows = invoices.flatMap((invoice) =>
    invoice.lines.map((line) => COLUMNS.map(([, value]) => value(invoice, line))),
  )
  return [COLUMNS.map(([header]) => header), ...rows]
    .map((cells) => `${cells.map(cell).join(',')}\r\n`)
    .join('')
}

function euros(cents: Cents): string {
  return (cents / 100).toFixed(2)
}

function cell(text: string): string {
  // Excel runs a cell that starts like this as a formula, and names are typed in by people.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
