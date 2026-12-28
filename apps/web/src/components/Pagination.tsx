import type { Paging } from '../hooks/useListView'
import { classNames } from './classNames'
import { Icon } from './Icon'

interface PaginationProps {
  paging: Paging<unknown>
  /** What is being counted, such as "entries". */
  noun: string
  /**
   * `simple` has Previous and Next, `numbered` also has a button for each page, and `phone` is
   * the numbered one in a tighter size.
   */
  variant?: 'simple' | 'numbered' | 'phone'
}

/** The footer of a list that shows 10 rows at a time. */
export function Pagination({ paging, noun, variant = 'simple' }: PaginationProps) {
  const { page, pageCount, first, last, total, goTo } = paging
  const styles = VARIANTS[variant]
  const isPhone = variant === 'phone'
  const range = rangeText(first, last, total)

  return (
    <div className={styles.bar}>
      <p className={classNames('font-body tabular-nums', styles.range)}>
        {isPhone ? `${range} · 10/pg` : `Showing ${range} ${noun}`}
        {variant === 'numbered' && ' · 10 per page'}
      </p>
      <nav
        aria-label={`Pages of ${noun}`}
        className={classNames('flex items-center', isPhone ? 'gap-1' : 'gap-gutter-xs')}
      >
        <button
          type="button"
          disabled={page === 1}
          onClick={() => goTo(page - 1)}
          className={stepClasses(variant, page === 1)}
        >
          {variant === 'numbered' && <Icon name="chevron_left" size={16} />}
          {isPhone ? 'Prev' : 'Previous'}
        </button>
        {variant !== 'simple' &&
          pagesAround(page, pageCount, isPhone ? 1 : 2).map((number) => (
            <button
              key={number}
              type="button"
              aria-label={`Page ${number}`}
              aria-current={number === page ? 'page' : undefined}
              onClick={() => goTo(number)}
              className={classNames(
                'rounded border font-label tabular-nums',
                styles.button,
                !isPhone && 'min-w-[32px]',
                number === page
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle',
              )}
            >
              {number}
            </button>
          ))}
        <button
          type="button"
          disabled={page === pageCount}
          onClick={() => goTo(page + 1)}
          className={stepClasses(variant, page === pageCount)}
        >
          Next
          {variant === 'numbered' && <Icon name="chevron_right" size={16} />}
        </button>
      </nav>
    </div>
  )
}

/** 1–10 of 14, 11 of 11 when only one is left, or 0. */
function rangeText(first: number, last: number, total: number): string {
  if (total === 0) return '0'
  return `${first === last ? first : `${first}–${last}`} of ${total}`
}

const VARIANTS = {
  simple: {
    bar: 'flex items-center justify-between border-t border-outline-variant bg-surface-subtle px-gutter-md py-gutter-sm',
    range: 'text-body-sm text-on-surface-body',
    button: 'px-gutter-sm py-1 text-label-md',
  },
  numbered: {
    bar: 'flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-variant bg-surface px-gutter-md py-gutter-sm',
    range: 'text-body-sm text-on-surface-muted',
    button: 'px-gutter-sm py-1.5 text-label-md',
  },
  phone: {
    bar: 'flex items-center justify-between gap-gutter-xs border-t border-outline-variant bg-surface-subtle px-gutter-sm py-gutter-xs',
    range: 'text-[12px] text-on-surface-body',
    button: 'px-2 py-1 text-label-sm',
  },
}

function stepClasses(variant: keyof typeof VARIANTS, disabled: boolean): string {
  return classNames(
    'inline-flex items-center gap-gutter-xs rounded border border-outline-variant bg-surface font-label',
    VARIANTS[variant].button,
    disabled
      ? 'cursor-not-allowed text-on-surface-muted opacity-50'
      : classNames(
          'text-on-surface',
          variant === 'simple' ? 'hover:bg-surface-base' : 'hover:bg-surface-subtle',
        ),
  )
}

/** The current page and its neighbors, always the same number of buttons where there are enough. */
function pagesAround(page: number, pageCount: number, neighbors: number): number[] {
  const count = Math.min(pageCount, neighbors * 2 + 1)
  const from = Math.min(Math.max(1, page - neighbors), pageCount - count + 1)
  return Array.from({ length: count }, (_, index) => from + index)
}
