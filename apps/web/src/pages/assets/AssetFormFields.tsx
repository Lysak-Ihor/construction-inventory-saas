import type { ReactNode } from 'react'
import { Alert } from '../../components/Card'
import { classNames } from '../../components/classNames'
import { SelectField, TextAreaField, TextField } from '../../components/Field'
import { ACQUISITION_NAMES, RATE_NAMES } from '../../components/labels'
import { useWorkspace } from '../../context/useApp'
import { RATE_UNITS } from '../../domain/pricing'
import type { AcquisitionType } from '../../domain/types'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import type { AssetFormState } from './useAssetForm'

interface AssetFormFieldsProps {
  form: AssetFormState
  /** Costs that are already in the ledger cannot be changed while editing. */
  isEditing?: boolean
  onManageTypes: () => void
}

/** The four sections of the asset form. */
export function AssetFormFields({ form, isEditing = false, onManageTypes }: AssetFormFieldsProps) {
  const { assetTypes } = useWorkspace()
  const isDesktop = useIsDesktop()
  const { values, errors, change } = form
  const types = assetTypes.filter(({ id, active }) => active || id === values.typeId)

  return (
    <div className="flex flex-col gap-gutter-md md:gap-gutter-lg">
      <Section title="1. Asset Identity">
        <div className="grid grid-cols-2 gap-gutter-sm max-md:*:col-span-2 md:gap-gutter-md">
          <TextField
            label="Asset Number *"
            placeholder="e.g. EX-15"
            value={values.number}
            onChange={(number) => change({ number })}
            error={errors.number}
            numeric
          />
          <SelectField
            label="Asset Type *"
            placeholder="Choose a type"
            options={types.map(({ id, name }) => ({ value: id, label: name }))}
            value={values.typeId}
            onChange={(typeId) => change({ typeId })}
            error={errors.typeId}
            action={
              <button
                type="button"
                onClick={onManageTypes}
                className="font-label text-label-sm text-primary hover:underline"
              >
                {isDesktop ? '+ Manage Asset Types' : '+ Manage Types'}
              </button>
            }
          />
          <div className="col-span-2">
            <TextField
              label="Asset Name *"
              placeholder="e.g. Liebherr R 926 Compact Excavator"
              value={values.name}
              onChange={(name) => change({ name })}
              error={errors.name}
            />
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-gutter-sm md:gap-gutter-md">
            <TextField
              label="Make / Model"
              placeholder={isDesktop ? 'e.g. Liebherr R 926' : 'Liebherr R 926'}
              value={values.makeModel}
              onChange={(makeModel) => change({ makeModel })}
            />
            <TextField
              label={isDesktop ? 'Year & Serial Number' : 'Year / Serial'}
              placeholder={isDesktop ? '2025 · SN-994120' : '2025 · SN-994'}
              value={values.yearAndSerial}
              onChange={(yearAndSerial) => change({ yearAndSerial })}
              numeric
            />
          </div>
        </div>
      </Section>

      <Section title="2. Acquisition & Ownership">
        <AcquisitionChoice
          value={values.acquisition}
          onChange={(acquisition) => change({ acquisition })}
          disabled={isEditing}
        />
        {isEditing && (
          <Alert tone="neutral" icon="lock">
            The type and the costs that are already in the ledger cannot be changed here. Post a
            correcting entry on the asset page instead.
          </Alert>
        )}
        <AcquisitionFields form={form} isEditing={isEditing} />
      </Section>

      <Section
        title="3. Rental Rates (EUR)"
        note={isDesktop ? 'At least one rate required' : 'Min. 1 required'}
      >
        <div className="grid grid-cols-2 gap-gutter-sm md:gap-gutter-md lg:grid-cols-4">
          {RATE_UNITS.map((unit) => (
            <TextField
              key={unit}
              label={unit === 'hourly' ? 'Hourly Rate' : RATE_NAMES[unit]}
              placeholder={RATE_EXAMPLES[unit]}
              value={values.rates[unit]}
              onChange={(rate) => change({ rates: { ...values.rates, [unit]: rate } })}
              error={errors[unit]}
              aria-invalid={errors[unit] || errors.rates ? true : undefined}
              inputMode="decimal"
              numeric
            />
          ))}
        </div>
        {errors.rates && (
          <p role="alert" className="font-body text-body-sm text-danger">
            {errors.rates}
          </p>
        )}
      </Section>

      <Section>
        <TextAreaField
          label={
            isDesktop
              ? 'Operational & Maintenance Notes'
              : '4. Operational & Maintenance Notes'
          }
          placeholder="Optional attachment specs, transport requirements, or service intervals..."
          rows={3}
          value={values.notes}
          onChange={(notes) => change({ notes })}
        />
      </Section>
    </div>
  )
}

const RATE_EXAMPLES = {
  hourly: 'e.g. 85.00',
  daily: 'e.g. 580.00',
  weekly: 'e.g. 2,950.00',
  block28: 'e.g. 9,600.00',
}

interface SectionProps {
  title?: string
  note?: string
  children: ReactNode
}

function Section({ title, note, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-md md:p-gutter-lg">
      {title && (
        <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-xs md:pb-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface md:font-headline md:text-headline-sm">
            {title}
          </h2>
          {note && (
            <span className="shrink-0 font-label text-label-sm text-on-surface-muted">{note}</span>
          )}
        </div>
      )}
      {children}
    </section>
  )
}

