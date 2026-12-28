import { useState } from 'react'
import { Button } from '../../components/Button'
import { CompanyFields } from '../../components/CompanyFields'
import { Form } from '../../components/Form'
import { useApp, useWorkspace } from '../../context/useApp'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { SettingsCard } from './SettingsCard'

export function CompanySettings() {
  const { dispatch } = useApp()
  const { name, timeZone } = useWorkspace().company
  const isDesktop = useIsDesktop()
  const [input, setInput] = useState({ name, timeZone })
  const [submitted, setSubmitted] = useState(false)

  const submit = () => {
    setSubmitted(true)
    if (input.name.trim()) dispatch({ type: 'company/update', input })
  }

  return (
    <SettingsCard title="Company Settings">
      <Form onSubmit={submit} className="flex flex-col gap-gutter-sm">
        <CompanyFields input={input} onChange={setInput} showErrors={submitted} />
        <div className="flex justify-end pt-gutter-xs">
          <Button type="submit" size={isDesktop ? 'lg' : 'xl'} fullWidth={!isDesktop}>
            Save Settings
          </Button>
        </div>
      </Form>
    </SettingsCard>
  )
}
