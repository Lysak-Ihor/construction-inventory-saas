import { Button } from '../../components/Button'
import { classNames } from '../../components/classNames'
import { type Option, Select } from '../../components/Field'
import { controlClasses } from '../../components/fieldStyles'
import { useWorkspace } from '../../context/useApp'
import { filterOptions, type InvoiceFilters } from './invoiceFilters'

const KINDS = [
  { value: 'all', label: 'Internal & External' },
  { value: 'external', label: 'External Only' },
  { value: 'internal', label: 'Internal Only' },
]

interface InvoiceFilterBarProps {
  filters: InvoiceFilters
  onChange: (changes: Partial<InvoiceFilters>) => void
  onReset: () => void
}

export function InvoiceFilterBar({ filters, onChange, onReset }: InvoiceFilterBarProps) {
  const { customers, jobs, assets } = filterOptions(useWorkspace(), filters.customer)
  const withAll = (label: string, options: Option[]) => [{ value: 'all', label }, ...options]
  return (
    <section
      aria-label="Filters"
      className="flex flex-wrap items-center gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md"
    >
      <Select
        aria-label="Customer filter"
        options={withAll('All Customers', customers)}
        value={filters.customer}
        onChange={(customer) => onChange({ customer, job: 'all' })}
      />
      {filters.customer !== 'all' && (
        <Select
          aria-label="Job filter"
          options={withAll('All Jobs', jobs)}
          value={filters.job}
          onChange={(job) => onChange({ job })}
        />
      )}
      <Select
        aria-label="Billing type filter"
        options={KINDS}
        value={filters.kind}
        onChange={(kind) => onChange({ kind })}
      />
      <Select
        aria-label="Asset filter"
        options={withAll('All Assets', assets)}
        value={filters.asset}
        onChange={(asset) => onChange({ asset })}
        className="max-w-52"
      />
      <DateInput label="From date" value={filters.from} onChange={(from) => onChange({ from })} />
      <DateInput label="To date" value={filters.to} onChange={(to) => onChange({ to })} />
      <Button variant="tertiary" size="sm" onClick={onReset}>
        Reset
      </Button>
    </section>
  )
}

interface DateInputProps {
  label: string
  value: string
  onChange: (value: string) => void
}

function DateInput({ label, value, onChange }: DateInputProps) {
  return (
    <input
      type="date"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={classNames('px-gutter-sm tabular-nums', controlClasses('filter'))}
    />
  )
}
