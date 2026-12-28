import { useState } from 'react'
import { Button } from '../../components/Button'
import { TextField } from '../../components/Field'
import { Form } from '../../components/Form'
import { Modal, ModalFooter } from '../../components/Modal'
import { ActiveBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import { assetTypeNameProblem } from '../../domain/assets'
import type { AssetType } from '../../domain/types'

/** Add, rename and deactivate the company's asset types. */
export function ManageTypesModal({ onClose }: { onClose: () => void }) {
  const { dispatch } = useApp()
  const { assetTypes } = useWorkspace()

  return (
    <Modal title="Manage Asset Types" onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <NameForm
          label="New Type"
          submitLabel="Add"
          onSave={(name) => dispatch({ type: 'assetType/add', name })}
        />
        <ul className="flex flex-col divide-y divide-outline-variant rounded border border-outline-variant">
          {assetTypes.map((type) => (
            <TypeRow key={type.id} type={type} />
          ))}
        </ul>
        <p className="font-body text-body-sm text-on-surface-muted">
          An inactive type stays on its assets but cannot be chosen for new ones.
        </p>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  )
}

function TypeRow({ type }: { type: AssetType }) {
  const { dispatch } = useApp()
  const [isRenaming, setIsRenaming] = useState(false)

  if (isRenaming) {
    return (
      <li className="p-gutter-sm">
        <NameForm
          label={`New name for ${type.name}`}
          submitLabel="Save"
          type={type}
          onSave={(name) => {
            dispatch({ type: 'assetType/rename', typeId: type.id, name })
            setIsRenaming(false)
          }}
        />
      </li>
    )
  }
  return (
    <li className="flex items-center gap-gutter-sm p-gutter-sm">
      <span className="min-w-0 flex-1 truncate font-body text-body-md text-on-surface">
        {type.name}
      </span>
      {!type.active && <ActiveBadge active={false} />}
      <Button variant="secondary" size="row" onClick={() => setIsRenaming(true)}>
        Rename
      </Button>
      <Button
        variant="muted"
        size="row"
        onClick={() =>
          dispatch({ type: 'assetType/setActive', typeId: type.id, active: !type.active })
        }
      >
        {type.active ? 'Deactivate' : 'Activate'}
      </Button>
    </li>
  )
}

interface NameFormProps {
  label: string
  submitLabel: string
  /** The type that gets a new name. */
  type?: AssetType
  onSave: (name: string) => void
}

function NameForm({ label, submitLabel, type, onSave }: NameFormProps) {
  const { data } = useApp()
  const { company } = useWorkspace()
  const [name, setName] = useState(type?.name ?? '')
  const [submitted, setSubmitted] = useState(false)
  const problem = assetTypeNameProblem(data, company.id, name, type?.id)

  const submit = () => {
    setSubmitted(problem !== null)
    if (problem) return
    onSave(name)
    setName('')
  }

  return (
    <Form onSubmit={submit} className="flex items-end gap-gutter-sm">
      <div className="min-w-0 flex-1">
        <TextField
          label={label}
          placeholder="e.g. Telehandler"
          autoFocus={type !== undefined}
          value={name}
          onChange={setName}
          error={(submitted && problem) || undefined}
        />
      </div>
      <Button type="submit" variant="secondary">
        {submitLabel}
      </Button>
    </Form>
  )
}
