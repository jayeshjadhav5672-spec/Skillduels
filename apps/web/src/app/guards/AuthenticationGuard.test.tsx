import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SessionState } from '@/features/auth/session/sessionTypes'
import { renderTestApp } from '@/test/renderTestApp'
import { createTestSessionAdapter } from '@/test/testSessionAdapter'

const playerState: SessionState = {
  status: 'authenticated',
  principal: { id: 'player-1', displayName: 'Maya Rao', avatarUrl: null },
  adminAccess: 'denied',
}

describe('AuthenticationGuard', () => {
  it('shows an accessible loading state while the session is loading', async () => {
    renderTestApp({ initialState: { status: 'loading' }, initialEntries: ['/profile'] })

    expect(
      screen.getByRole('heading', { level: 1, name: 'Checking your session' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Checking your session')
    expect(screen.queryByRole('navigation', { name: 'Primary' })).not.toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Checking session · SkillDuels')
    })
  })

  it('redirects anonymous users to login with a safe return path including query and hash', async () => {
    const { router } = renderTestApp({ initialEntries: ['/profile?tab=history#recent'] })

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('next')).toBe('/profile?tab=history#recent')
    expect(screen.getByText('/profile?tab=history#recent')).toBeInTheDocument()
    // Login business logic is not part of #6: no credential form is invented here.
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('allows authenticated users to access protected player routes', async () => {
    renderTestApp({ initialState: playerState, initialEntries: ['/profile'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Player profile' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Maya Rao').length).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('group', { name: 'Session profile: Maya Rao' }).length,
    ).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Account menu for Maya Rao' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin overview' })).not.toBeInTheDocument()
    expect(screen.queryByText('Guest player')).not.toBeInTheDocument()
  })

  it('shows a recoverable session-unavailable state and retries via the adapter', async () => {
    const user = userEvent.setup()
    const adapter = createTestSessionAdapter(
      { status: 'unavailable', message: 'Session service offline.' },
      {
        onRetry: (current) => {
          current.setState(playerState)
        },
      },
    )
    renderTestApp({ adapter, initialEntries: ['/profile'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: "We couldn't load your session" }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Session service offline.')
    expect(screen.queryByRole('navigation', { name: 'Primary' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Player profile' }),
    ).toBeInTheDocument()
    expect(adapter.retryCalls).toBe(1)
  })

  it('preserves the expired-session reason and safe return path on redirect', async () => {
    const { router } = renderTestApp({
      initialState: { status: 'unauthenticated', reason: 'expired' },
      initialEntries: ['/profile?tab=matches'],
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('reason')).toBe('expired')
    expect(params.get('next')).toBe('/profile?tab=matches')
    expect(screen.getByRole('alert')).toHaveTextContent('Your session has ended.')
  })

  it('redirects authenticated users away from login to a safe next destination', async () => {
    const { router } = renderTestApp({
      initialState: playerState,
      initialEntries: ['/login?next=%2Fprofile'],
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Player profile' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile')
    expect(router.state.location.search).toBe('')
  })

  it('breaks login redirect loops when next points back to login', async () => {
    const { router } = renderTestApp({
      initialState: playerState,
      initialEntries: ['/login?next=%2Flogin%3Fnext%3D%2Fprofile'],
    })

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Outthink your rival. Take the crown.',
      }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('ignores malformed or external next values on login', async () => {
    const { router } = renderTestApp({
      initialState: playerState,
      initialEntries: ['/login?next=https%3A%2F%2Fevil.example%2Fprofile'],
    })

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Outthink your rival. Take the crown.',
      }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(within(screen.getByRole('main')).queryByText('evil.example')).not.toBeInTheDocument()
  })
})
