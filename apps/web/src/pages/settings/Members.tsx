import { Button } from '../../components/Button'
import { type Column, DataTable } from '../../components/DataTable'
import { Select } from '../../components/Field'
import { useApp } from '../../context/useApp'
import type { Member } from '../../context/workspace'
import { isLastAdmin } from '../../domain/company'
import { can, ROLE_NAMES } from '../../domain/permissions'
import type { Role } from '../../domain/types'

const ROLE_OPTIONS = (Object.keys(ROLE_NAMES) as Role[]).map((value) => ({
  value,
  label: ROLE_NAMES[value],
}))

interface MembersProps {
  members: Member[]
  onChangeRole: (member: Member, role: Role) => void
  onRemove: (member: Member) => void
}

export function MemberTable({ members, onChangeRole, onRemove }: MembersProps) {
  const columns: Column<Member>[] = [
    {
      id: 'member',
      header: 'Member',
      render: ({ user }) => (
        <>
          <p className="font-body text-body-md font-medium text-on-surface">{user.name}</p>
          <p className="font-body text-body-sm text-on-surface-muted">{user.email}</p>
        </>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      render: (member) => <RoleSelect member={member} onChange={onChangeRole} />,
    },
    {
      id: 'visibility',
      header: 'Financial Visibility',
      className: 'font-body text-body-sm text-on-surface-body',
      render: ({ role }) =>
        can(role, 'finance.view') ? (
          visibleTo(role)
        ) : (
          <span className="text-danger">Hidden (No rates, prices, invoices, or financials)</span>
        ),
    },
    {
      id: 'action',
      header: 'Action',
      alignEnd: true,
      render: (member) => <RemoveButton member={member} onRemove={onRemove} />,
    },
  ]
  return (
    <DataTable
      label="Company members"
      title={
        <div className="flex items-center justify-between border-b border-outline-variant bg-surface-subtle px-gutter-md py-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Company Members ({members.length})
          </h2>
          <span className="font-body text-body-sm text-on-surface-body">
            Last-Admin guard active
          </span>
        </div>
      }
      columns={columns}
      rows={members}
      rowKey={({ id }) => id}
      empty="No members."
    />
  )
}

export function MemberCards({ members, onChangeRole, onRemove }: MembersProps) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-md text-on-surface">
        Company Members ({members.length})
      </h2>
      {members.map((member) => (
        <article
          key={member.id}
          className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="min-w-0">
              <p className="truncate font-title text-title-md text-on-surface">
                {member.user.name}
              </p>
              <p className="truncate font-body text-body-sm text-on-surface-muted">
                {member.user.email}
              </p>
            </div>
            <RemoveButton member={member} onRemove={onRemove} />
          </div>
          <div className="flex flex-col gap-gutter-xs border-t border-outline-variant pt-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-body">Role</span>
              <RoleSelect member={member} onChange={onChangeRole} />
            </div>
            {can(member.role, 'finance.view') ? (
              <p className="font-body text-body-sm text-on-surface-body">
                Visibility: {visibleTo(member.role)}
              </p>
            ) : (
              <p className="font-body text-body-sm text-danger">
                Visibility: Hidden (No rates, prices, or financials)
              </p>
            )}
          </div>
        </article>
      ))}
    </section>
  )
}

function visibleTo(role: Role): string {
  return can(role, 'company.manage')
    ? 'Full (Rates, Invoices, Ledgers, Users)'
    : 'Rates, Invoices, Ledgers'
}

interface RoleSelectProps {
  member: Member
  onChange: (member: Member, role: Role) => void
}

function RoleSelect({ member, onChange }: RoleSelectProps) {
  return (
    <Select
      aria-label={`Role for ${member.user.name}`}
      size="row"
      options={ROLE_OPTIONS}
      value={member.role}
      onChange={(role) => onChange(member, role)}
    />
  )
}

interface RemoveButtonProps {
  member: Member
  onRemove: (member: Member) => void
}

function RemoveButton({ member, onRemove }: RemoveButtonProps) {
  const { data } = useApp()
  if (isLastAdmin(data, member.id)) {
    return (
      <Button variant="muted" size="row" disabled title="Last Admin cannot be removed">
        Last Admin
      </Button>
    )
  }
  return (
    <Button
      variant="destructive"
      size="row"
      aria-label={`Remove ${member.user.name}`}
      onClick={() => onRemove(member)}
    >
      Remove
    </Button>
  )
}
