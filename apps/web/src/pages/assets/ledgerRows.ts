import type { Tone } from '../../components/Badge'
import type { Workspace } from '../../context/workspace'
import { CATEGORY_NAMES, netEffect, newestFirst } from '../../domain/ledger'
import { formatDuration } from '../../domain/time'
import type { Cents, Invoice, LedgerEntry, LocalDate } from '../../domain/types'

/** One line of the ledger, in words. */
export interface LedgerRow {
  id: string
  date: LocalDate
  tone: Tone
  /** "Earn · External" or "Spend · Parts". */
  label: string
  /** "Earn · Ext", for phones. */
  shortLabel: string
  /** The invoice that posted it. */
  invoice: Invoice | undefined
  source: string
  shortSource: string
  description: string
  /** What it does to Net. */
  cents: Cents
}

const SOURCES = {
  acquisition: { source: 'Acquisition', shortSource: 'Acquisition' },
  scheduled: { source: 'Scheduled Payment', shortSource: 'Scheduled' },
  manual: { source: 'Manual Entry', shortSource: 'Manual' },
  invoice: { source: 'Invoice', shortSource: 'Invoice' },
}

/** Newest first. */
export function ledgerRows({ invoices }: Workspace, entries: LedgerEntry[]): LedgerRow[] {
  return newestFirst(entries).map((entry) => {
    const invoice = invoices.find(({ id }) => id === entry.invoiceId)
    return {
      id: entry.id,
      date: entry.date,
      ...badgeOf(entry),
      invoice,
      ...SOURCES[entry.source],
      description: invoice
        ? `${invoice.customerName} · ${invoice.jobName} (${formatDuration(invoice.hours)})`
        : entry.comment,
      cents: netEffect(entry),
    }
  })
}

function badgeOf(entry: LedgerEntry): Pick<LedgerRow, 'tone' | 'label' | 'shortLabel'> {
  if (entry.kind === 'income') {
    return entry.category === 'external'
      ? { tone: 'info', label: 'Earn · External', shortLabel: 'Earn · Ext' }
      : { tone: 'warning', label: 'Earn · Internal', shortLabel: 'Earn · Int' }
  }
  const isCorrection = entry.category === 'other' && entry.amountCents < 0
  const label = `Spend · ${isCorrection ? 'Correction' : CATEGORY_NAMES[entry.category]}`
  return { tone: 'neutral', label, shortLabel: label }
}
