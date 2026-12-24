import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Alert } from './Alert'

describe('Alert', () => {
  it('renders an informational alert with title, content and action', () => {
    render(
      <Alert title="Session expires soon" action={<button type="button">Stay signed in</button>}>
        Save your progress before continuing.
      </Alert>,
    )

    const alert = screen.getByRole('status')
    expect(alert).toHaveTextContent('Session expires soon')
    expect(alert).toHaveTextContent('Save your progress before continuing.')
    expect(screen.getByRole('button', { name: 'Stay signed in' })).toBeInTheDocument()
  })

  it('uses an assertive role for warning/danger and supports dismissal', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()

    render(
      <Alert tone="danger" title="Could not save your answer" onDismiss={onDismiss}>
        Check your connection and try again.
      </Alert>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save your answer')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dismiss alert' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('allows an explicit role override for special announcements', () => {
    render(
      <Alert tone="info" role="alert" title="Match found">
        Entering the arena.
      </Alert>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Match found')
  })
})
