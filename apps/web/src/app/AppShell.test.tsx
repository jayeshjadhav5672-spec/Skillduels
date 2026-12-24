import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppProviders } from './providers/AppProviders'
import { appRoutes } from './router/routes'

function renderApp(initialEntries: string[] = ['/']) {
  const router = createMemoryRouter(appRoutes, { initialEntries })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

describe('Application shell and routing', () => {
  it('renders the overview with landmarks, skip link and current navigation state', async () => {
    renderApp(['/'])

    expect(
      await screen.findByRole('heading', { level: 1, name: 'The arena floor is set.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    )

    const primaryNav = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(primaryNav).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await waitFor(() => {
      expect(document.title).toBe('SkillDuels — Competitive learning arena')
    })
  })

  it('navigates from the sidebar, updates the title and moves focus to main content', async () => {
    const user = userEvent.setup()
    renderApp(['/'])

    await screen.findByRole('heading', { level: 1, name: 'The arena floor is set.' })
    const primaryNav = screen.getByRole('navigation', { name: 'Primary' })
    await user.click(within(primaryNav).getByRole('link', { name: 'Design system' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Design system' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Design system · SkillDuels')
    })
    await waitFor(() => {
      expect(document.getElementById('main-content')).toHaveFocus()
    })
  })

  it('opens the mobile navigation drawer, traps focus, closes on Escape and restores focus', async () => {
    const user = userEvent.setup()
    renderApp(['/'])

    await screen.findByRole('heading', { level: 1, name: 'The arena floor is set.' })
    const menuButton = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(menuButton)

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    expect(drawer).toHaveFocus()
    expect(within(drawer).getByText('Preview profile')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    expect(menuButton).toHaveFocus()
  })

  it('closes the drawer when navigating and lazy-loads the duel preview route', async () => {
    const user = userEvent.setup()
    renderApp(['/'])

    await screen.findByRole('heading', { level: 1, name: 'The arena floor is set.' })
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    await user.click(within(drawer).getByRole('link', { name: 'Play a duel' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Duel interface preview' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    await waitFor(() => {
      expect(document.title).toBe('Play a duel · SkillDuels')
    })
  })

  it('renders the accessible not-found page for unknown routes', async () => {
    renderApp(['/does-not-exist'])

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "This corner of the arena doesn't exist.",
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Page not found' })).toBeInTheDocument()
  })

  it('supports the design-system gallery tabs, modal and toast feedback', async () => {
    const user = userEvent.setup()
    renderApp(['/design'])

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Design system' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Components' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Buttons' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open modal' }))
    expect(screen.getByRole('dialog', { name: 'Confirm your answer' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Confirm your answer' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Toast check' }))
    expect(await screen.findByText('Menus stay anchored')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Feedback' }))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Spinners & skeletons' }),
    ).toBeInTheDocument()
  })
})
