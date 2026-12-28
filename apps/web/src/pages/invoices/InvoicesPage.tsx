import { Button } from '../../components/Button'
import { type Column, DataTable } from '../../components/DataTable'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { Pagination } from '../../components/Pagination'
import { MobileHeader } from '../../components/shell/MobileHeader'
import { PageHeader, TimeZoneNote } from '../../components/shell/PageHeader'
import { KindBadge } from '../../components/StatusBadge'
import { useApp, useWorkspace } from '../../context/useApp'
import { formatEur } from '../../domain/money'
import { formatDate, localDate } from '../../domain/time'
import type { Invoice } from '../../domain/types'
import { pagingOf, sortingOf, sortRows, type SortValues, useListView } from '../../hooks/useListView'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { InvoiceCard, SelectedInvoiceCard } from './InvoiceCards'
import { invoicesToCsv } from './invoiceCsv'
import { InvoiceDocument } from './InvoiceDocument'
import { InvoiceFilterBar } from './InvoiceFilterBar'
import {
  filterInvoices,
  type InvoiceFilters,
  monthOf,
  NO_FILTERS,
  rangeLabel,
  readRange,
} from './invoiceFilters'
import { issueDate } from './invoiceText'
import { saveFile } from './saveFile'

const SORT_VALUES: SortValues<Invoice> = {
  number: ({ number }) => number,
  customer: ({ customerName }) => customerName,
  kind: ({ kind }) => kind,
  total: ({ totalCents }) => totalCents,
}

/** Invoices of returned reservations. Nobody can change one, only find, export and print it. */
export function InvoicesPage() {
  const { now } = useApp()
  const { company, invoices } = useWorkspace()
  const isDesktop = useIsDesktop()

  const today = localDate(now, company.timeZone)
  const newest = invoices.at(-1)
  const newestMonth = monthOf(newest ? issueDate(newest) : today)
  const view = useListView({
    ...NO_FILTERS,
    // On phones the month is a chip that starts switched off.
    ...(isDesktop && { from: newestMonth.from, to: monthOf(today).to }),
    sort: '',
    page: '',
    selected: '',
  })
  const filters: InvoiceFilters = { ...view.state, ...readRange(view.state) }
  const change = (changes: Partial<InvoiceFilters>) => view.change({ ...changes, selected: '' })

  const sorting = sortingOf(view)
  const rows = sortRows(filterInvoices(invoices, filters), sorting, SORT_VALUES)
  const selectedIndex = Math.max(
    0,
    rows.findIndex(({ number }) => number === view.state.selected),
  )
  const selected: Invoice | undefined = rows[selectedIndex]
  const paging = pagingOf(view, rows, selectedIndex)
  const select = ({ number }: Invoice) => view.change({ selected: number })

  const exportCsv = () => {
    // Excel reads the file as UTF-8 only when it starts with this mark.
    const content = new Blob(['\uFEFF', invoicesToCsv(rows)], { type: 'text/csv;charset=utf-8' })
    saveFile(content, `invoices-${today}.csv`)
  }
  const empty = (
    <EmptyState
      icon="receipt_long"
      title={newest ? 'No invoices match' : 'No invoices yet'}
      text={
        newest
          ? 'Change the filters or the dates to see more.'
          : 'An invoice is issued as soon as a reservation ends.'
      }
      bare={isDesktop}
    />
  )

  if (!isDesktop) {
    const { from, to } = filters
    const isLimited = from !== '' || to !== ''
    return (
      <>
        <MobileHeader
          title="Invoices"
          action={
            <Button
              variant="secondary"
              size="compact"
              icon="download"
              disabled={rows.length === 0}
              onClick={exportCsv}
            >
              CSV
            </Button>
          }
        />
        <main className="mx-auto flex max-w-md flex-col gap-gutter-md p-gutter-md">
          <FilterChips
            round
            label="Type and month"
            chips={[
              { value: 'all', label: 'All' },
              { value: 'external', label: 'External' },
              { value: 'internal', label: 'Internal' },
            ]}
            value={filters.kind}
            // The other filters cannot be seen here, so a link from a computer must not keep them.
            onChange={(kind) => change({ kind, customer: 'all', job: 'all', asset: 'all' })}
            toggle={{
              label: rangeLabel(isLimited ? filters : newestMonth),
              isOn: isLimited,
              onChange: (isOn) => change(isOn ? newestMonth : { from: '', to: '' }),
            }}
          />
          {rows.length === 0 && empty}
          <section className="flex flex-col gap-gutter-sm">
            {paging.rows.map((invoice) =>
              invoice === selected ? (
                <SelectedInvoiceCard key={invoice.id} invoice={invoice} />
              ) : (
                <InvoiceCard key={invoice.id} invoice={invoice} onSelect={() => select(invoice)} />
              ),
            )}
          </section>
          {paging.pageCount > 1 && (
            <div className="overflow-hidden rounded-md border border-outline-variant">
              <Pagination paging={paging} noun="invoices" variant="phone" />
            </div>
          )}
        </main>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Invoices & Read-Only Detail"
        crumb="Invoices"
        actions={
          <>
            <TimeZoneNote />
            <Button
              variant="secondary"
              size="md"
              icon="download"
              disabled={rows.length === 0}
              onClick={exportCsv}
            >
              Export CSV
            </Button>
          </>
        }
      />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-gutter-lg p-gutter-lg">
        <InvoiceFilterBar filters={filters} onChange={change} onReset={view.reset} />
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <section className="min-w-0 self-start lg:col-span-6">
            <DataTable
              label="Invoices"
              columns={COLUMNS}
              rows={paging.rows}
              rowKey={({ id }) => id}
              sorting={sorting}
              onRowClick={select}
              isSelected={(invoice) => invoice === selected}
              empty={empty}
              footer={paging.pageCount > 1 && <Pagination paging={paging} noun="invoices" />}
            />
          </section>
          {selected && <InvoiceDocument key={selected.id} invoice={selected} />}
        </div>
      </main>
    </>
  )
}

const COLUMNS: Column<Invoice>[] = [
  {
    id: 'number',
    header: 'Invoice #',
    sortable: true,
    opensRow: true,
    className: 'font-label text-label-lg text-primary tabular-nums',
    render: ({ number }) => number,
  },
  {
    id: 'customer',
    header: 'Customer / Asset',
    sortable: true,
    render: (invoice) => (
      <>
        <p className="font-body text-body-sm font-medium text-on-surface">{invoice.customerName}</p>
        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
          {invoice.assetNumber} · {formatDate(issueDate(invoice))}
        </p>
      </>
    ),
  },
  {
    id: 'kind',
    header: 'Type',
    sortable: true,
    render: ({ kind }) => <KindBadge kind={kind} />,
  },
  {
    id: 'total',
    header: 'Total (EUR)',
    sortable: true,
    alignEnd: true,
    className: 'font-label text-label-lg text-on-surface',
    render: ({ totalCents }) => formatEur(totalCents),
  },
]
