import { useState } from 'react'
import { useApp, useWorkspace } from '../../context/useApp'
import type { AssetInput } from '../../domain/assets'
import { type AssetFormValues, checkAssetForm } from './assetForm'

/** State and checks of the asset form, shared by the create page and the edit modal. */
export function useAssetForm(initial: () => AssetFormValues, assetId?: string) {
  const { data } = useApp()
  const { company } = useWorkspace()
  const [values, setValues] = useState(initial)
  const [submitted, setSubmitted] = useState(false)
  const { input, errors } = checkAssetForm(values, data, company.id, assetId)

  return {
    values,
    /** Hidden until the first attempt to save. */
    errors: submitted ? errors : {},
    change: (changes: Partial<AssetFormValues>) => setValues({ ...values, ...changes }),
    submit: (save: (input: AssetInput) => void) => {
      setSubmitted(true)
      if (Object.keys(errors).length === 0) save(input)
    },
  }
}

export type AssetFormState = ReturnType<typeof useAssetForm>
