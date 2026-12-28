import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LockBadge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { KIND_NAMES, TIER_NAMES } from '../../components/labels'
import { formatEur } from '../../domain/money'
import { formatDate } from '../../domain/time'
import type { Invoice } from '../../domain/types'
import { bookedPeriod, issueDate } from './invoiceText'
import { usePdfDownload } from './usePdfDownload'

/** The selected invoice beside the table. Give it the id as key, so messages do not carry over. */
export function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const { download, isBusy, hasFailed } = usePdfDownload(invoice)
  const { number, kind, companyName, customerName, jobName, reservationNumber } = invoice
  return (
    <section
      aria-label={`Invoice ${number}`}
      className="flex min-w-0 flex-col gap-gutter-md self-start rounded-md border border-outline-variant bg-surface p-gutter-lg lg:col-span-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface tabular-nums">{number}</h2>
          <LockBadge title="Nobody can change or delete an invoice">Read-Only</LockBadge>
        </div>
        <Button size="sm" icon="picture_as_pdf" disabled={isBusy} onClick={download}>
          Download PDF
        </Button>
      </div>
      {hasFailed && (
        <Alert tone="danger" icon="error" live>
          The PDF could not be made. Check your connection, reload the page and try again.
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-gutter-md text-body-sm">
        <Party
          label="Issued By"
          name={companyName}
          detail={
            <span className="tabular-nums">Issue Date: {formatDate(issueDate(invoice))}</span>
          }
        />
        <Party
          label={`Billed To (${KIND_NAMES[kind]})`}
          name={customerName}
          detail={`Job: ${jobName}`}
        />
        <div className="col-span-2 rounded border border-outline-variant bg-surface-base p-gutter-sm">
          <p className="font-label text-label-md text-on-surface">
            Asset Snapshot:{' '}
            <Link to={`/assets/${invoice.assetId}`} className="hover:underline">
              {invoice.assetNumber} · {invoice.assetName}
            </Link>
          </p>
          <p className="mt-0.5 text-on-surface-muted tabular-nums">
            Reservation{' '}
            <Link to={`/reservations?selected=${reservationNumber}`} className="hover:underline">
              {reservationNumber}
            </Link>{' '}
            · {bookedPeriod(invoice)}
          </p>
        </div>
      </div>

      <Lines invoice={invoice} />

      {kind === 'external' && (
        <div className="flex items-center gap-gutter-sm rounded border border-outline-variant bg-surface-subtle p-gutter-sm font-body text-body-sm text-on-surface-body">
          <Icon name="info" size={16} className="shrink-0 text-info" />
          <span>
            Not a tax document. Operational equipment billing statement in EUR (no VAT/tax lines).
          </span>
        </div>
      )}
    </section>
  )
}

function Party({ label, name, detail }: { label: string; name: string; detail: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="font-label text-label-md text-on-surface-muted">{label}</p>
      <p className="mt-0.5 font-medium text-on-surface">{name}</p>
      <p className="text-on-surface-muted">{detail}</p>
    </div>
  )
}

function Lines({ invoice: { lines, totalCents } }: { invoice: Invoice }) {
  const header = 'py-1.5 font-label text-label-sm text-on-surface-muted'
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead className="border-b border-outline-variant">
          <tr>
            <th scope="col" className={header}>
              Rate Tier
            </th>
            <th scope="col" className={`${header} text-right`}>
              Qty
            </th>
            <th scope="col" className={`${header} text-right`}>
              Unit Rate
            </th>
            <th scope="col" className={`${header} text-right`}>
              Line Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant font-body text-body-sm tabular-nums">
          {lines.map((line) => (
            <tr key={line.unit}>
              <td className="py-2 text-on-surface">{TIER_NAMES[line.unit]}</td>
              <td className="py-2 text-right">{line.quantity}</td>
              <td className="py-2 text-right">{formatEur(line.rateCents)}</td>
              <td className="py-2 text-right font-medium">{formatEur(line.totalCents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-outline-variant">
          <tr>
            <td colSpan={3} className="pt-3 font-label text-label-lg text-on-surface">
              Total Amount (EUR)
            </td>
            <td className="pt-3 text-right font-headline text-headline-md text-on-surface tabular-nums">
              {formatEur(totalCents)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
