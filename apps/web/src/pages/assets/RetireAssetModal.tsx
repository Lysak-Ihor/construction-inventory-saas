import { useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { Modal, ModalFooter } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import type { AssetDetails } from './assetDetails'

interface RetireAssetModalProps {
  details: AssetDetails
  onClose: () => void
}

/** Archives an asset, or deletes one that was never used. Says why when neither is possible. */
export function RetireAssetModal({ details, onClose }: RetireAssetModalProps) {
  const { asset, archiveProblem, hasHistory } = details
  const { dispatch } = useApp()
  const navigate = useNavigate()

  if (archiveProblem) {
    return (
      <Modal title={`${asset.number} Is Still Booked`} onClose={onClose}>
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface-body">{archiveProblem}.</p>
          <ModalFooter>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </ModalFooter>
        </div>
      </Modal>
    )
  }
  return (
    <ConfirmModal
      title={hasHistory ? `Archive ${asset.number}?` : `Delete ${asset.number}?`}
      confirmLabel={hasHistory ? 'Archive Asset' : 'Delete Asset'}
      onConfirm={() => {
        dispatch({ type: 'asset/retire', assetId: asset.id })
        if (!hasHistory) navigate('/assets', { replace: true })
      }}
      onClose={onClose}
    >
      {hasHistory ? (
        <p>
          It leaves the catalog and can no longer be requested. Its invoices and ledger stay. An
          archived asset cannot be restored.
        </p>
      ) : (
        <p>Nothing was ever recorded for this asset, so it is deleted for good.</p>
      )}
    </ConfirmModal>
  )
}
