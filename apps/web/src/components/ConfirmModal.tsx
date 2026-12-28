import type { ReactNode } from 'react'
import { Button } from './Button'
import { Modal, ModalFooter } from './Modal'

interface ConfirmModalProps {
  /** The question, such as "Archive EX-12?" */
  title: string
  confirmLabel: string
  /** Say what stays, when "Cancel" could be read as the action itself. */
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
  /** What will happen, and what cannot be undone. */
  children: ReactNode
}

/** Asks before something that cannot be undone. The focus starts on the safe button. */
export function ConfirmModal({
  title,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
  children,
}: ConfirmModalProps) {
  return (
    <Modal alert title={title} onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-body">
          {children}
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  )
}