const ACQUISITIONS: { type: AcquisitionType; text: string; shortText: string }[] = [
  { type: 'purchase', text: 'Owned outright', shortText: 'Owned' },
  { type: 'financed', text: 'Loan installments', shortText: 'Loan' },
  { type: 'lease', text: 'Term + buyout option', shortText: 'Buyout opt.' },
]

interface AcquisitionChoiceProps {
  value: AcquisitionType
  onChange: (type: AcquisitionType) => void
  disabled: boolean
}

function AcquisitionChoice({ value, onChange, disabled }: AcquisitionChoiceProps) {
  const isDesktop = useIsDesktop()
  return (
    <div
      role="radiogroup"
      aria-label="Acquisition type"
      className="grid grid-cols-3 gap-gutter-xs md:gap-gutter-sm"
    >
      {ACQUISITIONS.map(({ type, text, shortText }) => {
        const isChosen = type === value
        return (
          <label
            key={type}
            className={classNames(
              'rounded p-gutter-sm has-focus-visible:ring-2 has-focus-visible:ring-primary',
              isChosen
                ? 'border-2 border-primary bg-primary-container'
                : 'border border-outline-variant bg-surface',
              disabled
                ? classNames('cursor-not-allowed', !isChosen && 'opacity-50')
                : classNames('cursor-pointer', !isChosen && 'hover:bg-surface-base'),
            )}
          >
            <input
              type="radio"
              name="acquisition"
              className="sr-only"
              checked={isChosen}
              disabled={disabled}
              onChange={() => onChange(type)}
            />
            <span
              className={classNames(
                'block font-label text-label-md md:text-label-lg',
                isChosen ? 'text-on-primary-container' : 'text-on-surface',
              )}
            >
              {ACQUISITION_NAMES[type]}
            </span>
            <span
              className={classNames(
                'block font-body text-body-sm',
                isChosen ? 'text-on-primary-container' : 'text-on-surface-muted',
              )}
            >
              {isDesktop ? text : shortText}
            </span>
          </label>
        )
      })}
    </div>
  )
}

function AcquisitionFields({ form, isEditing }: { form: AssetFormState; isEditing: boolean }) {
  const { values, errors, change } = form
  const isDesktop = useIsDesktop()
  const money = { inputMode: 'decimal', numeric: true } as const
  const unit = isDesktop ? ' Payment (EUR)' : ' (EUR)'

  const monthlyPayment = (
    <TextField
      label={`Monthly${unit}`}
      placeholder="e.g. 2,450.00"
      value={values.monthlyPayment}
      onChange={(monthlyPayment) => change({ monthlyPayment })}
      error={errors.monthlyPaymentCents}
      {...money}
    />
  )
  const firstPaymentDate = (
    <TextField
      type="date"
      label="First Payment Date"
      value={values.firstPaymentDate}
      onChange={(firstPaymentDate) => change({ firstPaymentDate })}
      error={errors.firstPaymentDate}
      numeric
    />
  )
  const alreadyPaid = (
    <TextField
      label={isDesktop ? 'Amount Already Paid (EUR)' : 'Already Paid (EUR)'}
      placeholder="0.00"
      value={values.alreadyPaid}
      onChange={(alreadyPaid) => change({ alreadyPaid })}
      error={errors.alreadyPaidCents}
      disabled={isEditing}
      {...money}
    />
  )

  return (
    <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs sm:grid-cols-3 md:gap-gutter-md md:pt-gutter-sm">
      {values.acquisition === 'purchase' && (
        <>
          <TextField
            label={isDesktop ? 'Purchase Price (EUR)' : 'Price (EUR)'}
            placeholder="e.g. 148,000.00"
            value={values.price}
            onChange={(price) => change({ price })}
            error={errors.priceCents}
            disabled={isEditing}
            {...money}
          />
          <TextField
            type="date"
            label="Purchase Date"
            value={values.purchaseDate}
            onChange={(purchaseDate) => change({ purchaseDate })}
            error={errors.date}
            disabled={isEditing}
            numeric
          />
        </>
      )}
      {values.acquisition === 'financed' && (
        <>
          {monthlyPayment}
          {firstPaymentDate}
          <TextField
            type="date"
            label="Last Payment Date"
            value={values.lastPaymentDate}
            onChange={(lastPaymentDate) => change({ lastPaymentDate })}
            error={errors.lastPaymentDate}
            numeric
          />
          <TextField
            label="Down Payment (EUR)"
            placeholder="0.00"
            value={values.downPayment}
            onChange={(downPayment) => change({ downPayment })}
            error={errors.downPaymentCents}
            disabled={isEditing}
            {...money}
          />
          {alreadyPaid}
        </>
      )}
      {values.acquisition === 'lease' && (
        <>
          {monthlyPayment}
          <div className="max-sm:order-1 max-sm:col-span-2">
            <TextField
              type="date"
              label="Lease Term End Date"
              value={values.leaseEndDate}
              onChange={(leaseEndDate) => change({ leaseEndDate })}
              error={errors.endDate}
              numeric
            />
          </div>
          <TextField
            label={isDesktop ? 'Buyout Option (EUR)' : 'Buyout (EUR)'}
            placeholder="e.g. 38,000.00"
            value={values.buyout}
            onChange={(buyout) => change({ buyout })}
            error={errors.buyoutCents}
            {...money}
          />
          <div className="max-sm:order-2">{firstPaymentDate}</div>
          <div className="max-sm:order-2">{alreadyPaid}</div>
        </>
      )}
    </div>
  )
}
