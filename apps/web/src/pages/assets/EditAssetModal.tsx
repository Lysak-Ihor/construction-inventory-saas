import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { FormModal, Modal } from '../../components/Modal'
import { useApp, useWorkspace } from '../../context/useApp'
import type { Asset } from '../../domain/types'
import { AssetFormFields } from './AssetFormFields'
import { assetToForm } from './assetForm'
import { ManageTypesModal } from './ManageTypesModal'
import { useAssetForm } from './useAssetForm'

/** `/assets/:assetId/edit`: a dialog over the asset page, so the address can be shared. */
export function EditAssetModal() {
  const { assetId = '' } = useParams()
  const { can, findAsset } = useWorkspace()
  const { search } = useLocation()
  const navigate = useNavigate()
  const asset = findAsset(assetId)
  const close = () =>
    navigate({ pathname: `/assets/${assetId}`, search }, { replace: true, preventScrollReset: true })

  if (!asset) return null
  if (!can('assets.manage')) {
    return (
      <Modal title="Access Restricted" onClose={close}>
        <EmptyState
          bare
          icon="lock"
          tone="danger"
          title="Your role cannot edit assets"
          text="Only Admins and Equipment Managers can add or edit assets."
        />
      </Modal>
    )
  }
  return <EditForm asset={asset} onClose={close} />
}

function EditForm({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { dispatch } = useApp()
  const [isManagingTypes, setIsManagingTypes] = useState(false)
  const form = useAssetForm(() => assetToForm(asset), asset.id)
  return (
    <>
      <FormModal
        wide
        title={`Edit ${asset.number}`}
        submitLabel="Save Asset"
        onSubmit={() =>
          form.submit((input) => {
            dispatch({ type: 'asset/update', assetId: asset.id, input })
            onClose()
          })
        }
        onClose={onClose}
      >
        <AssetFormFields form={form} isEditing onManageTypes={() => setIsManagingTypes(true)} />
      </FormModal>
      {/* Outside the form, because this dialog has forms of its own. */}
      {isManagingTypes && <ManageTypesModal onClose={() => setIsManagingTypes(false)} />}
    </>
  )
}
