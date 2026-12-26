import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { SessionState } from '@/features/auth/session/sessionTypes'
import RouteErrorPage from '@/pages/RouteErrorPage'
import { renderTestApp } from '@/test/renderTestApp'
import { createTestSessionAdapter } from '@/test/testSessionAdapter'

const playerState: SessionState = {
  status: 'authenticated',
  principal: { id: 'player-1', displayName: 'Maya Rao', avatarUrl: null },
  adminAccess: 'denied',
}

const adminState: SessionState = {
  status: 'authenticated',
  principal: { id: 'admin-1', displayName: 'Aarav Admin', avatarUrl: null },
  adminAccess: 'confirmed',
}

describe('Application routing, layouts and route chrome', () => {
  it('renders the public layout with landmarks, public navigation, footer and sign-in CTA', async () => {
    const { router } = renderTestApp({ initialEntries: ['/'] })

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Outthink your rival. Take the crown.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('banner').length).toBeGreaterThan(0)
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    )
    const nav = screen.getByRole('navigation', { name: 'Public' })
    expect(within(nav).getByRole('link', { name: 'Lobby' })).toHaveAttribute('aria-current', 'page')
    const signInLink = screen.getByRole('link', { name: 'Sign in' })
    expect(signInLink.getAttribute('href')).toMatch(/^\/login/)
    expect(screen.getByRole('navigation', { name: 'Footer' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    await waitFor(() => {
      expect(document.title).toBe('SkillDuels — Competitive learning arena')
    })
  })

  it.each([
    ['/play', 'Step into the practice arena.', 'Practice arena · SkillDuels'],
    ['/leaderboard', 'Arena ladder', 'Arena ladder · SkillDuels'],
    ['/design', 'Design system', 'Design system · SkillDuels'],
  ])('keeps the existing %s route functional', async (path, heading, title) => {
    renderTestApp({ initialEntries: [path] })

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe(title)
    })
  })

  it('renders the accessible not-found route inside the public layout', async () => {
    renderTestApp({ initialEntries: ['/does-not-exist'] })

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "This corner of the arena doesn't exist.",
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Public' })).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Page not found · SkillDuels')
    })
  })

  it('updates the title and moves focus to main content after navigation', async () => {
    const user = userEvent.setup()
    renderTestApp({ initialEntries: ['/'] })

    await screen.findByRole('heading', { level: 1, name: 'Outthink your rival. Take the crown.' })
    const nav = screen.getByRole('navigation', { name: 'Public' })
    await user.click(within(nav).getByRole('link', { name: 'Leaderboard' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Arena ladder' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Arena ladder · SkillDuels')
      expect(screen.getByRole('main')).toHaveFocus()
    })
  })

  it('supports keyboard-operable mobile navigation with Escape and focus restoration', async () => {
    const user = userEvent.setup()
    const { router } = renderTestApp({ initialEntries: ['/'] })

    await screen.findByRole('heading', { level: 1, name: 'Outthink your rival. Take the crown.' })
    const menuButton = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(menuButton)

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    expect(drawer).toHaveFocus()
    expect(within(drawer).getByRole('navigation', { name: 'Public' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    expect(menuButton).toHaveFocus()

    await user.click(menuButton)
    const reopened = screen.getByRole('dialog', { name: 'Navigation' })
    await user.click(within(reopened).getByRole('link', { name: 'Leaderboard' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Arena ladder' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/leaderboard')
    await waitFor(() => {
      expect(screen.getByRole('main')).toHaveFocus()
    })
  })

  it('renders the authenticated layout with session profile and logs out through the injected session', async () => {
    const user = userEvent.setup()
    const { router, adapter } = renderTestApp({
      initialState: playerState,
      initialEntries: ['/profile'],
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Player profile' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Maya Rao').length).toBeGreaterThan(0)
    const primaryNav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(primaryNav).getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(screen.getByRole('button', { name: 'Account menu for Maya Rao' }))
    const menu = screen.getByRole('menu')
    expect(within(menu).queryByRole('menuitem', { name: /Admin console/i })).not.toBeInTheDocument()
    await user.click(within(menu).getByRole('menuitem', { name: /Log out/i }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    expect(adapter.logoutCalls).toBe(1)
    expect(router.state.location.pathname).toBe('/login')
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe('/profile')
  })

  it('keeps the session active and shows an alert when logout fails', async () => {
    const user = userEvent.setup()
    const adapter = createTestSessionAdapter(playerState, {
      logoutError: new Error('network unavailable'),
    })
    renderTestApp({ adapter, initialEntries: ['/profile'] })

    await screen.findByRole('heading', { level: 1, name: 'Player profile' })
    await user.click(screen.getByRole('button', { name: 'Account menu for Maya Rao' }))
    await user.click(screen.getByRole('menuitem', { name: /Log out/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't sign you out")
    expect(adapter.logoutCalls).toBe(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Player profile' })).toBeInTheDocument()
  })

  it('shows the session profile and account menu in the authenticated mobile drawer', async () => {
    const user = userEvent.setup()
    renderTestApp({ initialState: playerState, initialEntries: ['/profile'] })

    await screen.findByRole('heading', { level: 1, name: 'Player profile' })
    const menuButton = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(menuButton)

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    expect(
      within(drawer).getByRole('group', { name: 'Session profile: Maya Rao' }),
    ).toBeInTheDocument()
    expect(
      within(drawer).getByRole('button', { name: 'Account menu for Maya Rao' }),
    ).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    expect(menuButton).toHaveFocus()
  })

  it('moves focus and title when navigating from the authenticated layout to the public overview', async () => {
    const user = userEvent.setup()
    renderTestApp({ initialState: playerState, initialEntries: ['/profile'] })

    await screen.findByRole('heading', { level: 1, name: 'Player profile' })
    const primaryNav = screen.getByRole('navigation', { name: 'Primary' })
    await user.click(within(primaryNav).getByRole('link', { name: 'Lobby' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Outthink your rival. Take the crown.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Public' })).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('SkillDuels — Competitive learning arena')
      expect(screen.getByRole('main')).toHaveFocus()
    })
  })

  it('exposes the admin mobile drawer only for confirmed admins and supports Escape focus restore', async () => {
    const user = userEvent.setup()
    renderTestApp({ initialState: adminState, initialEntries: ['/admin'] })

    await screen.findByRole('heading', { level: 1, name: 'Admin overview' })
    const menuButton = screen.getByRole('button', { name: 'Open admin navigation' })
    await user.click(menuButton)

    const drawer = screen.getByRole('dialog', { name: 'Admin navigation' })
    expect(within(drawer).getByRole('navigation', { name: 'Admin' })).toBeInTheDocument()
    expect(
      within(drawer).getByRole('group', { name: 'Session profile: Aarav Admin' }),
    ).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Admin navigation' })).not.toBeInTheDocument()
    expect(menuButton).toHaveFocus()
  })

  it('renders an accessible recoverable route error boundary', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    function BrokenRoute(): never {
      throw new Error('boom')
    }
    const router = createMemoryRouter(
      [
        { path: '/', element: <p>Recovered overview</p> },
        { path: '/broken', element: <BrokenRoute />, errorElement: <RouteErrorPage /> },
      ],
      { initialEntries: ['/broken'] },
    )
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'This view hit a snag' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Something went wrong · SkillDuels')
    })

    const user = userEvent.setup()
    await user.click(screen.getByRole('link', { name: 'Back to overview' }))
    expect(screen.getByText('Recovered overview')).toBeInTheDocument()
    errorSpy.mockRestore()
  })
})
