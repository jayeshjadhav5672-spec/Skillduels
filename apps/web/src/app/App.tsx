import { createBrowserRouter, RouterProvider } from 'react-router'
import { AppProviders } from './providers/AppProviders'
import { appRoutes } from './router/routes'
import type { SessionAdapter } from '@/features/auth/session/sessionTypes'

const router = createBrowserRouter(appRoutes)

export interface AppProps {
  /** Optional session adapter injection point for #7 integration or test harnesses. */
  sessionAdapter?: SessionAdapter
}

export default function App({ sessionAdapter }: AppProps = {}) {
  return (
    <AppProviders sessionAdapter={sessionAdapter}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
