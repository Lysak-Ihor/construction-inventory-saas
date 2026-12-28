import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}

/** The mockups have a desktop and a phone version of every page. They switch where the sidebar appears. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 768px)')
}
