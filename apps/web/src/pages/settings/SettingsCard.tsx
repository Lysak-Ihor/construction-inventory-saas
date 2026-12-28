import type { ReactNode } from 'react'

interface SettingsCardProps {
  title: string
  children: ReactNode
}

export function SettingsCard({ title, children }: SettingsCardProps) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md md:gap-gutter-md md:p-gutter-lg">
      <h2 className="border-b border-outline-variant pb-gutter-xs font-title text-title-md text-on-surface md:pb-gutter-sm md:text-headline-sm">
        {title}
      </h2>
      {children}
    </section>
  )
}
