import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/feedback/ToastProvider'

export interface AppProvidersProps {
  children: ReactNode
}

/**
 * Global providers for the application.
 * Future phases add QueryClientProvider, AuthProvider and SocketProvider here
 * when their approved contracts and issues land.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <ToastProvider>{children}</ToastProvider>
}
