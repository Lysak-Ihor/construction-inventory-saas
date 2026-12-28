import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../components/Button'
import { Form } from '../../components/Form'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { shortCompanyName } from '../../components/shell/navigation'
import { useApp, useWorkspace } from '../../context/useApp'
import { type AssetInput, newAssetId } from '../../domain/assets'
import { localDate } from '../../domain/time'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { usePageTitle } from '../../hooks/usePageTitle'
import { emptyAssetForm } from './assetForm'
import { AssetFormFields } from './AssetFormFields'
import { ManageTypesModal } from './ManageTypesModal'
import { useAssetForm } from './useAssetForm'

const PAGE_TITLE = 'Add / Edit Asset'

/** A page of its own without the sidebar, so nothing distracts from the form. */
export function CreateAssetPage() {
  const { data, now, dispatch } = useApp()
  const { assetTypes, company } = useWorkspace()
  const isDesktop = useIsDesktop()
  const navigate = useNavigate()
  const [isManagingTypes, setIsManagingTypes] = useState(false)
  const form = useAssetForm(() =>
    emptyAssetForm(
      assetTypes.find(({ active }) => active)?.id ?? '',
      localDate(now, company.timeZone),
    ),
  )

  const save = (input: AssetInput) => {
    const assetId = newAssetId(data, input.number)
    dispatch({ type: 'asset/create', assetId, input })
    navigate(`/assets/${assetId}`, { replace: true })
  }

  return (
    <>
      <Form
        onSubmit={() => form.submit(save)}
        className="flex min-h-screen flex-col max-md:pb-24"
      >
        {isDesktop ? (
          <DesktopHeader />
        ) : (
          <MobileHeader
            title="Add New Asset"
            tabTitle={PAGE_TITLE}
            subtitle={`${shortCompanyName(company.name)} · Currency: EUR`}
            back={{ to: '/assets', label: 'Back to Asset Catalog' }}
            action={
              <span className="shrink-0 rounded border border-outline-variant bg-surface-subtle px-gutter-sm py-1 font-label text-label-sm text-on-surface-body">
                Draft
              </span>
            }
          />
        )}
        <main className="mx-auto w-full max-w-md p-gutter-md md:max-w-3xl md:p-gutter-lg">
          <AssetFormFields form={form} onManageTypes={() => setIsManagingTypes(true)} />
        </main>
        {!isDesktop && (
          <footer className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md items-center gap-gutter-sm border-t border-outline-variant bg-surface px-gutter-md py-gutter-sm *:flex-1">
            <ButtonLink variant="secondary" size="xl" to="/assets">
              Cancel
            </ButtonLink>
            <Button type="submit" size="xl">
              Save Asset
            </Button>
          </footer>
        )}
      </Form>
      {isManagingTypes && <ManageTypesModal onClose={() => setIsManagingTypes(false)} />}
    </>
  )
}

function DesktopHeader() {
  const { company } = useWorkspace()
  usePageTitle(PAGE_TITLE)
  return (
    <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface px-gutter-lg py-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <ButtonLink variant="secondary" size="sm" icon="arrow_back" to="/assets">
          Back to Catalog
        </ButtonLink>
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Add New Asset</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            {company.name} · Currency: EUR
          </p>
        </div>
      </div>
      <div className="flex items-center gap-gutter-sm">
        <ButtonLink variant="secondary" to="/assets">
          Cancel
        </ButtonLink>
        <Button type="submit">Save Asset</Button>
      </div>
    </header>
  )
}
