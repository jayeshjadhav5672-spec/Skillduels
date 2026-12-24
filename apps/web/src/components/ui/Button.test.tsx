import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { ButtonLink } from './ButtonLink'
import { Icon } from './Icon'

describe('Button', () => {
  it('renders an accessible button with type="button" and fires click handlers', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(<Button onClick={onClick}>Start duel</Button>)

    const button = screen.getByRole('button', { name: 'Start duel' })
    expect(button).toHaveAttribute('type', 'button')
    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('blocks interaction and announces busy state while loading', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button isLoading onClick={onClick}>
        Publishing…
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Publishing…' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('supports disabled state and decorative icons', () => {
    const { rerender } = render(
      <Button disabled leftIcon={<Icon name="duel" data-testid="left-icon" />}>
        Disabled action
      </Button>,
    )

    expect(screen.getByRole('button', { name: 'Disabled action' })).toBeDisabled()
    expect(screen.getByTestId('left-icon').closest('[aria-hidden="true"]')).not.toBeNull()

    rerender(
      <Button rightIcon={<Icon name="arrowRight" data-testid="right-icon" />}>Continue</Button>,
    )
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
    expect(screen.getByTestId('right-icon').closest('[aria-hidden="true"]')).not.toBeNull()
  })
})

describe('ButtonLink', () => {
  it('renders a router link with the shared button styling contract', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/play" variant="secondary" rightIcon={<Icon name="arrowRight" />}>
          Open preview
        </ButtonLink>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Open preview' })
    expect(link).toHaveAttribute('href', '/play')
  })
})
