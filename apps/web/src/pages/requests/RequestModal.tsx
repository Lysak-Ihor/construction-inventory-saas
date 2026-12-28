import { Modal } from '../../components/Modal'
import { useWorkspace } from '../../context/useApp'
import { RequestForm } from './RequestForm'
import type { RequestFormValues } from './requestValues'

interface RequestModalProps {
  initial?: Partial<RequestFormValues>
  onClose: () => void
}

/** The request form for every page other than Requests, which has it beside the queue. */
export function RequestModal({ initial, onClose }: RequestModalProps) {
  const { company } = useWorkspace()
  return (
    <Modal title="Create Equipment Request" onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-sm text-on-surface-muted">
          Whole-hour boundaries in {company.timeZone}. Archived assets excluded.
        </p>
        <RequestForm initial={initial} onSubmitted={onClose} />
      </div>
    </Modal>
  )
}
