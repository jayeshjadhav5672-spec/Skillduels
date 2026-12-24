import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SessionState } from '@/features/auth/session/sessionTypes'
import { renderTestApp } from '@/test/renderTestApp'
import { createTestSessionAdapter } from '@/test/testSessionAdapter'

const adminPrincipal = {
  id: 'admin-1',
  displayName: 'Aarav Admin',
  avatarUrl: null,
}

const adminState: SessionState = {
  status: 'authenticated',
  principal: adminPrincipal,
  adminAccess: 'confirmed',
}

const playerState: SessionState = {
  status: 'authenticated',
  principal: { id: 'player-1', displayName: 'Maya Rao', avatarUrl: null },
  adminAccess: 'denied',
}

describe('AdminGuard', () => {
  it('shows an accessible loading state while checking admin access', () => {
    renderTestApp({ initialState: { status: 'loading' }, initialEntries: ['/admin'] })

    expect(
      screen.getByRole('heading', { level: 1, name: 'Checking admin access' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Checking admin access')
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('redirects anonymous users to login with the admin destination preserved', async () => {
    const { router } = renderTestApp({ initialEntries: ['/admin/users?page=2'] })

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(
      '/admin/users?page=2',
    )
  })

  it('shows a forbidden state for authenticated non-admin users without exposing admin navigation', async () => {
    renderTestApp({ initialState: playerState, initialEntries: ['/admin'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Admin access required' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('server has not confirmed admin access')
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin overview' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Admin overview' }),
    ).not.toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Forbidden · SkillDuels')
    })
  })

  it('allows server-confirmed admin access into the dedicated admin layout and routes', async () => {
    const user = userEvent.setup()
    renderTestApp({ initialState: adminState, initialEntries: ['/admin'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Admin overview' }),
    ).toBeInTheDocument()
    const adminNav = screen.getByRole('navigation', { name: 'Admin' })
    expect(within(adminNav).getByRole('link', { name: 'Admin overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(adminNav).getByRole('link', { name: 'Users' })).toHaveAttribute(
      'href',
      '/admin/users',
    )
    expect(within(adminNav).getByRole('link', { name: 'Content' })).toHaveAttribute(
      'href',
      '/admin/content',
    )
    expect(screen.getAllByText('Administration console').length).toBeGreaterThan(0)
    await waitFor(() => {
      expect(document.title).toBe('Admin overview · SkillDuels')
    })

    await user.click(within(adminNav).getByRole('link', { name: 'Users' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'User administration' }),
    ).toBeInTheDocument()
    expect(within(adminNav).getByRole('link', { name: 'Users' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await waitFor(() => {
      expect(document.title).toBe('Users · SkillDuels')
      expect(screen.getByRole('main')).toHaveFocus()
    })
  })

  it('fails closed when admin access is unknown and rechecks via retry', async () => {
    const user = userEvent.setup()
    const adapter = createTestSessionAdapter(
      {
        status: 'authenticated',
        principal: adminPrincipal,
        adminAccess: 'unknown',
      },
      {
        onRetry: (current) => {
          current.setState(adminState)
        },
      },
    )
    renderTestApp({ adapter, initialEntries: ['/admin'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Admin access could not be verified' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Access is denied until verification succeeds',
    )
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Admin overview' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Admin overview' }),
    ).toBeInTheDocument()
    expect(adapter.retryCalls).toBe(1)
    expect(screen.getByRole('navigation', { name: 'Admin' })).toBeInTheDocument()
  })

  it('shows session unavailable state for admin routes too', async () => {
    renderTestApp({ initialState: { status: 'unavailable' }, initialEntries: ['/admin'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: "We couldn't load your session" }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Admin' })).not.toBeInTheDocument()
  })
})
