import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useWorkspace } from '../../context/useApp'
import type { Workspace } from '../../context/workspace'
import { formatDate } from '../../domain/time'
import { useDismiss } from '../../hooks/useDismiss'
import { invoicePath } from '../../pages/invoices/invoiceFilters'
import { issueDate } from '../../pages/invoices/invoiceText'
import { SearchField } from '../Field'
import { Icon, type IconName } from '../Icon'

/** At most this many of each kind, so every kind has a chance to show. */
const HITS_PER_KIND = 4

interface Hit {
  to: string
  icon: IconName
  title: string
  detail: string
}

/** Finds assets, invoices and jobs of the open company and links to them. */
export function GlobalSearch() {
  const workspace = useWorkspace()
  const [text, setText] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setIsOpen(false), [])
  useDismiss(ref, isOpen, close)
  const query = text.trim().toLowerCase()
  const hits = query ? findHits(workspace, query) : []

  return (
    <div ref={ref} className="relative w-64" onFocus={() => setIsOpen(true)}>
      <SearchField
        label="Search the company"
        placeholder={
          workspace.can('finance.view')
            ? 'Search assets, invoices, jobs...'
            : 'Search assets, jobs...'
        }
        value={text}
        onChange={(next) => {
          setText(next)
          setIsOpen(true)
        }}
        shaded
      />
      {isOpen && query && (
        <nav
          aria-label="Search results"
          className="absolute right-0 z-30 mt-1 max-h-96 w-80 overflow-y-auto rounded-md border border-outline-variant bg-surface p-gutter-xs"
        >
          {hits.length === 0 && (
            <p className="px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface-muted">
              Nothing found for “{text.trim()}”.
            </p>
          )}
          {hits.map((hit) => (
            <Link
              key={hit.to + hit.title}
              to={hit.to}
              onClick={close}
              className="flex items-center gap-gutter-sm rounded px-gutter-sm py-gutter-xs hover:bg-surface-subtle"
            >
              <Icon name={hit.icon} className="shrink-0 text-on-surface-muted" />
              <span className="min-w-0">
                <span className="block truncate font-label text-label-md text-on-surface">
                  {hit.title}
                </span>
                <span className="block truncate font-body text-body-sm text-on-surface-muted">
                  {hit.detail}
                </span>
              </span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}

function findHits(workspace: Workspace, query: string): Hit[] {
  const matches = (...texts: string[]) => texts.some((text) => text.toLowerCase().includes(query))
  const assets = workspace.assets
    .filter((asset) => matches(asset.number, asset.name, asset.makeModel, asset.serial))
    .map((asset): Hit => ({
      to: `/assets/${asset.id}`,
      icon: 'construction',
      title: `${asset.number} · ${asset.name}`,
      detail: asset.archivedAt
        ? 'Archived asset'
        : (workspace.findAssetType(asset.typeId)?.name ?? 'Asset'),
    }))
  const invoices = workspace.invoices
    .filter((invoice) => matches(invoice.number, invoice.customerName, invoice.jobName))
    .toReversed()
    .map((invoice): Hit => ({
      to: invoicePath(invoice),
      icon: 'receipt_long',
      title: invoice.number,
      detail: `${invoice.customerName} · ${formatDate(issueDate(invoice))}`,
    }))
  const jobs = workspace.jobs
    .filter((job) => matches(job.name))
    .map((job): Hit => ({
      to: `/customers-and-jobs#${job.customerId}`,
      icon: 'domain',
      title: job.name,
      detail: workspace.findCustomer(job.customerId)?.name ?? 'Job',
    }))
  return [assets, invoices, jobs].flatMap((hits) => hits.slice(0, HITS_PER_KIND))
}
