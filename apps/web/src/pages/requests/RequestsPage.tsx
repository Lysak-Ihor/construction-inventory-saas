import { type ReactNode, useState } from 'react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { classNames } from '../../components/classNames'
import { ConfirmModal } from '../../components/ConfirmModal'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { REQUEST_STATUS_NAMES } from '../../components/labels'
import { Pagination } from '../../components/Pagination'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { pendingCount } from '../../components/shell/navigation'
import { PageHeader, SignOutButton, TimeZoneNote } from '../../components/shell/PageHeader'
import { useApp, useWorkspace } from '../../context/useApp'
import type { RequestStatus } from '../../domain/types'
import { pagingOf, useListView } from '../../hooks/useListView'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { DeclineModal } from './DeclineModal'
import { RequestCard } from './RequestCard'
import { RequestForm } from './RequestForm'
import { type RequestRow, requestRows } from './requestRows'

const STATUSES: RequestStatus[] = ['pending', 'approved', 'declined', 'canceled', 'failed']

/** The queue of requests beside the form for a new one. On phones each has its own tab. */
export function RequestsPage() {
  const workspace = useWorkspace()
  const { can, company } = workspace
  const isDesktop = useIsDesktop()
  const view = useListView({ status: 'pending', tab: 'queue', page: '1' })
  const [submittedCount, setSubmittedCount] = useState(0)
  const canDecide = can('requests.decide')
  const isNew = view.state.tab === 'new'

  const form = (
    <RequestForm
      // Starts empty again after each request.
      key={submittedCount}
      onSubmitted={() => {
        setSubmittedCount(submittedCount + 1)
        view.change({ tab: 'queue', status: 'pending' })
      }}
    />
  )
  const queue = (
    <Queue
      status={STATUSES.find((status) => status === view.state.status) ?? 'pending'}
      onStatus={(status) => view.change({ status })}
      pagingFor={(rows) => pagingOf(view, rows)}
    />
  )

  if (!isDesktop) {
    return (
      <>
        <MobileHeader
          title={canDecide ? 'Requests Queue' : 'Requests'}
          action={
            <Button size="sm" icon="add" onClick={() => view.change({ tab: 'new' })}>
              New
            </Button>
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
          <div
            role="tablist"
            aria-label="Requests view"
            className="grid grid-cols-2 gap-1 rounded-md border border-outline-variant bg-surface p-1"
          >
            <Tab isSelected={!isNew} onClick={() => view.change({ tab: 'queue' })}>
              {canDecide ? 'Approval Queue' : 'My Requests'} ({pendingCount(workspace)})
            </Tab>
            <Tab isSelected={isNew} onClick={() => view.change({ tab: 'new' })}>
              New Request
            </Tab>
          </div>
          {isNew ? (
            <FormPanel text={`Whole-hour boundaries in ${company.timeZone}.`}>{form}</FormPanel>
          ) : (
            queue
          )}
        </main>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={canDecide ? 'Requests & Approval Queue' : 'Requests'}
        crumb="Requests"
        actions={
          <>
            <TimeZoneNote />
            <SignOutButton />
          </>
        }
      />
      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-gutter-lg p-gutter-lg lg:grid-cols-12">
        <div className="lg:col-span-7">{queue}</div>
        <FormPanel
          text={`Whole-hour boundaries in ${company.timeZone}. Archived assets excluded.`}
        >
          {form}
        </FormPanel>
      </main>
    </>
  )
}

function Tab({
  isSelected,
  onClick,
  children,
}: {
  isSelected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      onClick={onClick}
      className={classNames(
        'rounded px-gutter-sm py-1.5 font-label text-label-md tabular-nums',
        isSelected
          ? 'bg-primary text-on-primary'
          : 'text-on-surface-body hover:bg-surface-subtle',
      )}
    >
      {children}
    </button>
  )
}

function FormPanel({ text, children }: { text: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-md self-start rounded-md border border-outline-variant bg-surface p-gutter-md max-md:self-stretch md:p-gutter-lg lg:col-span-5">
      <div className="border-b border-outline-variant pb-gutter-sm">
        <h2 className="font-headline text-headline-sm text-on-surface">Create Equipment Request</h2>
        <p className="font-body text-body-sm text-on-surface-muted">{text}</p>
      </div>
      {children}
    </section>
  )
}

interface QueueProps {
  status: RequestStatus
  onStatus: (status: RequestStatus) => void
  pagingFor: (rows: RequestRow[]) => ReturnType<typeof pagingOf<RequestRow>>
}

function Queue({ status, onStatus, pagingFor }: QueueProps) {
  const { dispatch } = useApp()
  const workspace = useWorkspace()
  const isDesktop = useIsDesktop()
  const [open, setOpen] = useState<{ dialog: 'decline' | 'cancel'; row: RequestRow } | null>(null)
  const close = () => setOpen(null)
  const paging = pagingFor(requestRows(workspace, status))

  const canDecide = workspace.can('requests.decide')
  const pending = canDecide
    ? 'Sorted soonest-start-first. Approve converts to a non-editable Reservation.'
    : 'Sorted soonest-start-first. An Admin, PM or Equipment Manager decides.'
  const text = status === 'pending' ? pending : 'Latest decision first.'
  const count = (which: RequestStatus) =>
    workspace.requests.filter((request) => request.status === which).length

  return (
    <section className="flex flex-col gap-gutter-sm md:gap-gutter-md">
      {isDesktop ? (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              {status === 'pending' && canDecide
                ? 'Pending Approval Queue'
                : `${REQUEST_STATUS_NAMES[status]} Requests`}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">{text}</p>
          </div>
          <Badge tone="accent" size="md">
            {count('pending')} Pending
          </Badge>
        </div>
      ) : (
        <p className="font-body text-body-sm text-on-surface-muted">{text}</p>
      )}
      <FilterChips
        label="Status"
        round={!isDesktop}
        chips={STATUSES.map((value) => ({
          value,
          label: `${REQUEST_STATUS_NAMES[value]} (${count(value)})`,
        }))}
        value={status}
        onChange={onStatus}
      />

      <div className="flex flex-col gap-gutter-sm">
        {paging.rows.map((row) => (
          <RequestCard
            key={row.request.id}
            row={row}
            onApprove={() => dispatch({ type: 'request/approve', requestId: row.request.id })}
            onDecline={() => setOpen({ dialog: 'decline', row })}
            onCancel={() => setOpen({ dialog: 'cancel', row })}
          />
        ))}
        {paging.total === 0 && (
          <EmptyState
            icon="pending_actions"
            title={`No ${REQUEST_STATUS_NAMES[status].toLowerCase()} requests`}
            text={
              status === 'pending'
                ? 'New requests appear here as soon as somebody submits one.'
                : 'Nothing to show for this status yet.'
            }
          />
        )}
        {paging.pageCount > 1 && (
          <div className="overflow-hidden rounded-md border border-outline-variant">
            <Pagination paging={paging} noun="requests" variant={isDesktop ? 'simple' : 'phone'} />
          </div>
        )}
      </div>

      {open?.dialog === 'decline' && (
        <DeclineModal request={open.row.request} conflict={open.row.conflict} onClose={close} />
      )}
      {open?.dialog === 'cancel' && (
        <ConfirmModal
          title={`Cancel ${open.row.request.number}?`}
          confirmLabel="Cancel Request"
          cancelLabel="Keep Request"
          onConfirm={() => dispatch({ type: 'request/cancel', requestId: open.row.request.id })}
          onClose={close}
        >
          <p>
            {open.row.asset.number} will not be booked for {open.row.job.name}. To ask again, submit
            a new request.
          </p>
        </ConfirmModal>
      )}
    </section>
  )
}
