import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import { SessionProvider } from '@/features/auth/session/SessionProvider'
import { unconfiguredSessionAdapter } from '@/features/auth/session/unconfiguredSessionAdapter'
import type { SessionAdapter } from '@/features/auth/session/sessionTypes'

export interface AppProvidersProps {
  children: ReactNode
  /** Injected by issue #7 in production and by TestSessionProvider in tests. */
  sessionAdapter?: SessionAdapter
}

/**
 * Global providers for the application. Issue #7 replaces the default
 * unconfigured session adapter with the real auth/session adapter; Phase 3
 * adds the Socket provider. No token or API logic lives in this module.
 */
export function AppProviders({
  children,
  sessionAdapter = unconfiguredSessionAdapter,
}: AppProvidersProps) {
  return (
    <ToastProvider>
      <SessionProvider adapter={sessionAdapter}>{children}</SessionProvider>
    </ToastProvider>
  )
}
