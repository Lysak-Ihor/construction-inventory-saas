import { useState } from 'react'
import { CheckboxChip, SelectField, TextAreaField, TextField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp } from '../../context/useApp'
import type { CustomerInput } from '../../domain/directory'
import type { CustomerRow } from './directoryRows'

interface CustomerModalProps {
  /** Left out for a new customer. */
  row?: CustomerRow
  onClose: () => void
}

export function CustomerModal({ row, onClose }: CustomerModalProps) {
  const { dispatch } = useApp()
  const customer = row?.customer
  const [input, setInput] = useState<CustomerInput>({
    name: customer?.name ?? '',
    kind: customer?.kind ?? 'external',
    contact: customer?.contact ?? '',
  })
  const [active, setActive] = useState(customer?.active ?? true)
  const [submitted, setSubmitted] = useState(false)
  const change = (changes: Partial<CustomerInput>) => setInput({ ...input, ...changes })

  const submit = () => {
    setSubmitted(true)
    if (!input.name.trim()) return
    if (customer) {
      const customerId = customer.id
      if (active !== customer.active) dispatch({ type: 'customer/setActive', customerId, active })
      dispatch({ type: 'customer/update', customerId, input })
    } else {
      dispatch({ type: 'customer/create', input })
    }
    onClose()
  }

  return (
    <FormModal
      title={customer ? 'Edit Customer' : 'Add Customer'}
      submitLabel={customer ? 'Save Customer' : 'Add Customer'}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField
        label="Name *"
        placeholder="e.g. Hessen Tiefbau GmbH"
        value={input.name}
        onChange={(name) => change({ name })}
        error={submitted && !input.name.trim() ? 'Enter a name.' : undefined}
      />
      <SelectField
        label="Internal or External *"
        options={[
          { value: 'external', label: 'External (another company)' },
          { value: 'internal', label: 'Internal (own division)' },
        ]}
        value={input.kind}
        onChange={(kind) => change({ kind })}
        disabled={row?.isKindLocked}
        hint={
          row?.isKindLocked
            ? 'Fixed, because this customer has reservations.'
            : 'Decides how its invoices and income are counted. Fixed after the first reservation.'
        }
      />
      <TextAreaField
        label="Contact Details"
        placeholder="Name, phone, email"
        rows={2}
        value={input.contact}
        onChange={(contact) => change({ contact })}
      />
      {customer && (
        <CheckboxChip
          fullWidth
          label="Active: can be chosen for new requests"
          checked={active}
          onChange={setActive}
        />
      )}
    </FormModal>
  )
}
