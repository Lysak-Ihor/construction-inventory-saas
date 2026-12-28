import type { Option } from '../../components/Field'
import type { Workspace } from '../../context/workspace'
import {
  endOfMonth,
  formatDate,
  formatMonth,
  isLocalDate,
  startOfMonth,
} from '../../domain/time'
import type { Invoice, LocalDate } from '../../domain/types'
import { issueDate } from './invoiceText'

/** Both days included. An empty text means no limit. */
export interface DateRange {
  from: LocalDate | ''
  to: LocalDate | ''
}

export interface InvoiceFilters extends DateRange {
  customer: string
  kind: string
  job: string
  asset: string
}

export const NO_FILTERS = {
  customer: 'all',
  kind: 'all',
  job: 'all',
  asset: 'all',
  from: '',
  to: '',
}

/** Newest first. */
export function filterInvoices(invoices: Invoice[], filters: InvoiceFilters): Invoice[] {
  const { customer, kind, job, asset, from, to } = filters
  return invoices
    .filter((invoice) => {
      const issuedOn = issueDate(invoice)
      return (
        (customer === 'all' || invoice.customerId === customer) &&
        (kind === 'all' || invoice.kind === kind) &&
        (job === 'all' || invoice.jobId === job) &&
        (asset === 'all' || invoice.assetId === asset) &&
        (from === '' || issuedOn >= from) &&
        (to === '' || issuedOn <= to)
      )
    })
    .toReversed()
}

/** Dates come from the address, where anything can be typed. */
export function readRange({ from, to }: DateRange): DateRange {
  return { from: isLocalDate(from) ? from : '', to: isLocalDate(to) ? to : '' }
}

export function monthOf(date: LocalDate): DateRange {
  return { from: startOfMonth(date), to: endOfMonth(date) }
}

/** "Dec 2026" for a whole month, or else its first and last day. */
export function rangeLabel({ from, to }: DateRange): string {
  if (from === '') return `Until ${formatDate(to)}`
  if (to === '') return `From ${formatDate(from)}`
  const month = monthOf(from)
  const isMonth = month.from === from && month.to === to
  return isMonth ? formatMonth(from) : `${formatDate(from)} – ${formatDate(to)}`
}

/** Opens the list on the month of an invoice, with that invoice selected. */
export function invoicePath(invoice: Invoice): string {
  const { from, to } = monthOf(issueDate(invoice))
  return `/invoices?from=${from}&to=${to}&selected=${invoice.number}`
}

export interface FilterOptions {
  customers: Option[]
  /** Empty until a customer is chosen. */
  jobs: Option[]
  assets: Option[]
}

/** Only what has an invoice. Anything else would always give an empty list. */
export function filterOptions(workspace: Workspace, customer: string): FilterOptions {
  const { invoices, findAsset, findCustomer, findJob } = workspace
  return {
    customers: options(
      invoices.map(({ customerId }) => customerId),
      (id) => findCustomer(id)?.name,
    ),
    jobs: options(
      invoices.filter(({ customerId }) => customerId === customer).map(({ jobId }) => jobId),
      (id) => findJob(id)?.name,
    ),
    assets: options(
      invoices.map(({ assetId }) => assetId),
      (id) => {
        const asset = findAsset(id)
        return asset && `${asset.number} · ${asset.name}`
      },
    ),
  }
}

function options(ids: string[], nameOf: (id: string) => string | undefined): Option[] {
  return [...new Set(ids)]
    .map((id) => ({ value: id, label: nameOf(id) ?? '' }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }))
}
