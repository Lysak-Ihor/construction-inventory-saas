import { ButtonLink } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import type { IconName } from '../components/Icon'
import { MobileHeader } from '../components/shell/MobileHeader'
import { PageHeader } from '../components/shell/PageHeader'
import { useWorkspace } from '../context/useApp'
import type { Permission } from '../domain/permissions'
import { useIsDesktop } from '../hooks/useMediaQuery'

interface StatePageProps {
  heading: string
  icon: IconName
  title: string
  text: string
  tone?: 'neutral' | 'danger'
}

/** A whole page that says why there is nothing to show, with a way back to the catalog. */
function StatePage({ heading, ...state }: StatePageProps) {
  const isDesktop = useIsDesktop()
  return (
    <>
      {isDesktop ? <PageHeader title={heading} crumb={heading} /> : <MobileHeader title={heading} />}
      <main className="mx-auto w-full max-w-7xl p-gutter-md md:p-gutter-lg">
        <EmptyState {...state} action={<ButtonLink to="/assets">Back to Assets</ButtonLink>} />
      </main>
    </>
  )
}

export function NotFoundPage() {
  return (
    <StatePage
      heading="Page Not Found"
      icon="search"
      title="There is nothing at this address"
      text="The link may be wrong, or the page may have moved."
    />
  )
}

export function AssetNotFoundPage() {
  const { company } = useWorkspace()
  return (
    <StatePage
      heading="Asset Not Found"
      icon="search"
      title="This asset does not exist"
      text={`There is no such asset at ${company.name}. It may belong to another of your companies, or it was deleted.`}
    />
  )
}

const REASONS: Partial<Record<Permission, string>> = {
  'finance.view':
    'Rates, prices, invoices and ledgers are hidden from Foremen. Ask an Admin if you need access.',
  'company.manage': 'Only Admins can manage users and company settings.',
  'assets.manage': 'Only Admins and Equipment Managers can add or edit assets.',
}

export function ForbiddenPage({ permission }: { permission: Permission }) {
  return (
    <StatePage
      heading="Access Restricted"
      icon="lock"
      title="Your role cannot open this page"
      text={REASONS[permission] ?? 'Ask an Admin if you need access.'}
      tone="danger"
    />
  )
}
