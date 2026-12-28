import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

interface Me {
  sub: string
  email: string | null
}

type MeState = { status: 'loading' } | { status: 'ok'; me: Me } | { status: 'error'; message: string }

/** Private route: calls the API with the Cognito access token. */
export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
})

function DashboardPage() {
  const { auth } = Route.useRouteContext()
  const accessToken = auth.user?.access_token
  const [state, setState] = useState<MeState>({ status: 'loading' })

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    fetch('/api/me', { headers: { Authorization: `Bearer ${accessToken}` }, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`GET /api/me returned HTTP ${response.status}`)
        setState({ status: 'ok', me: (await response.json()) as Me })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
      })
    return () => controller.abort()
  }, [accessToken])

  return (
    <section>
      <h1>Dashboard</h1>
      <p>This page is only reachable when signed in.</p>
      <h2>
        <code>GET /api/me</code>
      </h2>
      {state.status === 'loading' && <p>Loading…</p>}
      {state.status === 'error' && <p className="error">{state.message}</p>}
      {state.status === 'ok' && (
        <dl>
          <dt>Subject</dt>
          <dd>
            <code>{state.me.sub}</code>
          </dd>
          <dt>Email</dt>
          <dd>{state.me.email ?? '—'}</dd>
        </dl>
      )}
    </section>
  )
}
