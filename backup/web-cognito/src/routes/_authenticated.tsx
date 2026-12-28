import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

/** Pathless layout: every route under src/routes/_authenticated/ requires a signed-in user. */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  component: () => <Outlet />,
})
