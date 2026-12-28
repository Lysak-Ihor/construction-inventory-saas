import type { ReactNode } from 'react'
import { Logo } from '../Logo'

/** The frame of the pages outside a company: brand, one card, and a small footer. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-between p-gutter-md *:w-full *:max-w-md md:p-gutter-lg">
      <header className="flex items-center justify-between gap-gutter-sm pt-gutter-sm md:pt-gutter-md">
        <Logo large />
        <span className="shrink-0 rounded border border-outline-variant bg-surface-subtle px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-body">
          EUR · Multi-Tenant
        </span>
      </header>
      <main className="my-gutter-lg md:my-gutter-xl">
        <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface">
          {children}
        </div>
      </main>
      <footer className="flex items-center justify-between pb-gutter-sm font-body text-body-sm text-on-surface-muted md:pb-gutter-md">
        <span>Tenant-isolated · Append-only ledger</span>
        <span className="tabular-nums">v1.0 MVP</span>
      </footer>
    </div>
  )
}
