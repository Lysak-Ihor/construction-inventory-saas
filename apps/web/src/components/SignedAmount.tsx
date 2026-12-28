import { withSign } from '../domain/money'
import type { Cents } from '../domain/types'

/** A gain in green with a plus, or a loss in red with a minus. */
export function SignedAmount({ cents }: { cents: Cents }) {
  return (
    <span className={cents < 0 ? 'text-danger' : 'text-success'}>{withSign(cents)}</span>
  )
}
