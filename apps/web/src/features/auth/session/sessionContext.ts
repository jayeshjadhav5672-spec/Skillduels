import { createContext } from 'react'
import type { SessionState } from './sessionTypes'

export interface SessionContextValue {
  state: SessionState
  logout: () => Promise<void>
  retry: () => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)
