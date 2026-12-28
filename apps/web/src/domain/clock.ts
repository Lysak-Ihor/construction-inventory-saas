import { postDuePayments } from './assets'
import { advanceBookings } from './bookings'
import type { AppData, Instant } from './types'

/**
 * Everything that happens on its own as time passes. Returns the same object when nothing has
 * changed, so running it often costs nothing.
 */
export function advance(data: AppData, now: Instant): AppData {
  return postDuePayments(advanceBookings(data, now), now)
}
