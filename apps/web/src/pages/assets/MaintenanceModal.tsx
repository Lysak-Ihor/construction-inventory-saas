import { useState } from 'react'
import { TextAreaField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp, useWorkspace } from '../../context/useApp'
import { formatPeriod } from '../../domain/time'
import type { AssetDetails } from './assetDetails'

interface MaintenanceModalProps {
  details: AssetDetails
  onClose: () => void
}

/** Blocks an asset, and offers to cancel the reservations it can no longer serve. */
export function MaintenanceModal({ details, onClose }: MaintenanceModalProps) {
  const { asset, bookings } = details
  const { dispatch } = useApp()
  const { company, findCustomer, findJob } = useWorkspace()
  const [note, setNote] = useState('')
  const [toCancel, setToCancel] = useState<string[]>([])
  const reserved = bookings
    .map(({ reservation }) => reservation)
    .filter(({ state }) => state === 'reserved')

  const submit = () => {
    for (const { id } of reserved) {
      if (toCancel.includes(id)) dispatch({ type: 'reservation/cancel', reservationId: id })
    }
    dispatch({ type: 'asset/flagMaintenance', assetId: asset.id, note })
    onClose()
  }

  return (
    <FormModal
      title={`Flag ${asset.number} for Maintenance`}
      submitLabel="Flag Maintenance"
      onSubmit={submit}
      onClose={onClose}
    >
      <p className="font-body text-body-sm text-on-surface-body">
        New requests and approvals are blocked until you clear it. A reservation that is on site
        now still runs to its end and is billed in full.
      </p>
      <TextAreaField
        label="Note (Optional)"
        placeholder="e.g. Hydraulic pressure sensor fault"
        rows={2}
        value={note}
        onChange={setNote}
      />
      {reserved.length > 0 && (
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="mb-gutter-xs font-label text-label-md text-on-surface">
            Reservations to cancel
          </legend>
          <p className="font-body text-body-sm text-on-surface-muted">
            These stay reserved unless you select them. A canceled reservation cannot be restored.
          </p>
          {reserved.map(({ id, number, customerId, jobId, startAt, endAt }) => (
            <label
              key={id}
              className="flex cursor-pointer items-start gap-gutter-sm rounded border border-outline-variant p-gutter-sm hover:bg-surface-base"
            >
              <input
                type="checkbox"
                checked={toCancel.includes(id)}
                onChange={({ target }) =>
                  setToCancel(
                    target.checked ? [...toCancel, id] : toCancel.filter((other) => other !== id),
                  )
                }
                className="mt-0.5 rounded border-outline text-primary focus:ring-primary"
              />
              <span className="min-w-0 font-body text-body-sm text-on-surface-body">
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {number}
                </span>{' '}
                · {formatPeriod(startAt, endAt, company.timeZone)}
                <span className="block text-on-surface-muted">
                  {findCustomer(customerId)?.name} · {findJob(jobId)?.name}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </FormModal>
  )
}
