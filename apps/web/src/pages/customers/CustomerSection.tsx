import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { ActiveBadge, KindBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import type { Job } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import type { BookingGroup, CustomerRow, JobRow } from './directoryRows'

interface CustomerSectionProps {
  row: CustomerRow
  onEdit: () => void
  onAddJob: () => void
  onEditJob: (job: Job) => void
}

/** A customer with its jobs. Foremen can look but not change anything. */
export function CustomerSection({ row, onEdit, onAddJob, onEditJob }: CustomerSectionProps) {
  const { can } = useWorkspace()
  const { customer, jobs } = row
  const canManage = can('customers.manage')
  const headerProps = { row, canManage, onEdit, onAddJob }
  return (
    <section
      id={customer.id}
      aria-label={customer.name}
      className="scroll-mt-20 overflow-hidden rounded-md border border-outline-variant bg-surface md:scroll-mt-gutter-lg"
    >
      {useIsDesktop() ? <Header {...headerProps} /> : <PhoneHeader {...headerProps} />}
      <div className="divide-y divide-outline-variant">
        {jobs.map((jobRow) => (
          <JobLine
            key={jobRow.job.id}
            row={jobRow}
            onEdit={canManage ? () => onEditJob(jobRow.job) : undefined}
          />
        ))}
        {jobs.length === 0 && (
          <p className="p-gutter-sm font-body text-body-sm text-on-surface-muted md:px-gutter-md">
            {canManage ? 'No jobs yet. Requests need one.' : 'No active jobs.'}
          </p>
        )}
      </div>
    </section>
  )
}

interface HeaderProps {
  row: CustomerRow
  canManage: boolean
  onEdit: () => void
  onAddJob: () => void
}

function Header({ row: { customer, isKindLocked }, canManage, onEdit, onAddJob }: HeaderProps) {
  const { dispatch } = useApp()
  const { id: customerId, active } = customer
  return (
    <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface-subtle p-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-on-surface">
          <EditableName name={customer.name} onEdit={canManage ? onEdit : undefined} />
        </h2>
        <KindBadge kind={customer.kind} locked={isKindLocked} />
        <ActiveBadge active={active} />
      </div>
      {canManage && (
        <div className="flex items-center gap-gutter-sm">
          <Button variant="secondary" size="xs" onClick={onAddJob}>
            + Add Job
          </Button>
          <Button
            variant="muted"
            size="xs"
            onClick={() =>
              dispatch({ type: 'customer/setActive', customerId, active: !active })
            }
          >
            {active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      )}
    </div>
  )
}

function PhoneHeader({
  row: { customer, isKindLocked },
  canManage,
  onEdit,
  onAddJob,
}: HeaderProps) {
  return (
    <div className="flex items-start justify-between gap-gutter-sm border-b border-outline-variant bg-surface-subtle p-gutter-md">
      <div>
        <h2 className="font-title text-title-md text-on-surface">
          <EditableName name={customer.name} onEdit={canManage ? onEdit : undefined} />
        </h2>
        <div className="mt-1 flex items-center gap-1.5">
          <KindBadge kind={customer.kind} size="xs" locked={isKindLocked} />
          <ActiveBadge active={customer.active} size="xs" />
        </div>
      </div>
      {canManage && (
        <Button variant="secondary" size="row" onClick={onAddJob}>
          + Job
        </Button>
      )}
    </div>
  )
}

function JobLine({ row: { job, bookings }, onEdit }: { row: JobRow; onEdit?: () => void }) {
  const { can } = useWorkspace()
  const isDesktop = useIsDesktop()
  const name = <EditableName name={job.name} onEdit={onEdit} />
  const summary =
    bookings.length > 0 ? (
      <Bookings groups={bookings} isShort={!isDesktop} />
    ) : can('bookings.viewAll') ? (
      '0 active reservations'
    ) : (
      'No reservations of yours'
    )

  if (!isDesktop) {
    return (
      <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm">
        <div className="min-w-0">
          <p className="font-body text-body-sm font-medium text-on-surface">{name}</p>
          <p className="font-body text-[12px] text-on-surface-muted tabular-nums">{summary}</p>
        </div>
        <ActiveBadge active={job.active} size="xs" />
      </div>
    )
  }
  return (
    <div className="flex items-center justify-between px-gutter-md py-gutter-sm">
      <div>
        <p className="font-body text-body-md font-medium text-on-surface">{name}</p>
        <p className="font-body text-body-sm text-on-surface-muted">
          {job.active ? 'Active' : 'Inactive'} · {summary}
        </p>
      </div>
      <ActiveBadge active={job.active} />
    </div>
  )
}

/** Opens the record for editing. Without `onEdit` it is only text. */
function EditableName({ name, onEdit }: { name: string; onEdit?: () => void }): ReactNode {
  if (!onEdit) return name
  return (
    <button type="button" title="Edit" onClick={onEdit} className="text-left hover:underline">
      {name}
    </button>
  )
}

/** "1 On Site reservation (RES-2041) · 2 Pending requests (REQ-812, REQ-815)" */
function Bookings({ groups, isShort }: { groups: BookingGroup[]; isShort: boolean }) {
  return groups.map(({ label, shortLabel, records }, index) => (
    <Fragment key={shortLabel}>
      {index > 0 && ' · '}
      {isShort ? shortLabel : label} (
      {records.map(({ number, to }, position) => (
        <Fragment key={number}>
          {position > 0 && ', '}
          <Link to={to} className="hover:underline">
            {number}
          </Link>
        </Fragment>
      ))}
      )
    </Fragment>
  ))
}
