import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useApp, useWorkspace } from '../../context/useApp'
import { useDismiss } from '../../hooks/useDismiss'
import { classNames } from '../classNames'
import { Icon } from '../Icon'
import { SHORT_ROLE_NAMES } from '../roleNames'
import { CreateCompanyModal } from './CreateCompanyModal'

/** The open company, and a menu with the user's other companies. */
export function CompanySwitcher({ showRole = false }: { showRole?: boolean }) {
  const { data, dispatch } = useApp()
  const { company, role, user } = useWorkspace()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(
    ref,
    isOpen,
    useCallback(() => setIsOpen(false), []),
  )

  const companies = data.memberships.flatMap((membership) => {
    const own = data.companies.find(({ id }) => id === membership.companyId)
    return own && membership.userId === user.id ? [{ ...own, role: membership.role }] : []
  })

  const open = (companyId: string) => {
    setIsOpen(false)
    if (companyId === company.id) return
    dispatch({ type: 'company/switch', companyId })
    navigate('/assets')
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={`Company: ${company.name}. Switch company`}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-gutter-sm rounded border border-outline-variant bg-surface-subtle p-gutter-sm text-left transition-colors duration-state-change hover:bg-outline-variant"
      >
        <span className="min-w-0">
          <span className="block truncate font-label text-label-lg text-on-surface">
            {company.name}
          </span>
          <span className="block font-label text-label-sm text-on-surface-body tabular-nums">
            EUR · {company.timeZone}
            {showRole && ` · ${SHORT_ROLE_NAMES[role]}`}
          </span>
        </span>
        <Icon name="unfold_more" className="shrink-0 text-on-surface-muted" />
      </button>

      {isOpen && (
        <div className="absolute inset-x-0 z-30 mt-1 rounded-md border border-outline-variant bg-surface p-gutter-xs">
          {companies.map((own) => {
            const isCurrent = own.id === company.id
            return (
              <button
                key={own.id}
                type="button"
                aria-current={isCurrent || undefined}
                onClick={() => open(own.id)}
                className={classNames(
                  'flex w-full items-center justify-between gap-gutter-sm rounded px-gutter-sm py-gutter-xs text-left',
                  isCurrent
                    ? 'bg-primary-container font-label text-label-md text-on-primary-container'
                    : 'font-body text-body-sm text-on-surface-body hover:bg-surface-subtle',
                )}
              >
                <span className="min-w-0 truncate">{own.name}</span>
                <span
                  className={classNames(
                    'shrink-0 font-label text-label-sm',
                    !isCurrent && 'text-on-surface-muted',
                  )}
                >
                  {SHORT_ROLE_NAMES[own.role]}
                </span>
              </button>
            )
          })}
          <div className="mt-1 border-t border-outline-variant pt-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                setIsCreating(true)
              }}
              className="flex w-full items-center gap-gutter-xs rounded px-gutter-sm py-gutter-xs text-left font-label text-label-md text-primary hover:bg-surface-subtle"
            >
              <Icon name="add" size={16} />
              Create Company
            </button>
          </div>
        </div>
      )}
      {isCreating && <CreateCompanyModal onClose={() => setIsCreating(false)} />}
    </div>
  )
}
