import { useSearchParams } from 'react-router'

const PAGE_SIZE = 10

/**
 * Filters by name. Three names are special: `sort` is a column id, with a minus in front for
 * descending, `page` is a page number, and `selected` is the record that is open beside the list.
 */
type ViewState = Record<string, string>

export interface ListView<State extends ViewState> {
  state: State
  /** Changing a filter or the order goes back to the first page. */
  change: (changes: Partial<State>) => void
  reset: () => void
}

/**
 * What a list shows right now. It lives in the address, so it survives a reload and the back
 * button, and other pages can link to it. Values that equal the default are left out.
 */
export function useListView<State extends ViewState>(defaults: State): ListView<State> {
  const [params, setParams] = useSearchParams()
  const keys = Object.keys(defaults) as (keyof State & string)[]
  const state = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? defaults[key]]))

  const write = (update: (params: URLSearchParams) => void) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        update(next)
        return next
      },
      // Applied at once, or a checkbox or search box would first jump back to its old value.
      { replace: true, preventScrollReset: true, flushSync: true },
    )

  return {
    state: state as State,
    change: (changes) =>
      write((next) => {
        const isFilterOrSort = Object.keys(changes).some(
          (key) => key !== 'page' && key !== 'selected',
        )
        const all = isFilterOrSort && 'page' in defaults ? { ...changes, page: '1' } : changes
        for (const [key, value] of Object.entries(all)) {
          if (value === defaults[key]) next.delete(key)
          else next.set(key, value as string)
        }
      }),
    reset: () => write((next) => keys.forEach((key) => key !== 'selected' && next.delete(key))),
  }
}

export interface Sorting {
  column: string
  direction: 'ascending' | 'descending'
  /** Sorts by a column, or turns the order around when it is already sorted by it. */
  sortBy: (column: string) => void
}

/** Null means there is nothing to compare. Such rows always come last. */
export type SortValues<Row> = Record<string, (row: Row) => string | number | null>

export function sortingOf({ state, change }: ListView<{ sort: string }>): Sorting {
  const isDescending = state.sort.startsWith('-')
  const column = isDescending ? state.sort.slice(1) : state.sort
  return {
    column,
    direction: isDescending ? 'descending' : 'ascending',
    sortBy: (next) => change({ sort: next === column && !isDescending ? `-${next}` : next }),
  }
}

export function sortRows<Row>(rows: Row[], sorting: Sorting, values: SortValues<Row>): Row[] {
  const valueOf = values[sorting.column]
  if (!valueOf) return rows
  const sign = sorting.direction === 'ascending' ? 1 : -1
  return rows.toSorted((a, b) => {
    const [left, right] = [valueOf(a), valueOf(b)]
    if (left === null || right === null) return Number(left === null) - Number(right === null)
    return sign * compare(left, right)
  })
}

function compare(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'en', { numeric: true, sensitivity: 'base' })
}

export interface Paging<Row> {
  /** The rows of the current page. */
  rows: Row[]
  page: number
  pageCount: number
  /** Positions of the first and last row, counted from 1. Both are 0 when there are none. */
  first: number
  last: number
  total: number
  goTo: (page: number) => void
}

/**
 * One page of the rows. Lists with a selected record use an empty default for `page` and pass the
 * position of that record, so that a link to it opens the page it is on.
 */
export function pagingOf<Row>(
  { state, change }: ListView<{ page: string }>,
  rows: Row[],
  selectedIndex = 0,
): Paging<Row> {
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const wanted = state.page
    ? Math.trunc(Number(state.page)) || 1
    : Math.floor(selectedIndex / PAGE_SIZE) + 1
  const page = Math.min(Math.max(1, wanted), pageCount)
  const start = (page - 1) * PAGE_SIZE
  const end = Math.min(start + PAGE_SIZE, rows.length)
  return {
    rows: rows.slice(start, end),
    page,
    pageCount,
    first: rows.length === 0 ? 0 : start + 1,
    last: end,
    total: rows.length,
    goTo: (next) => change({ page: String(next) }),
  }
}
