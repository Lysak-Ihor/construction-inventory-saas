import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { safeReturnPath } from '../../config'

/**
 * OAuth redirect target registered in Cognito. <AuthProvider> has already
 * exchanged the authorization code (PKCE) before the router renders; this page
 * only sends the user back to where they started.
 */
export const Route = createFileRoute('/auth/callback')({
  component: CallbackPage,
})

function CallbackPage() {
  const { auth } = Route.useRouteContext()
  const router = useRouter()

  useEffect(() => {
    if (auth.isAuthenticated) {
      const state = auth.user?.state as { returnTo?: unknown } | undefined
      router.history.replace(safeReturnPath(state?.returnTo))
    }
  }, [auth.isAuthenticated, auth.user, router])

  if (auth.error) {
    return (
      <>
        <p className="error">Sign-in failed: {auth.error.message}</p>
        <Link to="/">Back to home</Link>
      </>
    )
  }
  if (!auth.isAuthenticated) {
    return (
      <>
        <p>No sign-in in progress.</p>
        <Link to="/login" search={{ redirect: '/dashboard' }}>
          Sign in
        </Link>
      </>
    )
  }
  return <p>Signing you in…</p>
}
