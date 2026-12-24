import type { ReactNode } from 'react'
import { SessionProvider } from '@/features/auth/session/SessionProvider'
import type { TestSessionAdapter } from './testSessionAdapter'

export interface TestSessionProviderProps {
  adapter: TestSessionAdapter
  children?: ReactNode
}

/** Test-only provider wrapping the production SessionProvider with a deterministic adapter. */
export function TestSessionProvider({ adapter, children }: TestSessionProviderProps) {
  return <SessionProvider adapter={adapter}>{children}</SessionProvider>
}
