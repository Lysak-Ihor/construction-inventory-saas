import { type ReactNode, useCallback, useEffect, useMemo, useReducer } from 'react'
import { createSeed, isCurrentData } from '../data/seed'
import { useSessionStorage } from '../hooks/useSessionStorage'
import { type Action, reducer } from './reducer'
import { AppContext } from './useApp'
import { openWorkspace } from './workspace'

const STORAGE_KEY = 'equipment-platform'
/** Reservations must change state within a minute of their start and end. */
const TICK_MS = 30_000

/** Holds all app data. It starts from sessionStorage, or from the seed on the first visit. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [initialData, save] = useSessionStorage(
    STORAGE_KEY,
    () => createSeed(new Date().toISOString()),
    isCurrentData,
  )
  const [state, send] = useReducer(reducer, null, () => ({
    data: initialData,
    now: new Date().toISOString(),
    notice: null,
  }))
  const { data, now, notice } = state

  const dispatch = useCallback(
    (action: Action) => send({ ...action, now: new Date().toISOString() }),
    [],
  )

  useEffect(() => save(data), [data, save])

  useEffect(() => {
    dispatch({ type: 'clock/tick' })
    const timer = window.setInterval(() => dispatch({ type: 'clock/tick' }), TICK_MS)
    return () => window.clearInterval(timer)
  }, [dispatch])

  const workspace = useMemo(() => openWorkspace(data), [data])
  const value = useMemo(
    () => ({ data, now, notice, workspace, dispatch }),
    [data, now, notice, workspace, dispatch],
  )
  return <AppContext value={value}>{children}</AppContext>
}
