import { useState } from 'react'
import { TextAreaField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import type { BookingRequest } from '../../domain/types'

interface DeclineModalProps {
  request: BookingRequest
  /** Why it cannot be approved, as a start for the reason. */
  conflict: string | null
  onClose: () => void
}

export function DeclineModal({ request, conflict, onClose }: DeclineModalProps) {
  const { dispatch } = useApp()
  const [reason, setReason] = useState(conflict ?? '')
  return (
    <FormModal
      title={`Decline ${request.number}`}
      submitLabel="Decline Request"
      onSubmit={() => {
        dispatch({ type: 'request/decline', requestId: request.id, reason })
        onClose()
      }}
      onClose={onClose}
    >
      <TextAreaField
        label="Reason (Optional)"
        placeholder="e.g. Another crew needs this machine that week"
        hint="Shown to the person who asked."
        rows={2}
        value={reason}
        onChange={setReason}
      />
    </FormModal>
  )
}
