import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { PageHeader, TimeZoneNote } from '../../components/shell/PageHeader'
import { useApp, useWorkspace } from '../../context/useApp'
import type { Customer, Job } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { CustomerModal } from './CustomerModal'
import { CustomerSection } from './CustomerSection'
import { type CustomerRow, customerRows } from './directoryRows'
import { JobModal } from './JobModal'

type Dialog =
  | { type: 'customer'; row?: CustomerRow }
  | { type: 'job'; customer: Customer; job?: Job }

/** Who the machines work for: internal divisions and external companies, each with its jobs. */
export function CustomersPage() {
  const { data } = useApp()
  const workspace = useWorkspace()
  const isDesktop = useIsDesktop()
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const canManage = workspace.can('customers.manage')
  const rows = customerRows(data, workspace)
  useRevealNew(rows.at(-1)?.customer.id)

  const close = () => setDialog(null)
  const addCustomer = () => setDialog({ type: 'customer' })

  const content = (
    <>
      {rows.map((row) => (
        <CustomerSection
          key={row.customer.id}
          row={row}
          onEdit={() => setDialog({ type: 'customer', row })}
          onAddJob={() => setDialog({ type: 'job', customer: row.customer })}
          onEditJob={(job) => setDialog({ type: 'job', customer: row.customer, job })}
        />
      ))}
      {rows.length === 0 && (
        <EmptyState
          icon="domain"
          title="No customers yet"
          text={
            canManage
              ? 'Add your own division or another company, then its jobs. Every request is made for a job.'
              : 'An Admin, PM or Equipment Manager can add the first one.'
          }
          action={canManage && <Button onClick={addCustomer}>Add Customer</Button>}
        />
      )}
      {dialog?.type === 'customer' && <CustomerModal row={dialog.row} onClose={close} />}
      {dialog?.type === 'job' && (
        <JobModal customer={dialog.customer} job={dialog.job} onClose={close} />
      )}
    </>
  )

  if (!isDesktop) {
    return (
      <>
        <MobileHeader
          title="Customers & Jobs"
          action={
            canManage && (
              <Button size="compact" icon="add" onClick={addCustomer}>
                Customer
              </Button>
            )
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">{content}</main>
      </>
    )
  }
  return (
    <>
      <PageHeader
        title="Customers & Jobs Directory"
        crumb="Customers & Jobs"
        actions={
          <>
            <TimeZoneNote />
            {canManage && (
              <Button icon="add" gap="xs" onClick={addCustomer}>
                Add Customer
              </Button>
            )}
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-gutter-md p-gutter-lg">
        {content}
      </main>
    </>
  )
}

/** New customers are added at the end of the list, which may be below the screen. */
function useRevealNew(lastId: string | undefined) {
  const knownId = useRef(lastId)
  useEffect(() => {
    if (lastId && lastId !== knownId.current) {
      document.getElementById(lastId)?.scrollIntoView({ block: 'nearest' })
    }
    knownId.current = lastId
  }, [lastId])
}
