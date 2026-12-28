import type { MouseEvent, ReactNode } from 'react'
import type { Sorting } from '../hooks/useListView'
import { classNames } from './classNames'
import { Icon } from './Icon'

export interface Column<Row> {
  id: string
  header: string
  /** For amounts. */
  alignEnd?: boolean
  /** Turns the header into a button that sorts by this column. */
  sortable?: boolean
  /** Makes the cell a button that does the same as a click on the row, for the keyboard. */
  opensRow?: boolean
  /** How the text of the cells looks. */
  className?: string
  render: (row: Row) => ReactNode
}

interface DataTableProps<Row> {
  /** What the table lists, read out loud. */
  label: string
  columns: Column<Row>[]
  rows: Row[]
  rowKey: (row: Row) => string
  sorting?: Sorting
  /** For the mouse only, so the first column also needs a link or `opensRow`. */
  onRowClick?: (row: Row) => void
  isSelected?: (row: Row) => boolean
  /** A title bar above the column headers. */
  title?: ReactNode
  /** Shown instead of the rows when there are none. */
  empty: ReactNode
  /** Usually the pagination. */
  footer?: ReactNode
}

export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  sorting,
  onRowClick,
  isSelected,
  title,
  empty,
  footer,
}: DataTableProps<Row>) {
  return (
    <div className="overflow-hidden rounded-md border border-outline-variant bg-surface">
      {title}
      <div className="overflow-x-auto">
        <table aria-label={label} className="w-full border-collapse text-left">
          <thead
            className={classNames(
              'border-b border-outline-variant',
              title ? 'bg-surface-base' : 'bg-surface-subtle',
            )}
          >
            <tr>
              {columns.map((column) => (
                <HeaderCell key={column.id} column={column} sorting={sorting} />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-gutter-md py-gutter-lg text-center font-body text-body-sm text-on-surface-muted"
                >
                  {empty}
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const selected = isSelected?.(row) ?? false
              return (
                <tr
                  key={rowKey(row)}
                  aria-current={selected || undefined}
                  onClick={onRowClick && ((event) => isPlainClick(event) && onRowClick(row))}
                  className={classNames(
                    'transition-colors duration-state-change',
                    selected ? 'bg-primary-container/40' : 'hover:bg-surface-base',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={classNames(
                        'px-gutter-md py-gutter-sm',
                        column.alignEnd && 'text-right whitespace-nowrap tabular-nums',
                        column.className,
                      )}
                    >
                      {column.opensRow && onRowClick ? (
                        <button
                          type="button"
                          onClick={() => onRowClick(row)}
                          className="text-left hover:underline"
                        >
                          {column.render(row)}
                        </button>
                      ) : (
                        column.render(row)
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  )
}

/** Links and controls inside a row handle their own clicks, and selecting text is not a click. */
function isPlainClick(event: MouseEvent<HTMLTableRowElement>): boolean {
  const onControl = (event.target as HTMLElement).closest('a, button, input, select')
  return !onControl && !window.getSelection()?.toString()
}

function HeaderCell<Row>({ column, sorting }: { column: Column<Row>; sorting?: Sorting }) {
  const direction = sorting?.column === column.id ? sorting.direction : undefined
  return (
    <th
      scope="col"
      aria-sort={direction}
      className={classNames(
        'px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-body',
        column.alignEnd && 'text-right',
      )}
    >
      {sorting && column.sortable ? (
        <button
          type="button"
          onClick={() => sorting.sortBy(column.id)}
          className={classNames(
            'relative hover:text-on-surface',
            column.alignEnd ? 'text-right' : 'text-left',
          )}
        >
          {column.header}
          {direction && (
            // Sits in the gap between two columns, so sorting never changes their widths.
            <Icon
              name={direction === 'ascending' ? 'arrow_upward' : 'arrow_downward'}
              size={14}
              className={classNames(
                'absolute top-1/2 -translate-y-1/2',
                column.alignEnd ? 'right-full mr-1' : 'left-full ml-1',
              )}
            />
          )}
        </button>
      ) : (
        column.header
      )}
    </th>
  )
}
