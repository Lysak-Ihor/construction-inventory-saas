import { useState } from 'react'
import { Outlet, useParams } from 'react-router'
import { useApp, useWorkspace } from '../../context/useApp'
import type { Asset } from '../../domain/types'
import { pagingOf, useListView } from '../../hooks/useListView'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { RequestModal } from '../requests/RequestModal'
import { AssetNotFoundPage } from '../StatePages'
import { AssetDetail, type AssetDialog } from './AssetDetail'
import { AssetDetailPhone } from './AssetDetailPhone'
import { assetDetails } from './assetDetails'
import { BuyOutModal } from './BuyOutModal'
import { LedgerEntryModal } from './LedgerEntryModal'
import { MaintenanceModal } from './MaintenanceModal'
import { RetireAssetModal } from './RetireAssetModal'

/** One machine: what it is, what it earns and costs, and who has booked it. */
export function AssetPage() {
  const { assetId = '' } = useParams()
  const asset = useWorkspace().findAsset(assetId)
  // The key closes dialogs when a link leads from one asset to another.
  return asset ? <OpenAsset key={asset.id} asset={asset} /> : <AssetNotFoundPage />
}

function OpenAsset({ asset }: { asset: Asset }) {
  const { data, now } = useApp()
  const workspace = useWorkspace()
  const isDesktop = useIsDesktop()
  const [dialog, setDialog] = useState<AssetDialog | null>(null)
  const details = assetDetails(data, workspace, asset, now)
  const paging = pagingOf(useListView({ page: '1' }), details.money?.ledger ?? [])
  const close = () => setDialog(null)

  const Detail = isDesktop ? AssetDetail : AssetDetailPhone
  return (
    <>
      <Detail details={details} paging={paging} openDialog={setDialog} />
      {dialog === 'request' && <RequestModal initial={{ assetId: asset.id }} onClose={close} />}
      {dialog === 'maintenance' && <MaintenanceModal details={details} onClose={close} />}
      {dialog === 'entry' && <LedgerEntryModal asset={asset} onClose={close} />}
      {dialog === 'buyout' && <BuyOutModal asset={asset} onClose={close} />}
      {dialog === 'retire' && <RetireAssetModal details={details} onClose={close} />}
      {/* The edit dialog has its own address. */}
      <Outlet />
    </>
  )
}
