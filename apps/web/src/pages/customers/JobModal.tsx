import { useState } from 'react'
import { CheckboxChip, TextField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import { jobNameProblem } from '../../domain/directory'
import type { Customer, Job } from '../../domain/types'

interface JobModalProps {
  customer: Customer
  /** Left out for a new job. */
  job?: Job
  onClose: () => void
}

export function JobModal({ customer, job, onClose }: JobModalProps) {
  const { data, dispatch } = useApp()
  const [name, setName] = useState(job?.name ?? '')
  const [active, setActive] = useState(job?.active ?? true)
  const [submitted, setSubmitted] = useState(false)
  const problem = jobNameProblem(data, customer.id, name, job?.id)

  const submit = () => {
    setSubmitted(true)
    if (problem) return
    if (job) {
      if (active !== job.active) dispatch({ type: 'job/setActive', jobId: job.id, active })
      if (name.trim() !== job.name) dispatch({ type: 'job/rename', jobId: job.id, name })
    } else {
      dispatch({ type: 'job/create', customerId: customer.id, name })
    }
    onClose()
  }

  return (
    <FormModal
      title={job ? 'Edit Job' : 'Add Job'}
      submitLabel={job ? 'Save Job' : 'Add Job'}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField
        label="Job Name *"
        placeholder="e.g. Hanau Rail Underpass"
        value={name}
        onChange={setName}
        error={(submitted && problem) || undefined}
        hint={`For ${customer.name}.`}
      />
      {job && (
        <CheckboxChip
          fullWidth
          label="Active: can be chosen for new requests"
          checked={active}
          onChange={setActive}
        />
      )}
    </FormModal>
  )
}
