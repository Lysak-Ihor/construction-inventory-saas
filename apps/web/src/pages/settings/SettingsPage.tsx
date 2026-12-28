import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { PageHeader } from '../../components/shell/PageHeader'
import { useApp, useWorkspace } from '../../context/useApp'
import type { Member } from '../../context/workspace'
import { isLastAdmin } from '../../domain/company'
import { ROLE_NAMES } from '../../domain/permissions'
import type { Role } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { CompanySettings } from './CompanySettings'
import { Invitations } from './Invitations'
import { InviteModal } from './InviteModal'
import { MemberCards, MemberTable } from './Members'

type Dialog =
  | { type: 'invite' }
  | { type: 'remove'; member: Member }
  | { type: 'stepDown'; member: Member; role: Role }

/** Who belongs to the company, who is invited, and the company's name and time zone. */
export function SettingsPage() {
  const { data, dispatch } = useApp()
  const { company, members, user } = useWorkspace()
  const isDesktop = useIsDesktop()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const close = () => setDialog(null)
  const invite = () => setDialog({ type: 'invite' })
  const remove = (member: Member) => setDialog({ type: 'remove', member })

  const changeRole = (member: Member, role: Role) => {
    // Admins who give up their own role cannot take it back. The last one is refused anyway.
    if (member.userId === user.id && !isLastAdmin(data, member.id)) {
      setDialog({ type: 'stepDown', member, role })
    } else {
      dispatch({ type: 'member/changeRole', membershipId: member.id, role })
    }
  }

  const openDialog = (
    <>
      {dialog?.type === 'invite' && <InviteModal onClose={close} />}
      {dialog?.type === 'remove' && (
        <RemoveModal
          member={dialog.member}
          onConfirm={() => {
            dispatch({ type: 'member/remove', membershipId: dialog.member.id })
            if (dialog.member.userId === user.id) navigate('/assets')
          }}
          onClose={close}
        />
      )}
      {dialog?.type === 'stepDown' && (
        <ConfirmModal
          title="Give up your Admin role?"
          confirmLabel={`Become ${ROLE_NAMES[dialog.role]}`}
          onConfirm={() => {
            const { member, role } = dialog
            dispatch({ type: 'member/changeRole', membershipId: member.id, role })
            navigate('/assets')
          }}
          onClose={close}
        >
          <p>
            You will no longer manage the members and settings of {company.name}. Only another
            Admin can give you the role back.
          </p>
        </ConfirmModal>
      )}
    </>
  )

  if (!isDesktop) {
    return (
      <>
        <MobileHeader
          title="Users & Settings"
          action={
            <Button size="sm" icon="person_add" onClick={invite}>
              Invite
            </Button>
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm">
            <Badge tone="primary" square>
              Admin Only
            </Badge>
            <span className="font-body text-body-sm text-on-surface-body">
              Last-Admin guard active
            </span>
          </div>
          <MemberCards members={members} onChangeRole={changeRole} onRemove={remove} />
          <Invitations />
          <CompanySettings />
        </main>
        {openDialog}
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Users & Company Settings"
        crumb="Users & Settings"
        actions={
          <>
            <Badge tone="primary" size="md" square>
              Admin Only
            </Badge>
            <Button size="md" icon="person_add" onClick={invite}>
              Invite by Email
            </Button>
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-gutter-lg p-gutter-lg">
        <MemberTable members={members} onChangeRole={changeRole} onRemove={remove} />
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2">
          <Invitations />
          <CompanySettings />
        </div>
      </main>
      {openDialog}
    </>
  )
}

interface RemoveModalProps {
  member: Member
  onConfirm: () => void
  onClose: () => void
}

function RemoveModal({ member, onConfirm, onClose }: RemoveModalProps) {
  const { company, user } = useWorkspace()
  const isSelf = member.userId === user.id
  return (
    <ConfirmModal
      title={isSelf ? `Leave ${company.name}?` : `Remove ${member.user.name}?`}
      confirmLabel={isSelf ? 'Leave Company' : 'Remove Member'}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p>
        {isSelf ? 'You lose' : `${member.user.name} loses`} access to {company.name} at once, but
        to no other company. Requests, reservations and ledger entries stay.
      </p>
      <p>
        {isSelf
          ? 'To come back, you need an invitation from another Admin.'
          : 'To bring them back, invite them again.'}
      </p>
    </ConfirmModal>
  )
}
