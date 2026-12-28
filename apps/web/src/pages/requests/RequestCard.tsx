import { Link } from 'react-router'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Card'
import { classNames } from '../../components/classNames'
import { KindBadge, RequestBadge } from '../../components/StatusBadge'
import { useWorkspace } from '../../context/useApp'
import { formatEur } from '../../domain/money'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import type { RequestRow } from './requestRows'

export interface RequestCardProps {
  row: RequestRow
  onApprove: () => void
  onDecline: () => void
  onCancel: () => void
}

/** One request with the actions the user may take on it. */
export function RequestCard(props: RequestCardProps) {
  const { conflict } = props.row
  const isDesktop = useIsDesktop()
  return (
    <article
      className={classNames(
        'flex flex-col gap-gutter-sm rounded-md border bg-surface p-gutter-md',
        conflict ? 'border-danger' : 'border-outline-variant',
      )}
    >
      {isDesktop ? <DesktopContent {...props} /> : <PhoneContent {...props} />}
    </article>
  )
}

function DesktopContent({ row, onApprove, onDecline, onCancel }: RequestCardProps) {
  const { request, customer, job, priceCents, conflict, canCancel } = row
  const { can } = useWorkspace()
  const isPending = request.status === 'pending'
  const canDecide = isPending && can('requests.decide')
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div>
          <div className="flex items-center gap-gutter-sm">
            <Tags row={row} />
          </div>
          <p className="mt-1 font-body text-body-md font-medium text-on-surface">
            <AssetName row={row} />
          </p>
          <p className="font-body text-body-sm text-on-surface-muted">
            {customer.name} · {job.name}
          </p>
        </div>
        <div className="text-right">
          {priceCents !== null && (
            <p className="font-headline text-headline-sm text-on-surface tabular-nums">
              {formatEur(priceCents)}
            </p>
          )}
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">{row.period}</p>
        </div>
      </div>
      <Explanation row={row} />
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-variant pt-gutter-sm">
        <span className="font-body text-body-sm text-on-surface-muted">
          Requested by {row.requesterWithRole}
        </span>
        {isPending ? (
          <div className="ml-auto flex items-center gap-gutter-sm">
            {canCancel && (
              <Button
                variant={canDecide ? 'tertiary' : 'destructive'}
                size="sm"
                aria-label={`Cancel ${request.number}`}
                onClick={onCancel}
              >
                {canDecide ? 'Cancel' : 'Cancel Request'}
              </Button>
            )}
            {canDecide && (
              <>
                <Button variant="destructive" size="sm" onClick={onDecline}>
                  {conflict ? 'Decline with Reason' : 'Decline'}
                </Button>
                <Button size="md" disabled={conflict !== null} onClick={onApprove}>
                  Approve Request
                </Button>
              </>
            )}
          </div>
        ) : (
          <Decision row={row} />
        )}
      </div>
    </>
  )
}

function PhoneContent({ row, onApprove, onDecline, onCancel }: RequestCardProps) {
  const { request, customer, job, priceCents, conflict, canCancel } = row
  const { can } = useWorkspace()
  const isPending = request.status === 'pending'
  const canDecide = isPending && can('requests.decide')
  return (
    <>
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Tags row={row} />
        </div>
        {priceCents !== null && (
          <span className="font-headline text-headline-sm text-on-surface tabular-nums">
            {formatEur(priceCents)}
          </span>
        )}
      </div>
      <div>
        <p className="font-title text-title-md text-on-surface">
          <AssetName row={row} />
        </p>
        <p className="font-body text-body-sm text-on-surface-muted">
          {customer.name} · {job.name}
        </p>
        <p className="mt-1 font-body text-body-sm text-on-surface-body tabular-nums">
          {row.period} · By {row.requester}
        </p>
      </div>
      <Explanation row={row} />
      {canDecide && (
        <div className="grid grid-cols-2 gap-gutter-sm border-t border-outline-variant pt-gutter-sm">
          <Button variant="destructive" size="touch" onClick={onDecline}>
            Decline
          </Button>
          <Button size="touch" disabled={conflict !== null} onClick={onApprove}>
            Approve
          </Button>
        </div>
      )}
      {canCancel && (
        <Button
          variant={canDecide ? 'tertiary' : 'destructive'}
          size={canDecide ? 'row' : 'touch'}
          aria-label={`Cancel ${request.number}`}
          onClick={onCancel}
        >
          Cancel Request
        </Button>
      )}
      {!isPending && (
        <div className="border-t border-outline-variant pt-gutter-sm">
          <Decision row={row} />
        </div>
      )}
    </>
  )
}

function Tags({ row: { request, customer, conflict } }: { row: RequestRow }) {
  return (
    <>
      <span className="font-label text-label-lg text-primary tabular-nums">{request.number}</span>
      {conflict ? (
        <Badge tone="danger">Conflict</Badge>
      ) : (
        <>
          <RequestBadge status={request.status} />
          <KindBadge kind={customer.kind} />
        </>
      )}
    </>
  )
}

function AssetName({ row: { asset } }: { row: RequestRow }) {
  return (
    <Link to={`/assets/${asset.id}`} className="hover:underline">
      {asset.number} · {asset.name}
    </Link>
  )
}

/** Why it cannot be approved, or why it was declined or failed. */
function Explanation({ row: { request, conflict } }: { row: RequestRow }) {
  if (conflict) {
    return (
      <Alert tone="danger" icon="error">
        {conflict}
      </Alert>
    )
  }
  if (!request.reason) return null
  return (
    <Alert tone="neutral" icon="info">
      {request.reason}
    </Alert>
  )
}

function Decision({ row: { request, decision, reservation } }: { row: RequestRow }) {
  return (
    <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
      {reservation && (
        <>
          <Link
            to={`/reservations?selected=${reservation.number}`}
            className="font-label text-label-md text-primary hover:underline"
          >
            {reservation.number}
          </Link>
          {' · '}
        </>
      )}
      {request.status === 'approved' ? 'Approved by ' : ''}
      {decision}
    </span>
  )
}
