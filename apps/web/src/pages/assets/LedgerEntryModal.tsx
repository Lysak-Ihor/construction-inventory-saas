import { useState } from 'react'
import { type Option, SelectField, TextAreaField, TextField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import { parseMoney } from '../../domain/money'
import type { Asset, LedgerLine } from '../../domain/types'

/** What can be entered by hand. Bookings post their income themselves. */
const LINES = {
  maintenance: { kind: 'expense', category: 'maintenance' },
  parts: { kind: 'expense', category: 'parts' },
  labor: { kind: 'expense', category: 'labor' },
  financing: { kind: 'expense', category: 'financing' },
  other: { kind: 'expense', category: 'other' },
  internal: { kind: 'income', category: 'internal' },
  external: { kind: 'income', category: 'external' },
} satisfies Record<string, LedgerLine>

type LineId = keyof typeof LINES

const LINE_OPTIONS: Option<LineId>[] = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'parts', label: 'Parts' },
  { value: 'labor', label: 'Labor' },
  { value: 'financing', label: 'Financing / Lease' },
  { value: 'other', label: 'Other / Correcting Entry' },
  { value: 'internal', label: 'Income · Internal' },
  { value: 'external', label: 'Income · External' },
]

/** Adds a line to the ledger. A mistake is fixed by one more entry, never by a change. */
export function LedgerEntryModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { dispatch } = useApp()
  const [line, setLine] = useState<LineId>('maintenance')
  const [amount, setAmount] = useState('')
  const [comment, setComment] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const amountCents = parseMoney(amount)

  const submit = () => {
    setSubmitted(true)
    if (!amountCents || !comment.trim()) return
    dispatch({
      type: 'ledger/addManual',
      assetId: asset.id,
      input: { ...LINES[line], amountCents, comment },
    })
    onClose()
  }

  return (
    <FormModal
      title="Post Expense / Correcting Entry"
      submitLabel="Post Entry"
      onSubmit={submit}
      onClose={onClose}
    >
      <SelectField label="Category" options={LINE_OPTIONS} value={line} onChange={setLine} />
      <TextField
        label="Amount (EUR)"
        placeholder="-250.00 or 450.00"
        value={amount}
        onChange={setAmount}
        hint="Negative amounts allowed for correcting entries."
        error={submitted && !amountCents ? amountProblem(amountCents) : undefined}
        numeric
      />
      <TextAreaField
        label="Comment (Required)"
        placeholder="Reason for expense or correction..."
        rows={2}
        value={comment}
        onChange={setComment}
        error={submitted && !comment.trim() ? 'Enter a comment.' : undefined}
      />
    </FormModal>
  )
}

function amountProblem(cents: number | null): string {
  return cents === 0 ? 'Enter an amount other than zero.' : 'Enter an amount such as 450.00.'
}
