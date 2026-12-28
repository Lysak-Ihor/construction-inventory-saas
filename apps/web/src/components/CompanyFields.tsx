import type { CompanyInput } from '../domain/company'
import { SelectField, TextField } from './Field'
import { TIME_ZONES } from './timeZones'

interface CompanyFieldsProps {
  input: CompanyInput
  onChange: (input: CompanyInput) => void
  /** Off until the first attempt to save. */
  showErrors: boolean
  hint?: string
}

/** Name and time zone, for creating a company and for its settings. */
export function CompanyFields({ input, onChange, showErrors, hint }: CompanyFieldsProps) {
  return (
    <>
      <TextField
        label="Company Name"
        placeholder="e.g. Nordbau Tiefbau GmbH"
        value={input.name}
        onChange={(name) => onChange({ ...input, name })}
        error={showErrors && !input.name.trim() ? 'Enter a company name.' : undefined}
        hint={hint}
      />
      <SelectField
        label="Time Zone"
        options={TIME_ZONES}
        value={input.timeZone}
        onChange={(timeZone) => onChange({ ...input, timeZone })}
      />
    </>
  )
}
