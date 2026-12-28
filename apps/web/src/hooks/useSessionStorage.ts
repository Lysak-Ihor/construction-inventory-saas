import { useCallback, useState } from 'react'

/**
 * Loads a value from sessionStorage, or creates it when there is none that can be used.
 * Returns the value the page started with and a function that saves a new one.
 */
export function useSessionStorage<T>(
  key: string,
  create: () => T,
  isUsable: (stored: unknown) => stored is T,
): [initial: T, save: (value: T) => void] {
  const [initial] = useState(() => read(key, isUsable) ?? create())

  const save = useCallback(
    (value: T) => {
      try {
        window.sessionStorage.setItem(key, JSON.stringify(value))
      } catch (error) {
        // Storage can be full or blocked. The app keeps working from memory.
        console.error(`Could not save "${key}" to sessionStorage`, error)
      }
    },
    [key],
  )

  return [initial, save]
}

function read<T>(key: string, isUsable: (stored: unknown) => stored is T): T | null {
  try {
    const stored: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? 'null')
    return isUsable(stored) ? stored : null
  } catch {
    return null
  }
}
