import { Fragment, useState } from 'react'
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useApp } from '../../context/useApp'
import { FirstCompanyPage } from '../../pages/FirstCompanyPage'
import { Toast } from '../Toast'

/** Everything behind sign-in. Visitors go to the login page and come back afterwards. */
export function RequireSession() {
  const { data, workspace } = useApp()
  const location = useLocation()
  const isSignedIn = data.currentUserId !== null
  const [startedSignedIn] = useState(isSignedIn)

  if (!isSignedIn) {
    // After signing out, the next user starts on the first page and not on the last user's.
    const from = startedSignedIn ? null : location.pathname + location.search
    return <Navigate to="/login" replace state={{ from }} />
  }
  if (!workspace) return <FirstCompanyPage />
  return (
    <>
      {/* The key starts every page afresh when another company opens. */}
      <Fragment key={workspace.company.id}>
        <Outlet />
      </Fragment>
      <Toast />
      <ScrollRestoration />
    </>
  )
}
