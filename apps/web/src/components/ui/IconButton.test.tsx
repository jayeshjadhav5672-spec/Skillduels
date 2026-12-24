import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Icon } from './Icon'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('renders an icon-only button with a required accessible label and fires clicks', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <IconButton
        label="Show password"
        icon={<Icon name="info" data-testid="icon" />}
        variant="secondary"
        onClick={onClick}
      />,
    )

    const button = screen.getByRole('button', { name: 'Show password' })
    expect(button).toHaveAttribute('aria-label', 'Show password')
    expect(screen.queryByText('Show password')).not.toBeInTheDocument()
    expect(screen.getByTestId('icon').closest('[aria-hidden="true"]')).not.toBeNull()

    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('supports loading and disabled states', () => {
    const { rerender } = render(
      <IconButton label="Sync snapshot" icon={<Icon name="refresh" />} isLoading />,
    )

    const button = screen.getByRole('button', { name: 'Sync snapshot' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')

    rerender(<IconButton label="Sync snapshot" icon={<Icon name="refresh" />} disabled />)
    expect(screen.getByRole('button', { name: 'Sync snapshot' })).toBeDisabled()
  })
})
