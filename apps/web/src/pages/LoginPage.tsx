import { type ReactNode, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from '../components/Button'
import { Alert } from '../components/Card'
import { classNames } from '../components/classNames'
import { EmptyState } from '../components/EmptyState'
import { TextField } from '../components/Field'
import { Form } from '../components/Form'
import { AuthLayout } from '../components/shell/AuthLayout'
import { browserTimeZone } from '../components/timeZones'
import { useApp } from '../context/useApp'
import { digestPassword, passwordProblem } from '../data/password'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../data/seed'
import { findUserByEmail } from '../domain/company'
import { ROLE_NAMES } from '../domain/permissions'
import type { Company, Invite } from '../domain/types'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { usePageTitle } from '../hooks/usePageTitle'

type Tab = 'signIn' | 'signUp'

interface Invitation {
  invite: Invite
  company: Company
}

/** Sign in and sign up. `?invite=<id>` opens an invitation. */
export function LoginPage() {
  const { data, now } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inviteId = searchParams.get('invite')
  const invitation = findInvitation(data, inviteId)
  const [tab, setTab] = useState<Tab>(inviteId ? 'signUp' : 'signIn')
  const [isDone, setIsDone] = useState(false)
  usePageTitle('Sign In & Onboarding')

  // An invitation also opens while someone is signed in, so they can see whom it is for.
  if (data.currentUserId !== null && (isDone || !inviteId)) {
    const from = (location.state as { from?: string | null } | null)?.from
    return <Navigate to={from ?? '/assets'} replace />
  }

  if (inviteId && !isDone && (!invitation || invitation.invite.expiresAt <= now)) {
    return (
      <AuthLayout>
        <InvitationProblem
          companyName={invitation?.company.name}
          onContinue={() => {
            setTab('signIn')
            navigate('/login', { replace: true })
          }}
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div
        role="tablist"
        aria-label="Authentication flow"
        className="grid grid-cols-2 border-b border-outline-variant bg-surface-subtle"
      >
        <TabButton isSelected={tab === 'signIn'} onClick={() => setTab('signIn')}>
          Sign In
        </TabButton>
        <TabButton isSelected={tab === 'signUp'} onClick={() => setTab('signUp')}>
          Sign Up
        </TabButton>
      </div>
      {tab === 'signIn' ? (
        <SignIn onDone={() => setIsDone(true)} onSignUp={() => setTab('signUp')} />
      ) : (
        <SignUp
          invitation={invitation}
          onDone={() => setIsDone(true)}
          onSignIn={() => setTab('signIn')}
        />
      )}
    </AuthLayout>
  )
}

function findInvitation(
  { invites, companies }: { invites: Invite[]; companies: Company[] },
  inviteId: string | null,
): Invitation | null {
  const invite = invites.find(({ id }) => id === inviteId)
  const company = companies.find(({ id }) => id === invite?.companyId)
  return invite && company ? { invite, company } : null
}

function InvitationProblem({
  companyName,
  onContinue,
}: {
  companyName?: string
  onContinue: () => void
}) {
  return (
    <EmptyState
      bare
      tone="danger"
      icon="schedule"
      title={companyName ? 'This invitation has expired' : 'This invitation is no longer valid'}
      text={
        companyName
          ? `Invitations are open for 7 days. Ask an Admin of ${companyName} to send you a new one.`
          : 'It was already used, or an Admin revoked it. If you joined already, just sign in.'
      }
      action={<Button onClick={onContinue}>Go to Sign In</Button>}
    />
  )
}

interface TabButtonProps {
  isSelected: boolean
  onClick: () => void
  children: ReactNode
}

function TabButton({ isSelected, onClick, children }: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      onClick={onClick}
      className={classNames(
        'px-gutter-sm py-gutter-sm font-label text-label-md',
        isSelected
          ? 'border-b-2 border-primary bg-surface text-primary'
          : 'text-on-surface-body hover:text-on-surface',
      )}
    >
      {children}
    </button>
  )
}

function SignIn({ onDone, onSignUp }: { onDone: () => void; onSignUp: () => void }) {
  const { data, dispatch } = useApp()
  const isDesktop = useIsDesktop()
  const [email, setEmail] = useState(DEMO_EMAIL)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [error, setError] = useState<string>()
  const [forgot, setForgot] = useState(false)

  const submit = async () => {
    try {
      const user = findUserByEmail(data, email)
      if (!user || user.passwordDigest !== (await digestPassword(password))) {
        setError('The email or password is wrong.')
        return
      }
      dispatch({ type: 'session/start', userId: user.id })
      onDone()
    } catch (problem) {
      setError((problem as Error).message)
    }
  }

  return (
    <Panel
      title="Sign in to your workspace"
      text="Access your company's equipment catalog, reservations, and ledgers."
      question="New to EquipLedger?"
      answer="Create an account"
      onAnswer={onSignUp}
      onSubmit={submit}
    >
      <TextField
        type="email"
        label="Work Email"
        placeholder="name@company.de"
        autoComplete="username"
        value={email}
        onChange={setEmail}
        size={isDesktop ? 'md' : 'touch'}
      />
      <TextField
        type="password"
        label="Password"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        error={error}
        size={isDesktop ? 'md' : 'touch'}
        action={
          <button
            type="button"
            onClick={() => setForgot(true)}
            className="font-label text-label-md text-primary hover:underline max-md:text-label-sm"
          >
            Forgot password?
          </button>
        }
      />
      {forgot && (
        <Alert tone="neutral" icon="info" live>
          Reset emails are not part of this demo. Every demo account has the password{' '}
          <strong className="whitespace-nowrap">{DEMO_PASSWORD}</strong>.
        </Alert>
      )}
      <Button type="submit" fullWidth size={isDesktop ? 'lg' : 'xl'}>
        Sign In
      </Button>
    </Panel>
  )
}

interface SignUpProps {
  invitation: Invitation | null
  onDone: () => void
  onSignIn: () => void
}

function SignUp({ invitation, onDone, onSignIn }: SignUpProps) {
  const { data, dispatch } = useApp()
  const isDesktop = useIsDesktop()
  const [name, setName] = useState('')
  const [email, setEmail] = useState(invitation?.invite.email ?? '')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [failure, setFailure] = useState<string>()
  const size = isDesktop ? 'md' : 'touch'

  const errors = {
    name: name.trim() ? null : 'Enter your name.',
    email: !/^\S+@\S+\.\S+$/.test(email.trim())
      ? 'Enter a valid email address.'
      : findUserByEmail(data, email)
        ? 'There is already an account with this email.'
        : null,
    password: passwordProblem(password),
  }
  const shown = (error: string | null) => (submitted && error) || undefined

  const submit = async () => {
    setSubmitted(true)
    if (Object.values(errors).some(Boolean)) return
    try {
      const passwordDigest = await digestPassword(password)
      const input = { name, email, passwordDigest, timeZone: browserTimeZone() }
      dispatch({ type: 'session/signUp', input })
      onDone()
    } catch (problem) {
      setFailure((problem as Error).message)
    }
  }

  const defaultText = isDesktop
    ? "A default company workspace (EUR) is created for you automatically. You can rename it in Settings, create additional companies, or switch to any company you're invited to."
    : 'A default company workspace (EUR) is created automatically. Rename it in Settings, create more, or switch to invited companies.'

  return (
    <Panel
      title="Create your account"
      text={
        invitation
          ? `You are invited to join ${invitation.company.name} as ${ROLE_NAMES[invitation.invite.role]}.`
          : defaultText
      }
      question="Already have an account?"
      answer="Sign in"
      onAnswer={onSignIn}
      onSubmit={submit}
    >
      <TextField
        label="Full Name"
        placeholder="e.g. Lukas Weber"
        autoComplete="name"
        value={name}
        onChange={setName}
        error={shown(errors.name)}
        size={size}
      />
      <TextField
        type="email"
        label="Work Email"
        placeholder="name@company.de"
        autoComplete="username"
        value={email}
        onChange={setEmail}
        error={shown(errors.email)}
        hint={invitation ? 'The invitation is for this address.' : undefined}
        readOnly={Boolean(invitation)}
        size={size}
      />
      <TextField
        type="password"
        label="Password"
        placeholder="Minimum 12 characters"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        error={shown(errors.password)}
        hint="Must include uppercase, lowercase, number, and symbol."
        size={size}
      />
      {failure && (
        <Alert tone="danger" icon="error" live>
          {failure}
        </Alert>
      )}
      <Button type="submit" fullWidth size={isDesktop ? 'lg' : 'xl'}>
        Create Account
      </Button>
    </Panel>
  )
}

interface PanelProps {
  title: string
  text: string
  /** Leads to the other tab. */
  question: string
  answer: string
  onAnswer: () => void
  onSubmit: () => void
  children: ReactNode
}

function Panel({ title, text, question, answer, onAnswer, onSubmit, children }: PanelProps) {
  return (
    <section role="tabpanel" className="flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-sm text-on-surface md:text-headline-md">
          {title}
        </h1>
        <p className="mt-gutter-xs font-body text-body-sm text-on-surface-muted">{text}</p>
      </div>
      <Form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        {children}
      </Form>
      <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm font-body text-body-sm text-on-surface-muted">
        <span>{question}</span>
        <button
          type="button"
          onClick={onAnswer}
          className="font-label text-label-md text-primary hover:underline"
        >
          {answer}
        </button>
      </div>
    </section>
  )
}
