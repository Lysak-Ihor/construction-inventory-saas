import { Fragment } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { ActionCard } from '../../components/Card'
import { useApp, useWorkspace } from '../../context/useApp'
import { formatBookingDays, formatDate, localDate } from '../../domain/time'
import type { AssetDetailProps } from './AssetDetail'

/** What needs attention on this asset: open maintenance and a lease that ends. */
export function AssetBanners({
  details,
  openDialog,
}: Pick<AssetDetailProps, 'details' | 'openDialog'>) {
  const { now } = useApp()
  const { can, company } = useWorkspace()
  const { asset, bookings, hasHistory, leaseEnds, maintenance } = details
  const today = localDate(now, company.timeZone)
  const stillReserved = bookings.filter(({ reservation }) => reservation.state === 'reserved')

  return (
    <>
      {maintenance && !asset.archivedAt && (
        <ActionCard
          icon="build"
          title={`Needs Maintenance Since ${formatDate(localDate(maintenance.startAt, company.timeZone))}`}
          text={
            <>
              {maintenance.note && <span className="block">{maintenance.note}</span>}
              New requests and approvals are blocked until this is cleared.
              {can('reservations.cancel') && stillReserved.length > 0 && (
                <span className="block">
                  Still reserved, cancel if it will not be ready:{' '}
                  {stillReserved.map(({ reservation: { id, number, startAt, endAt } }, index) => (
                    <Fragment key={id}>
                      {index > 0 && ', '}
                      <Link
                        to={`/reservations?selected=${number}`}
                        className="whitespace-nowrap underline"
                      >
                        {number} ({formatBookingDays(startAt, endAt, company.timeZone)})
                      </Link>
                    </Fragment>
                  ))}
                </span>
              )}
            </>
          }
        />
      )}
      {leaseEnds && can('assets.manage') && (
        <ActionCard
          icon="event_upcoming"
          title={`Lease-End Decision Available · ${leaseEnds < today ? 'Ended' : 'Ends'} ${formatDate(leaseEnds)}`}
          text="Buy Out converts acquisition type to Purchase and records the buyout amount in the ledger; Archive retires the asset once active bookings return."
          actions={
            <>
              <Button variant="secondary" size="sm" onClick={() => openDialog('retire')}>
                {hasHistory ? 'Archive Asset' : 'Delete Asset'}
              </Button>
              <Button size="sm" onClick={() => openDialog('buyout')}>
                Buy Out Lease
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
