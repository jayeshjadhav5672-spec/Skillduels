import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { SessionContext, type SessionContextValue } from './sessionContext'
import type { SessionAdapter } from './sessionTypes'

export interface SessionProviderProps {
  adapter: SessionAdapter
  children: ReactNode
}

/**
 * Connects an injected SessionAdapter to React context. In production this
 * adapter is supplied through AppProviders; issue #7 will replace the
 * unconfigured placeholder with the real auth/session adapter.
 */
export function SessionProvider({ adapter, children }: SessionProviderProps) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => adapter.subscribe(onStoreChange),
    [adapter],
  )
  const getSnapshot = useCallback(() => adapter.getSnapshot(), [adapter])
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const logout = useCallback(() => adapter.logout(), [adapter])
  const retry = useCallback(() => adapter.retry(), [adapter])

  const value = useMemo<SessionContextValue>(
    () => ({ state, logout, retry }),
    [state, logout, retry],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
