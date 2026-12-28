import { createFileRoute, Link } from '@tanstack/react-router'

/** Public route: visible without signing in. */
export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  const { auth } = Route.useRouteContext()
  return (
    <section>
      <h1>Equipment Platform</h1>
      <p>Reserve, price and invoice construction equipment, and see what each asset earns.</p>
      {auth.isAuthenticated ? (
        <Link to="/dashboard">Go to your dashboard</Link>
      ) : (
        <Link to="/login" search={{ redirect: '/dashboard' }}>
          Sign in or create an account
        </Link>
      )}
    </section>
  )
}
