import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
import type { AuthContextProps } from 'react-oidc-context'
import { cognitoLogoutUrl, type AppConfig } from '../config'

export interface RouterContext {
  auth: AuthContextProps
  config: AppConfig
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

function RootLayout() {
  const { auth, config } = Route.useRouteContext()

  async function signOut() {
    await auth.removeUser()
    window.location.assign(cognitoLogoutUrl(config))
  }

  return (
    <>
      <header className="header">
        <strong>Equipment Platform</strong>
        <nav>
          <Link to="/" activeOptions={{ exact: true }}>
            Home
          </Link>
          <Link to="/dashboard">Dashboard</Link>
        </nav>
        <div className="session">
          {auth.isAuthenticated ? (
            <>
              <span>{auth.user?.profile.email}</span>
              <button type="button" onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <Link to="/login" search={{ redirect: '/dashboard' }}>
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  )
}
