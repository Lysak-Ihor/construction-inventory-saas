import { Button } from '../../components/Button'
import { useApp, useWorkspace } from '../../context/useApp'
import { inviteDaysLeft } from '../../domain/company'
import { ROLE_NAMES } from '../../domain/permissions'
import type { Invite } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { SettingsCard } from './SettingsCard'

export function Invitations() {
  const { invites } = useWorkspace()
  return (
    <SettingsCard title={`Pending Invitations (${invites.length})`}>
      {invites.map((invite) => (
        <InviteRow key={invite.id} invite={invite} />
      ))}
      {invites.length === 0 && (
        <p className="font-body text-body-sm text-on-surface-muted">
          Nobody has an open invitation.
        </p>
      )}
    </SettingsCard>
  )
}

function InviteRow({ invite: { id, email, role, expiresAt } }: { invite: Invite }) {
  const { now, dispatch } = useApp()
  const isDesktop = useIsDesktop()
  const daysLeft = inviteDaysLeft(expiresAt, now)
  const days = isDesktop ? (daysLeft === 1 ? '1 day' : `${daysLeft} days`) : `${daysLeft}d`
  return (
    <div className="flex items-center justify-between gap-gutter-sm rounded border border-outline-variant bg-surface-base p-gutter-sm">
      <div className="min-w-0">
        <p className="truncate font-body text-body-md font-medium text-on-surface">{email}</p>
        <p className="font-body text-body-sm text-on-surface-muted">
          {isDesktop && 'Role: '}
          {ROLE_NAMES[role]} ·{' '}
          {daysLeft > 0 ? `Expires in ${days}` : <span className="text-danger">Expired</span>}
        </p>
      </div>
      <div className="flex shrink-0 gap-gutter-xs">
        {daysLeft <= 0 && (
          <Button
            variant="secondary"
            size="row"
            aria-label={`Resend the invitation of ${email}`}
            onClick={() => dispatch({ type: 'invite/resend', inviteId: id })}
          >
            Resend
          </Button>
        )}
        <Button
          variant="destructive"
          size="row"
          aria-label={`Revoke the invitation of ${email}`}
          onClick={() => dispatch({ type: 'invite/revoke', inviteId: id })}
        >
          Revoke
        </Button>
      </div>
    </div>
  )
}
