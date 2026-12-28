import type { Workspace } from '../../context/workspace'
import { isKindLocked } from '../../domain/directory'
import type { AppData, Customer, Job } from '../../domain/types'

export interface CustomerRow {
  customer: Customer
  /** Internal or external can no longer change. */
  isKindLocked: boolean
  /** Active ones first. */
  jobs: JobRow[]
}

export interface JobRow {
  job: Job
  /** Only the groups that have something in them. */
  bookings: BookingGroup[]
}

/** The open reservations or pending requests of a job. */
export interface BookingGroup {
  /** "1 On Site reservation" */
  label: string
  /** "1 On Site", for phones. */
  shortLabel: string
  records: { number: string; to: string }[]
}

export function customerRows(data: AppData, workspace: Workspace): CustomerRow[] {
  return workspace.customers.map((customer) => ({
    customer,
    isKindLocked: isKindLocked(data, customer.id),
    jobs: workspace.jobs
      .filter(({ customerId }) => customerId === customer.id)
      .sort((a, b) => Number(b.active) - Number(a.active))
      .map((job) => ({ job, bookings: bookingGroups(workspace, job) })),
  }))
}

function bookingGroups({ reservations, requests }: Workspace, job: Job): BookingGroup[] {
  const inState = (state: string) =>
    reservations
      .filter((reservation) => reservation.jobId === job.id && reservation.state === state)
      .map(({ number }) => ({ number, to: `/reservations?selected=${number}` }))
  const pending = requests
    .filter(({ jobId, status }) => jobId === job.id && status === 'pending')
    .map(({ number }) => ({ number, to: '/requests' }))
  return [
    { name: 'On Site', noun: ' reservation', records: inState('on_site') },
    { name: 'Reserved', noun: '', records: inState('reserved') },
    { name: 'Pending', noun: ' request', records: pending },
  ].flatMap(({ name, noun, records }) => {
    if (records.length === 0) return []
    const shortLabel = `${records.length} ${name}`
    return { shortLabel, label: shortLabel + noun + (noun && records.length > 1 ? 's' : ''), records }
  })
}
