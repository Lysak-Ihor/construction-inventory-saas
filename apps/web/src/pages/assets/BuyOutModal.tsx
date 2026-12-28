import { useState } from 'react'
import { TextField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import { parseMoney, toMoneyInput } from '../../domain/money'
import type { Asset } from '../../domain/types'

/** Ends a lease by buying the machine. Starts with the price from the lease. */
export function BuyOutModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { dispatch } = useApp()
  const { acquisition } = asset
  const [price, setPrice] = useState(
    acquisition.type === 'lease' ? toMoneyInput(acquisition.buyoutCents) : '',
  )
  const [submitted, setSubmitted] = useState(false)
  const priceCents = parseMoney(price)
  const isValid = priceCents !== null && priceCents >= 0

  const submit = () => {
    setSubmitted(true)
    if (!isValid) return
    dispatch({ type: 'asset/buyOut', assetId: asset.id, priceCents })
    onClose()
  }

  return (
    <FormModal
      title={`Buy Out ${asset.number}`}
      submitLabel="Buy Out Lease"
      onSubmit={submit}
      onClose={onClose}
    >
      <p className="font-body text-body-sm text-on-surface-body">
        The amount is posted to the ledger as an expense today, monthly payments stop, and the
        acquisition type becomes Purchase. This cannot be undone.
      </p>
      <TextField
        label="Buyout Amount (EUR)"
        placeholder="e.g. 38,000.00"
        inputMode="decimal"
        value={price}
        onChange={setPrice}
        error={submitted && !isValid ? 'Enter an amount such as 38,000.00.' : undefined}
        numeric
      />
    </FormModal>
  )
}
