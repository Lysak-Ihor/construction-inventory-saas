import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { MobileTabBar } from './MobileTabBar'
import { Sidebar } from './Sidebar'

/** The frame around every page: a sidebar on desktop, a tab bar on phones. */
export function AppShell({ children = <Outlet /> }: { children?: ReactNode }) {
  const isDesktop = useIsDesktop()
  if (!isDesktop) {
    return (
      <div className="pb-20">
        {children}
        <MobileTabBar />
      </div>
    )
  }
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
