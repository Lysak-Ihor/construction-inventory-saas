import {
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from 'react'
import { classNames } from './classNames'
import { type ControlSize, controlClasses } from './fieldStyles'
import { Icon } from './Icon'

interface FieldProps {
  label: string
  /** Phone forms use smaller labels in tight rows. */
  smallLabel?: boolean
  /** Shown at the end of the label line, such as a link. */
  action?: ReactNode
  hint?: ReactNode
  error?: string
  size?: ControlSize
}

interface ControlProps {
  id: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

function Field({
  label,
  smallLabel,
  action,
  hint,
  error,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const described = classNames(hint ? `${id}-hint` : null, error ? `${id}-error` : null)
  const labelElement = (
    <label
      htmlFor={id}
      className={classNames(
        'font-label text-on-surface',
        smallLabel ? 'text-label-sm' : 'text-label-md',
      )}
    >
      {label}
    </label>
  )
  return (
    <div className="flex min-w-0 flex-col gap-gutter-xs">
      {action ? (
        <div className="flex items-center justify-between">
          {labelElement}
          {action}
        </div>
      ) : (
        labelElement
      )}
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': described || undefined,
      })}
      {hint && (
        <span id={`${id}-hint`} className="font-body text-body-sm text-on-surface-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="font-body text-body-sm text-danger">
          {error}
        </span>
      )}
    </div>
  )
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'>

interface TextFieldProps extends FieldProps, InputProps {
  value: string
  onChange: (value: string) => void
  /** Digits of equal width, for numbers and dates. */
  numeric?: boolean
}

export function TextField({
  label,
  smallLabel,
  action,
  hint,
  error,
  size = 'md',
  numeric,
  onChange,
  type = 'text',
  ...input
}: TextFieldProps) {
  return (
    <Field {...{ label, smallLabel, action, hint, error }}>
      {(control) => (
        <input
          {...control}
          {...input}
          type={type}
          onChange={(event) => onChange(event.target.value)}
          className={classNames(
            'w-full px-gutter-sm',
            controlClasses(size, Boolean(error)),
            numeric && 'tabular-nums',
          )}
        />
      )}
    </Field>
  )
}

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'>

interface TextAreaFieldProps extends FieldProps, TextAreaProps {
  value: string
  onChange: (value: string) => void
}

export function TextAreaField({
  label,
  smallLabel,
  action,
  hint,
  error,
  size = 'md',
  onChange,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <Field {...{ label, smallLabel, action, hint, error }}>
      {(control) => (
        <textarea
          {...control}
          {...textarea}
          onChange={(event) => onChange(event.target.value)}
          className={classNames('w-full px-gutter-sm', controlClasses(size, Boolean(error)))}
        />
      )}
    </Field>
  )
}

export interface Option<Value extends string = string> {
  value: Value
  label: string
}

type SelectProps<Value extends string> = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'size' | 'onChange' | 'value'
> & {
  options: Option<Value>[]
  value: Value
  onChange: (value: Value) => void
  size?: ControlSize
  /** Shown first and cannot be chosen again. */
  placeholder?: string
}

/** A select on its own, for filter bars and tables. Give it an aria-label. */
export function Select<Value extends string>({
  options,
  onChange,
  size = 'filter',
  placeholder,
  className,
  ...select
}: SelectProps<Value>) {
  return (
    <select
      {...select}
      onChange={(event) => onChange(event.target.value as Value)}
      className={classNames(
        // The mockups let long options run under the arrow; pr-8 keeps them apart.
        'truncate pr-8 pl-gutter-sm',
        controlClasses(size, select['aria-invalid'] === true),
        className,
      )}
    >
      {placeholder !== undefined && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

type SelectFieldProps<Value extends string> = FieldProps & SelectProps<Value>

export function SelectField<Value extends string>({
  label,
  smallLabel,
  action,
  hint,
  error,
  size = 'md',
  ...select
}: SelectFieldProps<Value>) {
  return (
    <Field {...{ label, smallLabel, action, hint, error }}>
      {(control) => (
        <Select {...(select as SelectProps<Value>)} {...control} size={size} className="w-full" />
      )}
    </Field>
  )
}

interface SearchFieldProps {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  /** Phones: full width, taller, rounder. */
  large?: boolean
  /** The header search sits on a slightly darker field. */
  shaded?: boolean
  className?: string
}

export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  large = false,
  shaded = false,
  className,
}: SearchFieldProps) {
  return (
    <div className={classNames('relative', className)}>
      <Icon
        name="search"
        className={classNames(
          'pointer-events-none absolute text-on-surface-muted',
          large ? 'top-2.5 left-3' : 'top-2 left-2.5',
        )}
      />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={classNames(
          'border border-outline-variant pr-gutter-sm text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary',
          large ? 'w-full rounded-md py-2 pl-9' : 'rounded py-1.5 pl-8',
          shaded ? 'w-full bg-surface-base' : 'bg-surface',
        )}
      />
    </div>
  )
}

interface CheckboxChipProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  fullWidth?: boolean
}

export function CheckboxChip({ label, checked, onChange, fullWidth }: CheckboxChipProps) {
  return (
    <label
      className={classNames(
        'cursor-pointer items-center gap-gutter-xs rounded border border-outline-variant bg-surface-subtle px-gutter-sm py-1.5',
        fullWidth ? 'flex' : 'inline-flex',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="rounded border-outline text-primary focus:ring-primary"
      />
      <span
        className={classNames(
          'font-label text-on-surface-body',
          fullWidth ? 'text-label-sm' : 'text-label-md',
        )}
      >
        {label}
      </span>
    </label>
  )
}
