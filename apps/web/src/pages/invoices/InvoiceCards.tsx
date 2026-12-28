import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Card'
import { KIND_NAMES, TIER_NAMES } from '../../components/labels'
import { KindBadge } from '../../components/StatusBadge'
import { formatEur } from '../../domain/money'
import { formatDate } from '../../domain/time'
import type { Invoice } from '../../domain/types'
import { bookedDays, issueDate } from './invoiceText'
import { usePdfDownload } from './usePdfDownload'

interface InvoiceCardProps {
  invoice: Invoice
  onSelect: () => void
}

/** One invoice in the phone list. A tap opens it in place. */
export function InvoiceCard({ invoice, onSelect }: InvoiceCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md text-left"
    >
      <span className="block min-w-0">
        <span className="flex items-center gap-gutter-xs">
          <span className="font-label text-label-md text-primary tabular-nums">
            {invoice.number}
          </span>
          <KindBadge kind={invoice.kind} size="xs" />
        </span>
        <span className="mt-0.5 block font-body text-body-sm font-medium text-on-surface">
          {invoice.customerName}
        </span>
        <span className="block font-body text-[12px] text-on-surface-muted tabular-nums">
          {invoice.assetNumber} · {formatDate(issueDate(invoice))}
        </span>
      </span>
      <span className="shrink-0 font-label text-label-md text-on-surface tabular-nums">
        {formatEur(invoice.totalCents)}
      </span>
    </button>
  )
}

/** The open invoice in the phone list. Give it the id as key, so messages do not carry over. */
export function SelectedInvoiceCard({ invoice }: { invoice: Invoice }) {
  const { download, isBusy, hasFailed } = usePdfDownload(invoice)
  const ref = useRef<HTMLElement>(null)
  const { number, kind, assetId, assetNumber, reservationNumber, lines, totalCents } = invoice

  // Opened by a link or near the edge of the screen, it may be out of sight.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [number])

  return (
    <section
      ref={ref}
      aria-label={`Invoice ${number}`}
      className="flex scroll-my-20 flex-col gap-gutter-sm rounded-md border border-primary bg-surface p-gutter-md not-first:mt-gutter-sm not-last:mb-gutter-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-xs">
        <div className="flex items-center gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface tabular-nums">{number}</h2>
          <Badge tone="neutral" size="xs" square icon="lock">
            Read-Only
          </Badge>
        </div>
        <Button
          size="row"
          icon="picture_as_pdf"
          iconSize={15}
          disabled={isBusy}
          onClick={download}
        >
          PDF
        </Button>
      </div>
      {hasFailed && (
        <Alert tone="danger" icon="error" live>
          The PDF could not be made. Check your connection, reload the page and try again.
        </Alert>
      )}
      <div className="text-body-sm">
        <p className="font-medium text-on-surface">
          {invoice.customerName}{' '}
          <span
            className={`font-label text-label-sm ${kind === 'external' ? 'text-info' : 'text-warning'}`}
          >
            ({KIND_NAMES[kind]})
          </span>
        </p>
        <p className="text-on-surface-muted tabular-nums">
          <Link to={`/assets/${assetId}`}>{assetNumber}</Link> ·{' '}
          <Link to={`/reservations?selected=${reservationNumber}`}>{reservationNumber}</Link> ·{' '}
          {bookedDays(invoice)}
        </p>
      </div>
      <div className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-base p-gutter-sm text-body-sm tabular-nums">
        {lines.map((line) => (
          <div key={line.unit} className="flex justify-between">
            <span className="text-on-surface-body">
              {line.quantity}× {TIER_NAMES[line.unit]}
            </span>
            <span className="text-on-surface">{formatEur(line.totalCents)}</span>
          </div>
        ))}
        <div className="mt-1 flex justify-between border-t border-outline-variant pt-1 font-label text-label-md text-on-surface">
          <span>Total (EUR)</span>
          <span>{formatEur(totalCents)}</span>
        </div>
      </div>
      {kind === 'external' && (
        <p className="font-body text-[12px] text-on-surface-muted">
          Not a tax document. Operational billing statement in EUR.
        </p>
      )}
    </section>
  )
}
