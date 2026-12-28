import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { ButtonLink } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { useApp, useWorkspace } from '../../context/useApp'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { pagingOf, sortingOf, sortRows, type SortValues, useListView } from '../../hooks/useListView'
import { AssetCatalog } from './AssetCatalog'
import { AssetCatalogPhone } from './AssetCatalogPhone'
import { DEFAULT_FILTERS } from './assetFilters'
import { type AssetRow, assetRows } from './assetRows'
import { fleetSummary } from './fleetSummary'

const SORT_VALUES: SortValues<AssetRow> = {
  number: ({ asset }) => asset.number,
  name: ({ asset }) => asset.name,
  type: ({ typeName }) => typeName,
  acquisition: ({ asset }) => asset.acquisition.type,
  status: ({ status }) => status,
  booking: ({ booking }) => booking?.reservation.startAt ?? null,
  daily: ({ asset }) => asset.rates.daily,
  net: ({ netCents }) => netCents,
}

/** The fleet with its status, next booking and, for roles that see money, its result. */
export function AssetsPage() {
  const { now } = useApp()
  const workspace = useWorkspace()
  const isDesktop = useIsDesktop()
  const navigate = useNavigate()
  const view = useListView(DEFAULT_FILTERS)
  const all = useMemo(() => assetRows(workspace), [workspace])
  const summary = useMemo(() => fleetSummary(workspace, all, now), [workspace, all, now])

  const { search, type, status, archived } = view.state
  const query = search.trim().toLowerCase()
  const matching = all.filter((row) => {
    const isListed =
      status === 'all'
        ? row.status !== 'archived' || archived === 'show'
        : row.status === status
    const isFound = [row.asset.number, row.asset.name].some((text) =>
      text.toLowerCase().includes(query),
    )
    return isListed && isFound && (type === 'all' || row.asset.typeId === type)
  })
  const sorting = sortingOf(view)
  const paging = pagingOf(view, sortRows(matching, sorting, SORT_VALUES))

  const canManage = workspace.can('assets.manage')
  const empty =
    all.length === 0 ? (
      <EmptyState
        icon="construction"
        title="No assets yet"
        text={
          canManage
            ? 'Add your first machine with its rates, and your team can start to request it.'
            : 'An Admin or Equipment Manager can add the first machine.'
        }
        action={
          canManage && (
            <ButtonLink icon="add" to="/assets/create">
              Add Asset
            </ButtonLink>
          )
        }
      />
    ) : null

  const props = {
    view,
    sorting,
    paging,
    summary,
    empty,
    canManage,
    onOpen: (row: AssetRow) => navigate(`/assets/${row.asset.id}`),
  }
  return isDesktop ? <AssetCatalog {...props} /> : <AssetCatalogPhone {...props} />
}
