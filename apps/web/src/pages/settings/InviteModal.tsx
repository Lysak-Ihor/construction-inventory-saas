import { useState } from 'react'
import { SelectField, TextField } from '../../components/Field'
import { FormModal } from '../../components/Modal'
import { useApp, useWorkspace } from '../../context/useApp'
import { inviteProblem } from '../../domain/company'
import { ROLE_NAMES } from '../../domain/permissions'
import type { Role } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'

/** The role that can do the least comes first, so nobody gets more by accident. */
const ROLES: Role[] = ['foreman', 'equipment_manager', 'pm', 'admin']

export function InviteModal({ onClose }: { onClose: () => void }) {
  const { data, now, dispatch } = useApp()
  const { company } = useWorkspace()
  const isDesktop = useIsDesktop()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('foreman')
  const [submitted, setSubmitted] = useState(false)
  const problem = inviteProblem(data, company.id, email, now)

  const submit = () => {
    setSubmitted(true)
    if (problem) return
    dispatch({ type: 'member/invite', email, role })
    onClose()
  }

  return (
    <FormModal
      title="Invite Team Member"
      submitLabel={isDesktop ? 'Send Invitation' : 'Send Invite'}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField
        label="Work Email"
        type="email"
        autoComplete="off"
        placeholder="colleague@nordbau.de"
        value={email}
        onChange={setEmail}
        error={(submitted && problem) || undefined}
      />
      <SelectField
        label="Assigned Role"
        options={ROLES.map((value) => ({ value, label: ROLE_NAMES[value] }))}
        value={role}
        onChange={setRole}
      />
    </FormModal>
  )
}
