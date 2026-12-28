import { addDays, addMonths } from './time'
import type {
  Acquisition,
  Asset,
  Cents,
  ExpenseCategory,
  LedgerEntry,
  LedgerLine,
  LocalDate,
} from './types'

type OpeningEntry = LedgerLine & { date: LocalDate; amountCents: Cents; comment: string }

/** What an acquisition costs up front: the first ledger entries of an asset. */
export function openingEntries(acquisition: Acquisition, today: LocalDate): OpeningEntry[] {
  return upFrontCosts(acquisition, today).filter(({ amountCents }) => amountCents !== 0)
}

function upFrontCosts(acquisition: Acquisition, today: LocalDate): OpeningEntry[] {
  const expense = (
    category: ExpenseCategory,
    amountCents: Cents,
    comment: string,
    date = today,
  ): OpeningEntry => ({ kind: 'expense', category, amountCents, comment, date })
  const paidBefore = 'Paid before the asset was added'
  switch (acquisition.type) {
    case 'purchase':
      return [expense('purchase', acquisition.priceCents, 'Purchase price', acquisition.date)]
    case 'financed':
      return [
        expense('down_payment', acquisition.downPaymentCents, 'Down payment'),
        expense('already_paid', acquisition.alreadyPaidCents, paidBefore),
      ]
    case 'lease':
      return [expense('already_paid', acquisition.alreadyPaidCents, paidBefore)]
  }
}

/** The first monthly payment due on or after a date, or null when none is left. */
export function nextDueDate(acquisition: Acquisition, onOrAfter: LocalDate): LocalDate | null {
  if (acquisition.type === 'purchase') return null
  const last = acquisition.type === 'lease' ? acquisition.endDate : acquisition.lastPaymentDate
  for (let month = 0; ; month++) {
    const due = addMonths(acquisition.firstPaymentDate, month)
    if (due > last) return null
    if (due >= onOrAfter) return due
  }
}

/** Monthly payments that have come due, oldest first, and the date of the next one. */
export function duePayments(
  asset: Asset,
  today: LocalDate,
): { dates: LocalDate[]; next: LocalDate | null } {
  const dates: LocalDate[] = []
  let next = asset.nextPaymentDate
  while (next !== null && next <= today) {
    dates.push(next)
    next = nextDueDate(asset.acquisition, addDays(next, 1))
  }
  return { dates, next }
}

export interface LedgerSummary {
  spendCents: Cents
  earnCents: Cents
  internalCents: Cents
  externalCents: Cents
  netCents: Cents
  /** Largest first, without the categories that sum to zero. */
  spendByCategory: { category: ExpenseCategory; cents: Cents }[]
}

export function summarizeLedger(entries: LedgerEntry[]): LedgerSummary {
  let internalCents = 0
  let externalCents = 0
  const spend = new Map<ExpenseCategory, Cents>()
  for (const entry of entries) {
    if (entry.kind === 'expense') {
      spend.set(entry.category, (spend.get(entry.category) ?? 0) + entry.amountCents)
    } else if (entry.category === 'internal') {
      internalCents += entry.amountCents
    } else {
      externalCents += entry.amountCents
    }
  }
  const spendByCategory = [...spend]
    .map(([category, cents]) => ({ category, cents }))
    .filter(({ cents }) => cents !== 0)
    .sort((a, b) => b.cents - a.cents)
  const spendCents = spendByCategory.reduce((sum, { cents }) => sum + cents, 0)
  const earnCents = internalCents + externalCents
  return {
    spendCents,
    earnCents,
    internalCents,
    externalCents,
    netCents: earnCents - spendCents,
    spendByCategory,
  }
}

/** What an entry does to Net: income adds, an expense subtracts. */
export function netEffect(entry: LedgerEntry): Cents {
  return entry.kind === 'income' ? entry.amountCents : -entry.amountCents
}

/** Newest first. Entries of the same day keep the order they were posted in, latest on top. */
export function newestFirst(entries: LedgerEntry[]): LedgerEntry[] {
  return entries.toReversed().sort((a, b) => b.date.localeCompare(a.date))
}

export const CATEGORY_NAMES: Record<ExpenseCategory, string> = {
  purchase: 'Purchase',
  down_payment: 'Down Payment',
  already_paid: 'Paid Before',
  monthly_payment: 'Monthly',
  buyout: 'Buyout',
  maintenance: 'Maint.',
  parts: 'Parts',
  labor: 'Labor',
  financing: 'Financing',
  other: 'Other',
}
