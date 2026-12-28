import { useState } from 'react'
import { Button } from '../components/Button'
import { CompanyFields } from '../components/CompanyFields'
import { Form } from '../components/Form'
import { AuthLayout } from '../components/shell/AuthLayout'
import { browserTimeZone } from '../components/timeZones'
import { useApp } from '../context/useApp'
import { usePageTitle } from '../hooks/usePageTitle'

/** For a signed-in user who is not a member of any company. */
export function FirstCompanyPage() {
  const { dispatch } = useApp()
  const [input, setInput] = useState({ name: '', timeZone: browserTimeZone() })
  const [submitted, setSubmitted] = useState(false)
  usePageTitle('Create Company')

  const submit = () => {
    setSubmitted(true)
    if (input.name.trim()) dispatch({ type: 'company/create', input })
  }

  return (
    <AuthLayout>
      <section className="flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-sm text-on-surface md:text-headline-md">
            Create a company
          </h1>
          <p className="mt-gutter-xs font-body text-body-sm text-on-surface-muted">
            You are not a member of any company. Create your own, or ask an Admin for an invitation.
          </p>
        </div>
        <Form onSubmit={submit} className="flex flex-col gap-gutter-md">
          <CompanyFields input={input} onChange={setInput} showErrors={submitted} />
          <Button type="submit" fullWidth>
            Create Company
          </Button>
        </Form>
        <div className="flex justify-end border-t border-outline-variant pt-gutter-sm">
          <button
            type="button"
            onClick={() => dispatch({ type: 'session/end' })}
            className="font-label text-label-md text-primary hover:underline"
          >
            Sign Out
          </button>
        </div>
      </section>
    </AuthLayout>
  )
}
