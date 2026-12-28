import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { Button } from '../components/Button'
import { AuthLayout } from '../components/shell/AuthLayout'
import { usePageTitle } from '../hooks/usePageTitle'

/** The last resort when a page crashes. */
export function ErrorPage() {
  const error = useRouteError()
  useEffect(() => console.error(error), [error])
  usePageTitle('Something Went Wrong')

  const reset = () => {
    window.sessionStorage.clear()
    window.location.assign('/')
  }

  return (
    <AuthLayout>
      <section className="flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Something went wrong</h1>
          <p className="mt-gutter-xs font-body text-body-sm text-on-surface-muted">
            Reload the page first. If that does not help, reset the demo: this deletes everything you
            changed and starts again with the sample data.
          </p>
        </div>
        <div className="flex gap-gutter-sm">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Button variant="destructive" onClick={reset}>
            Reset Demo Data
          </Button>
        </div>
      </section>
    </AuthLayout>
  )
}
