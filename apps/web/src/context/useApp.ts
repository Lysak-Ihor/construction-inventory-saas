import { createContext, useContext } from 'react'
import type { AppData, Instant } from '../domain/types'
import type { Action, Notice } from './reducer'
import type { Workspace } from './workspace'

export interface AppContextValue {
  data: AppData
  /** Refreshed every half minute and with every action. */
  now: Instant
  notice: Notice | null
  /** Null when nobody is signed in or the user has no company. */
  workspace: Workspace | null
  dispatch: (action: Action) => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}

/** The open company. Only for pages behind sign-in, where there always is one. */
export function useWorkspace(): Workspace {
  const { workspace } = useApp()
  if (!workspace) throw new Error('useWorkspace must be used behind sign-in')
  return workspace
}
