import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { safeReturnPath } from '../config'

/** Auth route: hands the user to the Cognito managed login (sign in, sign up, forgot password). */
export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { redirect: string } => ({
    redirect: safeReturnPath(search.redirect),
  }),
  component: LoginPage,
})

function LoginPage() {
  const { auth } = Route.useRouteContext()
  const { redirect } = Route.useSearch()
  const router = useRouter()
  const started = useRef(false)

  useEffect(() => {
    if (auth.isAuthenticated) {
      router.history.replace(redirect)
      return
    }
    // Guard against React StrictMode running the effect twice.
    if (started.current || auth.activeNavigator) return
    started.current = true
    void auth.signinRedirect({ state: { returnTo: redirect } })
  }, [auth, redirect, router])

  if (auth.error) {
    return <p className="error">Sign-in failed: {auth.error.message}</p>
  }
  return <p>Redirecting to sign-in…</p>
}
