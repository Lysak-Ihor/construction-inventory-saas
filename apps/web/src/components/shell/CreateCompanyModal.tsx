import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useApp } from '../../context/useApp'
import { CompanyFields } from '../CompanyFields'
import { FormModal } from '../Modal'
import { browserTimeZone } from '../timeZones'

export function CreateCompanyModal({ onClose }: { onClose: () => void }) {
  const { dispatch } = useApp()
  const navigate = useNavigate()
  const [input, setInput] = useState({ name: '', timeZone: browserTimeZone() })
  const [submitted, setSubmitted] = useState(false)

  const submit = () => {
    setSubmitted(true)
    if (!input.name.trim()) return
    dispatch({ type: 'company/create', input })
    navigate('/assets')
  }

  return (
    <FormModal
      title="Create Company"
      submitLabel="Create Company"
      onSubmit={submit}
      onClose={onClose}
    >
      <CompanyFields
        input={input}
        onChange={setInput}
        showErrors={submitted}
        hint="You become its first Admin. The currency is EUR."
      />
    </FormModal>
  )
}
