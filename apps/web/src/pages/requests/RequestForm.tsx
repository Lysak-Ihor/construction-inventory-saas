import { useState } from 'react'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Card'
import { SelectField, TextField } from '../../components/Field'
import { Form } from '../../components/Form'
import { ASSET_STATUS_NAMES, KIND_NAMES } from '../../components/labels'
import { useApp, useWorkspace } from '../../context/useApp'
import { assetStatus } from '../../domain/availability'
import { priceBooking } from '../../domain/pricing'
import { formatPeriod, hoursBetween, nextWholeHour } from '../../domain/time'
import type { Asset } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { PriceBreakdown } from './PriceBreakdown'
import {
  checkRequest,
  emptyRequestForm,
  moveStart,
  type RequestCheck,
  type RequestFormValues,
  toMomentInput,
} from './requestValues'

export interface RequestFormProps {
  /** What is already known, such as the asset of the page it was opened from. */
  initial?: Partial<RequestFormValues>
  onSubmitted: () => void
}

/** Asks for one asset, and says right away if it is free and what it costs. */
export function RequestForm({ initial, onSubmitted }: RequestFormProps) {
  const { now, dispatch } = useApp()
  const { allReservations, assets, can, company, customers, jobs } = useWorkspace()
  const { timeZone } = company
  const isDesktop = useIsDesktop()
  const [values, setValues] = useState(() => ({ ...emptyRequestForm(now, timeZone), ...initial }))
  const [submitted, setSubmitted] = useState(false)

  const asset = assets.find(({ id }) => id === values.assetId)
  const check = checkRequest(values, asset, { reservations: allReservations, timeZone, now })
  const { period, problem, input } = check
  const activeJobs = jobs.filter(
    ({ customerId, active }) => active && customerId === values.customerId,
  )
  const change = (changes: Partial<RequestFormValues>) => setValues({ ...values, ...changes })
  const chooseCustomer = (customerId: string) => {
    const own = jobs.filter((job) => job.active && job.customerId === customerId)
    change({ customerId, jobId: own.length === 1 ? own[0].id : '' })
  }
  const missing = (value: string, message: string) => (submitted && !value ? message : undefined)

  const submit = () => {
    setSubmitted(true)
    if (!input) return
    dispatch({ type: 'request/submit', input })
    onSubmitted()
  }

  const moment = {
    type: 'datetime-local',
    // Whole hours only.
    step: 3600,
    size: 'sm',
    smallLabel: !isDesktop,
    numeric: true,
    'aria-invalid': submitted && problem ? true : undefined,
  } as const

  return (
    <Form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <SelectField
        label="Asset *"
        placeholder="Choose an asset"
        size={isDesktop ? 'md' : 'sm'}
        options={assets
          .filter(({ archivedAt }) => !archivedAt)
          .map((option) => ({
            value: option.id,
            label: `${option.number} · ${option.name} (${ASSET_STATUS_NAMES[assetStatus(option, allReservations)]})`,
          }))}
        value={values.assetId}
        onChange={(assetId) => change({ assetId })}
        error={missing(values.assetId, 'Choose an asset.')}
      />
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 sm:gap-gutter-sm">
        <SelectField
          label="Customer *"
          placeholder="Choose a customer"
          size="sm"
          options={customers
            .filter(({ active }) => active)
            .map(({ id, name, kind }) => ({ value: id, label: `${name} (${KIND_NAMES[kind]})` }))}
          value={values.customerId}
          onChange={chooseCustomer}
          error={missing(values.customerId, 'Choose a customer.')}
        />
        <SelectField
          label="Active Job *"
          placeholder={
            values.customerId && activeJobs.length === 0 ? 'No active jobs' : 'Choose a job'
          }
          size="sm"
          options={activeJobs.map(({ id, name }) => ({ value: id, label: name }))}
          value={values.jobId}
          onChange={(jobId) => change({ jobId })}
          disabled={!values.customerId}
          error={missing(values.jobId, 'Choose a job.')}
        />
      </div>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <TextField
          {...moment}
          label={isDesktop ? 'Start (Whole Hour)' : 'Start (Hour)'}
          min={toMomentInput(nextWholeHour(now), timeZone)}
          value={values.start}
          onChange={(start) => setValues(moveStart(values, start, timeZone))}
          error={missing(values.start, 'Enter the start.')}
        />
        <TextField
          {...moment}
          label={isDesktop ? 'End (Whole Hour)' : 'End (Hour)'}
          min={values.start}
          value={values.end}
          onChange={(end) => change({ end })}
          error={missing(values.end, 'Enter the end.')}
        />
      </div>
      <Availability asset={asset} check={check} />
      {asset && period && period.startAt < period.endAt && can('finance.view') && (
        <PriceBreakdown
          quote={priceBooking(hoursBetween(period.startAt, period.endAt), asset.rates)}
        />
      )}
      <Button type="submit" size={isDesktop ? 'lg' : 'xl'} fullWidth>
        Submit Equipment Request
      </Button>
    </Form>
  )
}

function Availability({ asset, check: { period, problem } }: { asset?: Asset; check: RequestCheck }) {
  const { company } = useWorkspace()
  if (problem) {
    return (
      <Alert tone="danger" icon="error" live>
        {problem}
      </Alert>
    )
  }
  if (!asset || !period) {
    return (
      <Alert tone="neutral" icon="info" live>
        Choose an asset, a start and an end to see if it is free.
      </Alert>
    )
  }
  const { startAt, endAt } = period
  const hours = hoursBetween(startAt, endAt)
  return (
    <Alert tone="success" icon="check_circle" live>
      {asset.number} is available for {formatPeriod(startAt, endAt, company.timeZone)} ({hours}{' '}
      {hours === 1 ? 'hour' : 'hours'})
    </Alert>
  )
}
