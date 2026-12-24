import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import { appRoutes } from '@/app/router/routes'
import type { SessionState } from '@/features/auth/session/sessionTypes'
import { createTestSessionAdapter } from './testSessionAdapter'
import type { TestSessionAdapter, TestSessionAdapterOptions } from './testSessionAdapter'
import { TestSessionProvider } from './TestSessionProvider'

export interface RenderTestAppOptions {
  initialState?: SessionState
  initialEntries?: string[]
  adapter?: TestSessionAdapter
  adapterOptions?: TestSessionAdapterOptions
}

/** Renders the full app route tree with a deterministic test session adapter. */
export function renderTestApp({
  initialState = { status: 'unauthenticated' },
  initialEntries = ['/'],
  adapter,
  adapterOptions,
}: RenderTestAppOptions = {}) {
  const sessionAdapter = adapter ?? createTestSessionAdapter(initialState, adapterOptions)
  const router = createMemoryRouter(appRoutes, { initialEntries })
  const result = render(
    <ToastProvider>
      <TestSessionProvider adapter={sessionAdapter}>
        <RouterProvider router={router} />
      </TestSessionProvider>
    </ToastProvider>,
  )
  return { ...result, router, adapter: sessionAdapter }
}
