/** What the catalog shows at first. A status of "all" means every asset that is not archived. */
export const DEFAULT_FILTERS = {
  search: '',
  type: 'all',
  status: 'all',
  archived: 'hide',
  sort: 'number',
  page: '1',
}

export type AssetFilters = typeof DEFAULT_FILTERS
