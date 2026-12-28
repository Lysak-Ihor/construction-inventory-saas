import { Fragment } from 'react'
import { Link } from 'react-router'
import type { Conflict } from './calendar'

/** "Conflict: RES-2044 (22–26 Dec)", with links for those who may open them. */
export function Conflicts({ conflicts }: { conflicts: Conflict[] }) {
  return (
    <>
      Conflict:{' '}
      {conflicts.map(({ key, text, to }, index) => (
        <Fragment key={key}>
          {index > 0 && ', '}
          {to ? (
            <Link to={to} className="whitespace-nowrap hover:underline">
              {text}
            </Link>
          ) : (
            <span className="whitespace-nowrap">{text}</span>
          )}
        </Fragment>
      ))}
    </>
  )
}
