import { Link } from 'react-router'
import { classNames } from '../../components/classNames'
import { Icon } from '../../components/Icon'
import type { Asset } from '../../domain/types'
import { BAR_TONES } from './barTones'
import {
  type CalendarBar,
  type CalendarRow,
  type CalendarView,
  type RequestDraft,
  type Segment,
  segmentsOf,
  type Slot,
} from './calendar'
import { Conflicts } from './Conflicts'

export interface CalendarProps {
  view: CalendarView
  slots: Slot[]
  rows: CalendarRow[]
  /**
   * The request form for a slot, or for the first one that can still be booked. Null when it is
   * over.
   */
  draftFor: (asset: Asset, slot?: Slot) => RequestDraft | null
  onRequest: (draft: RequestDraft) => void
}

/** One row per asset, one column per day or hour. Free cells open the request form. */
export function CalendarTable({ view, slots, rows, draftFor, onRequest }: CalendarProps) {
  return (
    <section className="overflow-hidden rounded-md border border-outline-variant bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] table-fixed border-collapse text-left">
          <thead className="border-b border-outline-variant bg-surface-subtle">
            <tr>
              <th
                scope="col"
                className="w-56 border-r border-outline-variant px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-body"
              >
                Asset
              </th>
              {slots.map((slot) => (
                <th
                  key={slot.startAt}
                  scope="col"
                  className="border-r border-outline-variant py-gutter-sm text-center font-label text-label-sm text-on-surface-body tabular-nums last:border-r-0"
                >
                  {slot.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((row) => (
              <tr key={row.asset.id}>
                <td className="border-r border-outline-variant p-gutter-md">
                  <p className="font-label text-label-lg text-primary tabular-nums">
                    <Link to={`/assets/${row.asset.id}`} className="hover:underline">
                      {row.asset.number}
                    </Link>
                  </p>
                  <p className="truncate font-body text-body-sm text-on-surface-muted">
                    {row.asset.name}
                  </p>
                </td>
                {row.bars.length === 0 ? (
                  <EmptyRow
                    view={view}
                    slotCount={slots.length}
                    draft={draftFor(row.asset)}
                    onRequest={onRequest}
                  />
                ) : (
                  segmentsOf(row.bars, slots.length).map((segment) =>
                    segment.bars.length === 0 ? (
                      <FreeCell
                        key={segment.first}
                        label={`Request ${row.asset.number} for ${slots[segment.first].name}`}
                        draft={draftFor(row.asset, slots[segment.first])}
                        onRequest={onRequest}
                      />
                    ) : (
                      <BookedCell key={segment.first} segment={segment} row={row} view={view} />
                    ),
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

interface FreeProps {
  draft: RequestDraft | null
  onRequest: (draft: RequestDraft) => void
}

function EmptyRow({
  view,
  slotCount,
  draft,
  onRequest,
}: FreeProps & { view: CalendarView; slotCount: number }) {
  const when = view === 'week' ? 'all week' : 'all day'
  return (
    <td
      colSpan={slotCount}
      className="relative bg-surface-base p-gutter-sm text-center font-body text-body-sm text-on-surface-muted"
    >
      {draft ? (
        <button
          type="button"
          title="Create a request"
          onClick={() => onRequest(draft)}
          className="absolute inset-0 hover:bg-surface-subtle hover:text-primary focus-visible:-outline-offset-2"
        >
          Available {when}
        </button>
      ) : (
        'No bookings'
      )}
    </td>
  )
}

function FreeCell({ label, draft, onRequest }: FreeProps & { label: string }) {
  return (
    <td className="relative border-r border-outline-variant bg-surface-base p-1.5 last:border-r-0">
      {draft && (
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={() => onRequest(draft)}
          className="absolute inset-0 flex items-center justify-center bg-surface-subtle text-primary opacity-0 hover:opacity-100 focus-visible:opacity-100 focus-visible:-outline-offset-2"
        >
          <Icon name="add" />
        </button>
      )}
    </td>
  )
}

interface BookedCellProps {
  segment: Segment
  row: CalendarRow
  view: CalendarView
}

function BookedCell({ segment: { first, last, bars }, row, view }: BookedCellProps) {
  const slotCount = last - first + 1
  return (
    <td
      colSpan={slotCount}
      className="border-r border-outline-variant p-0 last:border-r-0"
    >
      <div
        className="grid gap-y-1.5 py-1.5"
        style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
      >
        {bars.map((bar) => (
          <div
            key={bar.key}
            className="px-1.5"
            style={{
              gridColumn: `${bar.first - first + 1} / span ${bar.last - bar.first + 1}`,
              gridRow: bar.lane + 1,
            }}
          >
            <Bar bar={bar} row={row} isOneLine={view === 'day'} />
          </div>
        ))}
      </div>
    </td>
  )
}

/** Short bookings have no room for the whole text, so it is cut and shown in full as a tooltip. */
function Bar({ bar, row, isOneLine }: { bar: CalendarBar; row: CalendarRow; isOneLine: boolean }) {
  const { title, to, tone } = bar
  const text = <span className={isOneLine ? 'block truncate' : 'line-clamp-2'}>{bar.text}</span>
  const conflicts = row.block?.conflicts ?? []
  const className = classNames(
    'rounded border px-gutter-sm py-1.5 font-label text-label-sm',
    BAR_TONES[tone],
  )
  if (bar.isBlock && conflicts.length > 0) {
    return (
      <div className={classNames(className, 'flex items-center justify-between gap-gutter-sm')}>
        <Link to={`/assets/${row.asset.id}`} title={title} className="hover:underline">
          {text}
        </Link>
        <span className="tabular-nums">
          <Conflicts conflicts={conflicts} />
        </span>
      </div>
    )
  }
  if (!to) {
    return (
      <div title={title} className={className}>
        {text}
      </div>
    )
  }
  return (
    <Link to={to} title={title} className={classNames(className, 'block hover:underline')}>
      {text}
    </Link>
  )
}
