import { type ReactNode, useCallback, useRef, useState } from 'react'
import { useWorkspace } from '../../context/useApp'
import { useDismiss } from '../../hooks/useDismiss'
import { usePageTitle } from '../../hooks/usePageTitle'
import { classNames } from '../classNames'
import { IconButton, IconLink } from '../Button'
import { MobileMenu } from './MobileMenu'
import { shortCompanyName } from './navigation'

interface MobileHeaderProps {
  title: string
  /** For the browser tab, when it differs from the title. */
  tabTitle?: string
  /** The small line above the title. Company, currency and time zone unless given. */
  subtitle?: ReactNode
  /** Shows a back arrow instead of the menu button. */
  back?: { to: string; label: string }
  /** On the right. */
  action?: ReactNode
}

/** The phone header of every page. It stays at the top, with the menu below it when open. */
export function MobileHeader({ title, tabTitle, subtitle, back, action }: MobileHeaderProps) {
  const { company } = useWorkspace()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const closeMenu = useCallback(() => setIsMenuOpen(false), [])
  useDismiss(ref, isMenuOpen, closeMenu)
  usePageTitle(tabTitle ?? title)

  return (
    <div
      ref={ref}
      className={classNames('sticky top-0 z-20', isMenuOpen && 'max-h-dvh overflow-y-auto')}
    >
      <header className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant bg-surface px-gutter-md py-gutter-sm">
        <div className="flex min-w-0 items-center gap-gutter-sm">
          {back ? (
            <IconLink icon="arrow_back" label={back.label} to={back.to} />
          ) : (
            <IconButton
              icon="menu"
              label="Navigation menu"
              bordered
              large
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            />
          )}
          <div className="min-w-0">
            <div className="truncate font-label text-label-sm text-on-surface-muted tabular-nums">
              {subtitle ?? `${shortCompanyName(company.name)} · EUR · ${company.timeZone}`}
            </div>
            <h1 className="truncate font-headline text-headline-sm text-on-surface">{title}</h1>
          </div>
        </div>
        {action}
      </header>
      {isMenuOpen && <MobileMenu onNavigate={closeMenu} />}
    </div>
  )
}
