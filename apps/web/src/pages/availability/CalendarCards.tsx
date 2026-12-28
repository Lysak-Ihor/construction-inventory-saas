import { Link } from 'react-router'
import { Badge } from '../../components/Badge'
import { classNames } from '../../components/classNames'
import { BAR_TONES } from './barTones'
import {
  type BarTone,
  type CalendarBar,
  type CalendarRow,
  type CalendarView,
  freeText,
  spanText,
} from './calendar'
import type { CalendarProps } from './CalendarTable'
import { Conflicts } from './Conflicts'

/** The calendar on phones: a card per asset with a strip of days or hours. */
export function CalendarCards(props: CalendarProps) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      {props.rows.map((row) => (
        <article
          key={row.asset.id}
          className={classNames(
            'flex flex-col gap-gutter-sm rounded-md border bg-surface p-gutter-md',
            row.block ? 'border-danger' : 'border-outline-variant',
          )}
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="truncate">
              <Link
                to={`/assets/${row.asset.id}`}
                className="font-label text-label-lg text-primary tabular-nums"
              >
                {row.asset.number}
              </Link>{' '}
              <span className="ml-1 font-body text-body-sm text-on-surface-muted">
                {row.asset.name}
              </span>
            </div>
            <Summary row={row} {...props} />
          </div>
          <CardContent row={row} {...props} />
        </article>
      ))}
    </section>
  )
}

type CardProps = CalendarProps & { row: CalendarRow }

function Summary({ row, view, draftFor }: CardProps) {
  if (row.block) {
    return (
      <Badge tone="danger" size="slim" square>
        Blocked
      </Badge>
    )
  }
  if (row.bars.length === 0) {
    return draftFor(row.asset) ? (
      <Badge tone="success" size="slim" square>
        {view === 'week' ? 'All Week Free' : 'All Day Free'}
      </Badge>
    ) : null
  }
  return (
    <span
      className={classNames(
        'shrink-0 font-label text-label-sm tabular-nums',
        row.freeSlots.length > 1 ? 'text-success' : 'text-on-surface-muted',
      )}
    >
      {freeText(view, row.freeSlots)}
    </span>
  )
}

function CardContent(props: CardProps) {
  const { row, view, slots, draftFor, onRequest } = props
  if (row.block) {
    const { note, conflicts } = row.block
    return (
      <>
        <div
          className={classNames(
            'rounded border px-gutter-sm py-1.5 font-body text-body-sm',
            BAR_TONES.danger,
          )}
        >
          Needs Maintenance{note && ` — ${note}`}.
          {conflicts.length > 0 && (
            <>
              {' '}
              <Conflicts conflicts={conflicts} />.
            </>
          )}
        </div>
        <Lines bars={row.bars.filter(({ isBlock }) => !isBlock)} view={view} slots={slots} />
      </>
    )
  }
  if (row.bars.length === 0) {
    const draft = draftFor(row.asset)
    return (
      <p className="font-body text-body-sm text-on-surface-muted">
        {draft ? (
          <>
            Available {view === 'week' ? 'all week' : 'all day'}.{' '}
            <button
              type="button"
              aria-label={`Create request for ${row.asset.number}`}
              onClick={() => onRequest(draft)}
              className="font-label text-label-md text-primary hover:underline"
            >
              Create request
            </button>
          </>
        ) : (
          'No bookings.'
        )}
      </p>
    )
  }
  return (
    <>
      <Strip {...props} />
      <Lines bars={row.bars} view={view} slots={slots} />
    </>
  )
}

/** The bar that colors a slot when several share it. */
const TONE_ORDER: BarTone[] = ['danger', 'info', 'warning', 'neutral']

function Strip({ row, view, slots, draftFor, onRequest }: CardProps) {
  return (
    <div
      className={classNames(
        'grid gap-1 text-center font-label text-[11px] tabular-nums',
        view === 'week' ? 'grid-cols-7' : 'grid-cols-12',
      )}
    >
      {slots.map((slot, index) => {
        const tone = TONE_ORDER.find((candidate) =>
          row.bars.some(
            (bar) => bar.tone === candidate && bar.first <= index && index <= bar.last,
          ),
        )
        const draft = tone ? null : draftFor(row.asset, slot)
        const className = classNames(
          'rounded border py-1',
          tone
            ? BAR_TONES[tone]
            : 'border-outline-variant bg-surface-base text-on-surface-muted',
        )
        return draft ? (
          <button
            key={slot.startAt}
            type="button"
            aria-label={`Request ${row.asset.number} for ${slot.name}`}
            onClick={() => onRequest(draft)}
            className={className}
          >
            {slot.shortLabel}
          </button>
        ) : (
          // The lines below the strip say the same in words.
          <div key={slot.startAt} aria-hidden="true" className={className}>
            {slot.shortLabel}
          </div>
        )
      })}
    </div>
  )
}

interface LinesProps {
  bars: CalendarBar[]
  view: CalendarView
  slots: CalendarProps['slots']
}

function Lines({ bars, view, slots }: LinesProps) {
  if (bars.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      {bars.map((bar) => {
        const text = `${spanText(view, bar, slots)} · ${bar.text}`
        const className = classNames(
          'rounded border px-gutter-sm py-1 font-label text-label-sm',
          BAR_TONES[bar.tone],
        )
        return bar.to ? (
          <Link key={bar.key} to={bar.to} className={className}>
            {text}
          </Link>
        ) : (
          <div key={bar.key} className={className}>
            {text}
          </div>
        )
      })}
    </div>
  )
}
